-- Initial account foundation. Apply through Supabase SQL editor.
begin;
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 username text not null unique check (username ~ '^[a-z0-9_]{3,24}$'),
 display_name text not null default '' check (char_length(display_name)<=60),
 bio text not null default '' check (char_length(bio)<=300),
 accent text not null default '#36d8a2' check (accent ~ '^#[0-9a-fA-F]{6}$'),
 is_public boolean not null default false,
 created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant insert (id,username,display_name,bio,accent,is_public), update (username,display_name,bio,accent,is_public) on public.profiles to authenticated;
create policy profile_read on public.profiles for select using (is_public or id=(select auth.uid()));
create policy profile_insert on public.profiles for insert to authenticated with check (id=(select auth.uid()));
create policy profile_update on public.profiles for update to authenticated using (id=(select auth.uid())) with check (id=(select auth.uid()));
create table public.ranked_results (
 id bigint generated always as identity primary key,
 user_id uuid not null references public.profiles(id) on delete cascade,
 category text not null,
 bank_version text not null,
 correct integer not null,
 total integer not null check(total>0),
 elapsed_ms bigint not null check(elapsed_ms>0),
 completed_at timestamptz not null default now(),
 check(correct between 0 and total)
);
alter table public.ranked_results enable row level security;
revoke all on public.ranked_results from anon, authenticated;
grant select on public.ranked_results to anon, authenticated;
create policy result_read on public.ranked_results for select using (user_id=(select auth.uid()) or exists(select 1 from public.profiles p where p.id=user_id and p.is_public));
create index ranked_results_lookup on public.ranked_results(category,bank_version,completed_at);
-- No browser write grants: only trusted grading code may insert results.
commit;

begin;
create function public.player_ranked_stats(player uuid)
returns table(attempts bigint, correct bigint,total bigint,elapsed_ms numeric)
language sql stable security invoker set search_path='' as $$
 select count(*),coalesce(sum(r.correct),0),coalesce(sum(r.total),0),coalesce(sum(r.elapsed_ms),0)
 from public.ranked_results r where r.user_id=player;
$$;
create function public.player_bests(player uuid)
returns table(category text,bank_version text,correct integer,total integer,elapsed_ms bigint)
language sql stable security invoker set search_path='' as $$
 select distinct on(r.category,r.bank_version) r.category,r.bank_version,r.correct,r.total,r.elapsed_ms
 from public.ranked_results r where r.user_id=player
 order by r.category,r.bank_version,r.correct desc,r.elapsed_ms,r.id;
$$;
create function public.leaderboard_categories()
returns table(category text,bank_version text)
language sql stable security invoker set search_path='' as $$
 select distinct r.category,r.bank_version from public.ranked_results r
 join public.profiles p on p.id=r.user_id where p.is_public order by 1,2;
$$;
create function public.ranked_leaderboard(board text,version text,period text default 'all')
returns table(rank bigint,username text,display_name text,correct integer,total integer,elapsed_ms bigint)
language sql stable security invoker set search_path='' as $$
 with best as (
 select distinct on(r.user_id) r.user_id,p.username,p.display_name,r.correct,r.total,r.elapsed_ms,r.id
 from public.ranked_results r join public.profiles p on p.id=r.user_id
 where p.is_public and r.category=board and r.bank_version=version
 and (period='all' or (period='day' and r.completed_at>=now()-interval '1 day') or (period='week' and r.completed_at>=now()-interval '7 days') or (period='month' and r.completed_at>=now()-interval '30 days'))
 order by r.user_id,r.correct desc,r.elapsed_ms,r.id
 )
 select rank() over(order by b.correct desc,b.elapsed_ms),b.username,b.display_name,b.correct,b.total,b.elapsed_ms
 from best b order by b.correct desc,b.elapsed_ms,b.username limit 100;
$$;
revoke all on function public.player_ranked_stats(uuid),public.player_bests(uuid),public.leaderboard_categories(),public.ranked_leaderboard(text,text,text) from public;
grant execute on function public.player_ranked_stats(uuid),public.player_bests(uuid),public.leaderboard_categories(),public.ranked_leaderboard(text,text,text) to anon,authenticated;
commit;

begin;
create schema if not exists ranked_private;
revoke all on schema ranked_private from public,anon,authenticated;
create table ranked_private.banks(version text primary key, questions jsonb not null, active boolean not null default false);
create unique index one_active_bank on ranked_private.banks(active) where active;
create table ranked_private.sessions(
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade,
 category text not null, version text not null references ranked_private.banks(version),
 question_ids text[] not null, started_at timestamptz not null default clock_timestamp(),
 result_id bigint references public.ranked_results(id) on delete cascade
);
create index ranked_sessions_user on ranked_private.sessions(user_id,started_at);
create function public.start_ranked(board text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); b ranked_private.banks%rowtype; ids text[]; payload jsonb; sid uuid;
begin
 if uid is null or not exists(select 1 from public.profiles where id=uid) then raise exception 'Create a profile first'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text,0));
 if (select count(*) from ranked_private.sessions where user_id=uid and started_at>clock_timestamp()-interval '1 minute')>=3 then raise exception 'Too many starts; wait a minute'; end if;
 select * into b from ranked_private.banks where active;
 if not found then raise exception 'Ranked exams not configured'; end if;
 select array_agg(q->>'key' order by random()) into ids from jsonb_array_elements(b.questions) q
 where board='all' or q->>'group'=board or 'module-'||split_part(q->>'topic','.',1)=board;
 if coalesce(cardinality(ids),0)=0 then raise exception 'Unknown exam'; end if;
 select jsonb_agg(q - 'correct' order by array_position(ids,q->>'key')) into payload
 from jsonb_array_elements(b.questions) q where q->>'key'=any(ids);
 insert into ranked_private.sessions(user_id,category,version,question_ids) values(uid,board,b.version,ids) returning id into sid;
 return jsonb_build_object('session',sid,'version',b.version,'questions',payload);
end; $$;
create function public.finish_ranked(session_id uuid, answers jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare s ranked_private.sessions%rowtype; b ranked_private.banks%rowtype; q jsonb; a jsonb; expected jsonb; score integer:=0; elapsed bigint; rid bigint; result public.ranked_results%rowtype;
begin
 select * into s from ranked_private.sessions where id=session_id and user_id=auth.uid() for update;
 if not found then raise exception 'Session not found'; end if;
 if s.result_id is not null then select * into result from public.ranked_results where id=s.result_id; return to_jsonb(result); end if;
 if clock_timestamp()-s.started_at>interval '4 hours' then raise exception 'Session expired'; end if;
 if answers is null or jsonb_typeof(answers)<>'object' or pg_column_size(answers)>262144 then raise exception 'Invalid answers'; end if;
 if (select count(*) from jsonb_object_keys(answers))<>cardinality(s.question_ids) then raise exception 'Answer every question'; end if;
 select * into b from ranked_private.banks where version=s.version;
 for q in select value from jsonb_array_elements(b.questions) where value->>'key'=any(s.question_ids) loop
 a:=answers->(q->>'key'); expected:=q->'correct';
 if a is null or jsonb_typeof(a)<>'array' then raise exception 'Invalid answer'; end if;
 if q ? 'rows' then
 if a=expected then score:=score+1; end if;
 else
 if (select jsonb_agg(v order by v) from jsonb_array_elements(a) v)=(select jsonb_agg(v order by v) from jsonb_array_elements(expected) v) then score:=score+1; end if;
 end if;
 end loop;
 elapsed:=greatest(1,round(extract(epoch from clock_timestamp()-s.started_at)*1000)::bigint);
 insert into public.ranked_results(user_id,category,bank_version,correct,total,elapsed_ms)
 values(s.user_id,s.category,s.version,score,cardinality(s.question_ids),elapsed) returning * into result;
 update ranked_private.sessions set result_id=result.id where id=s.id;
 return to_jsonb(result);
end; $$;
revoke all on function public.start_ranked(text),public.finish_ranked(uuid,jsonb) from public,anon;
grant execute on function public.start_ranked(text),public.finish_ranked(uuid,jsonb) to authenticated;
commit;

begin;
alter table public.profiles add column avatar text not null default 'fish' check(avatar in ('fish','star','bolt','moon','anchor','wave'));
alter table public.profiles add column banner text not null default '#142e2a' check(banner ~ '^#[0-9a-fA-F]{6}$');
grant insert(avatar,banner),update(avatar,banner) on public.profiles to authenticated;
create table public.study_backups(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
 created_at timestamptz not null default now(),
 snapshot jsonb not null check(jsonb_typeof(snapshot)='object' and pg_column_size(snapshot)<=2097152)
);
alter table public.study_backups enable row level security;
revoke all on public.study_backups from anon,authenticated;
grant select,delete on public.study_backups to authenticated;
grant insert(snapshot) on public.study_backups to authenticated;
create policy backup_read on public.study_backups for select to authenticated using(user_id=(select auth.uid()));
create policy backup_insert on public.study_backups for insert to authenticated with check(user_id=(select auth.uid()));
create policy backup_delete on public.study_backups for delete to authenticated using(user_id=(select auth.uid()));
create index study_backups_owner on public.study_backups(user_id,created_at desc);
create function public.delete_my_account() returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 delete from auth.users where id=auth.uid();
end; $$;
revoke all on function public.delete_my_account() from public,anon;
grant execute on function public.delete_my_account() to authenticated;
commit;

begin;
create function public.player_daily_stats(player uuid)
returns table(day date,attempts bigint,correct bigint,total bigint,elapsed_ms numeric)
language sql stable security invoker set search_path='' as $$
 select (r.completed_at at time zone 'UTC')::date,count(*),sum(r.correct),sum(r.total),sum(r.elapsed_ms)
 from public.ranked_results r where r.user_id=player and r.completed_at>=now()-interval '90 days'
 group by 1 order by 1;
$$;
create function public.player_streaks(player uuid)
returns table(current_streak bigint,longest_streak bigint)
language sql stable security invoker set search_path='' as $$
 with days as (select distinct (r.completed_at at time zone 'UTC')::date as day from public.ranked_results r where r.user_id=player),
 islands as (select day,day-(row_number() over(order by day))::integer as grp from days),
 runs as (select count(*) as len,max(day) as last_day from islands group by grp)
 select coalesce(max(len) filter(where last_day >= (now() at time zone 'UTC')::date-1),0),coalesce(max(len),0) from runs;
$$;
revoke all on function public.player_daily_stats(uuid),public.player_streaks(uuid) from public;
grant execute on function public.player_daily_stats(uuid),public.player_streaks(uuid) to anon,authenticated;
commit;

begin;
-- Restrict ranked participation to confirmed email accounts.
alter function public.start_ranked(text) rename to start_ranked_internal;
revoke all on function public.start_ranked_internal(text) from public,anon,authenticated;
create function public.start_ranked(board text) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from auth.users where id=auth.uid() and email_confirmed_at is not null) then raise exception 'Verify your email first'; end if;
 return public.start_ranked_internal(board);
end; $$;
revoke all on function public.start_ranked(text) from public,anon;
grant execute on function public.start_ranked(text) to authenticated;
-- Require a recent password authentication event, not a refreshed token's iat.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(
 select 1 from jsonb_array_elements(coalesce(auth.jwt()->'amr','[]'::jsonb)) a
 where a->>'method'='password' and (a->>'timestamp')::numeric >= extract(epoch from now())-300
 ) then raise exception 'Sign in again with your password before deleting your account'; end if;
 delete from auth.users where id=auth.uid();
end; $$;
-- Enforce backup quota even for concurrent direct API requests.
create function ranked_private.limit_backups() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text,1));
 if (select count(*) from public.study_backups where user_id=new.user_id)>=30 then raise exception 'Snapshot limit reached; delete an old snapshot first'; end if;
 return new;
end; $$;
create trigger limit_backups before insert on public.study_backups for each row execute function ranked_private.limit_backups();
commit;

begin;
alter table ranked_private.sessions add column abandoned_at timestamptz;
alter function public.finish_ranked(uuid,jsonb) rename to finish_ranked_internal;
revoke all on function public.finish_ranked_internal(uuid,jsonb) from public,anon,authenticated;
create or replace function public.start_ranked(board text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare payload jsonb;
begin
 if not exists(select 1 from auth.users where id=auth.uid() and email_confirmed_at is not null) then raise exception 'Verify your email first'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(auth.uid()::text,0));
 payload:=public.start_ranked_internal(board);
 update ranked_private.sessions set abandoned_at=clock_timestamp() where user_id=auth.uid() and result_id is null and abandoned_at is null and id<>(payload->>'session')::uuid;
 return payload;
end; $$;
create function public.finish_ranked(session_id uuid,answers jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(auth.uid()::text,0));
 if not exists(select 1 from ranked_private.sessions where id=session_id and user_id=auth.uid() and abandoned_at is null) then raise exception 'Session unavailable or abandoned'; end if;
 return public.finish_ranked_internal(session_id,answers);
end; $$;
create function public.abandon_ranked(session_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(auth.uid()::text,0));
 update ranked_private.sessions set abandoned_at=clock_timestamp() where id=session_id and user_id=auth.uid() and result_id is null and abandoned_at is null;
end; $$;
revoke all on function public.finish_ranked(uuid,jsonb),public.abandon_ranked(uuid) from public,anon;
grant execute on function public.finish_ranked(uuid,jsonb),public.abandon_ranked(uuid) to authenticated;
commit;

begin;
create table public.study_sync(
 user_id uuid primary key references auth.users(id) on delete cascade,
 revision bigint not null default 1,
 snapshot jsonb not null check(jsonb_typeof(snapshot)='object' and pg_column_size(snapshot)<=2097152),
 updated_at timestamptz not null default now()
);
alter table public.study_sync enable row level security;
revoke all on public.study_sync from public,anon,authenticated;
grant select on public.study_sync to authenticated;
create policy sync_read on public.study_sync for select to authenticated using(user_id=(select auth.uid()));
create function public.push_study_sync(expected_revision bigint, payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); current_row public.study_sync%rowtype;
begin
 if uid is null then raise exception 'Authentication required'; end if;
 if payload is null or jsonb_typeof(payload)<>'object' or pg_column_size(payload)>2097152 then raise exception 'Invalid snapshot'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text,2));
 select * into current_row from public.study_sync where user_id=uid;
 if coalesce(current_row.revision,0) is distinct from expected_revision then
 return jsonb_build_object('conflict',true,'revision',coalesce(current_row.revision,0));
 end if;
 insert into public.study_sync(user_id,snapshot) values(uid,payload)
 on conflict(user_id) do update set snapshot=excluded.snapshot,revision=study_sync.revision+1,updated_at=now()
 returning * into current_row;
 return jsonb_build_object('conflict',false,'revision',current_row.revision);
end; $$;
revoke all on function public.push_study_sync(bigint,jsonb) from public,anon;
grant execute on function public.push_study_sync(bigint,jsonb) to authenticated;
commit;

begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('profile-images','profile-images',true,2097152,array['image/png','image/jpeg','image/webp'])
on conflict(id) do nothing;
create policy profile_image_insert on storage.objects for insert to authenticated with check(bucket_id='profile-images' and name in (auth.uid()::text||'/avatar.webp',auth.uid()::text||'/banner.webp'));
create policy profile_image_update on storage.objects for update to authenticated using(bucket_id='profile-images' and (storage.foldername(name))[1]=auth.uid()::text) with check(bucket_id='profile-images' and name in (auth.uid()::text||'/avatar.webp',auth.uid()::text||'/banner.webp'));
create policy profile_image_select on storage.objects for select to authenticated using(bucket_id='profile-images' and (storage.foldername(name))[1]=auth.uid()::text);
create policy profile_image_delete on storage.objects for delete to authenticated using(bucket_id='profile-images' and (storage.foldername(name))[1]=auth.uid()::text);
alter table public.profiles add column avatar_image boolean not null default false, add column banner_image boolean not null default false;
grant insert(avatar_image,banner_image),update(avatar_image,banner_image) on public.profiles to authenticated;
commit;
