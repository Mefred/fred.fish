create table public.pt_solver_log (
  id uuid primary key default gen_random_uuid(),
  requested_at timestamptz not null default now(),
  user_id uuid not null references auth.users(id) on delete cascade,
  filename text not null check (length(filename) between 5 and 255)
);
alter table public.pt_solver_log enable row level security;
revoke all on public.pt_solver_log from public, anon, authenticated;
grant insert, select on public.pt_solver_log to service_role;
