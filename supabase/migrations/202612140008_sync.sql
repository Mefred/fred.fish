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
