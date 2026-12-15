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
