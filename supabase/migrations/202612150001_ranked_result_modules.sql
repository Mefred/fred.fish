begin;
-- Store validated answer payloads for server-side result breakdowns. Existing
-- finish_ranked remains authoritative for grading and timing; this wrapper only
-- records the already-validated submission for the owning player.
alter table ranked_private.sessions add column answers jsonb;

create function public.finish_ranked_with_breakdown(session_id uuid, answers jsonb)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare result jsonb;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not exists(select 1 from ranked_private.sessions where id = session_id and user_id = auth.uid() and abandoned_at is null) then
    raise exception 'Session unavailable or abandoned';
  end if;
  result := public.finish_ranked(session_id, finish_ranked_with_breakdown.answers);
  update ranked_private.sessions s
     set answers = finish_ranked_with_breakdown.answers
   where s.id = session_id
     and s.user_id = auth.uid()
     and s.answers is null;
  return result;
end;
$$;

-- Server-computed module breakdown for a ranked result. The caller must own the
-- result; the versioned question bank and answer validation stay server-side.
create function public.ranked_result_modules(result_id bigint)
returns table(module text, correct integer, total integer)
language plpgsql security definer set search_path = '' as $$
declare
  outcome public.ranked_results%rowtype;
  attempt ranked_private.sessions%rowtype;
  bank ranked_private.banks%rowtype;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select * into outcome from public.ranked_results r where r.id = result_id and r.user_id = auth.uid();
  if not found then raise exception 'Result not found'; end if;
  select * into attempt from ranked_private.sessions s where s.result_id = outcome.id and s.user_id = auth.uid();
  if not found then raise exception 'Result session not found'; end if;
  select * into bank from ranked_private.banks b where b.version = attempt.version;
  if not found then raise exception 'Question bank not found'; end if;
  if attempt.answers is null then raise exception 'Answer breakdown unavailable for this result'; end if;

  return query
    with items as (
      select split_part(q->>'topic', '.', 1) as module,
             q->>'key' as key,
             q->'correct' as expected,
             q ? 'rows' as has_rows
      from jsonb_array_elements(bank.questions) q
      where q->>'key' = any(attempt.question_ids)
    ), scored as (
      select module,
             case when attempt.answers->key is not null
                   and jsonb_typeof(attempt.answers->key) = 'array'
                   and ((has_rows and attempt.answers->key = expected)
                        or (not has_rows and
                            (select jsonb_agg(v order by v) from jsonb_array_elements(attempt.answers->key) v)
                            = (select jsonb_agg(v order by v) from jsonb_array_elements(expected) v)))
                  then 1 else 0 end as correct
      from items
    )
    select module, sum(correct)::integer, count(*)::integer
    from scored group by module order by module;
end;
$$;
revoke all on function public.finish_ranked_with_breakdown(uuid,jsonb),public.ranked_result_modules(bigint) from public,anon;
grant execute on function public.finish_ranked_with_breakdown(uuid,jsonb),public.ranked_result_modules(bigint) to authenticated;
commit;
