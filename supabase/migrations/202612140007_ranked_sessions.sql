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
