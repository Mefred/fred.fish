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
