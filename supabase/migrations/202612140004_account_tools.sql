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
