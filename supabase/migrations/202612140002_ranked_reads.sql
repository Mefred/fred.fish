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
