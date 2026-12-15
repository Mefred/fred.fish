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
