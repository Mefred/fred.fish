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
