-- Recall Lab 2.5.0 upgrade
-- Apply this once in the Supabase SQL Editor if migrations 202612140001 through
-- 202612160000 are already installed. It is incremental: no data is deleted and
-- no earlier migration needs to be changed. The full migration is also available
-- at supabase/migrations/202612160001_leaderboard_personal_records.sql.
begin;
create or replace function public.player_best_records(player uuid)
returns table(
  category text,
  bank_version text,
  correct integer,
  total integer,
  elapsed_ms bigint,
  completed_at timestamptz,
  leaderboard_rank bigint,
  is_current_version boolean
)
language sql stable security invoker set search_path='' as $$
with player_best as (
  select distinct on (r.category, r.bank_version)
    r.category, r.bank_version, r.correct, r.total, r.elapsed_ms, r.completed_at
  from public.ranked_results r
  where r.user_id = player
  order by r.category, r.bank_version, r.correct desc, r.elapsed_ms asc, r.id asc
),
public_best as (
  select distinct on (r.category, r.bank_version, r.user_id)
    r.category, r.bank_version, r.user_id, r.correct, r.elapsed_ms
  from public.ranked_results r
  join public.profiles p on p.id = r.user_id
  where p.is_public
  order by r.category, r.bank_version, r.user_id, r.correct desc, r.elapsed_ms asc, r.id asc
),
ranked_public as (
  select category, bank_version, user_id,
    rank() over (partition by category, bank_version order by correct desc, elapsed_ms asc) as leaderboard_rank
  from public_best
),
category_current as (
  select category, bank_version as current_version
  from (
    select r.category, r.bank_version,
      rank() over (partition by r.category order by max(r.completed_at) desc) as rn
    from public.ranked_results r
    join public.profiles p on p.id = r.user_id
    where p.is_public
    group by r.category, r.bank_version
  ) t
  where rn = 1
)
select
  pb.category,
  pb.bank_version,
  pb.correct,
  pb.total,
  pb.elapsed_ms,
  pb.completed_at,
  rp.leaderboard_rank,
  (cc.current_version is not null and cc.current_version = pb.bank_version) as is_current_version
from player_best pb
left join ranked_public rp
  on rp.category = pb.category
  and rp.bank_version = pb.bank_version
  and rp.user_id = player
left join category_current cc on cc.category = pb.category
order by pb.completed_at desc;
$$;
grant execute on function public.player_best_records(uuid) to anon, authenticated;
commit;
