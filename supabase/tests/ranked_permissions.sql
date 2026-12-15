-- Run as database administrator after migrations; no persistent writes.
begin;
do $$
begin
 if has_table_privilege('authenticated','public.ranked_results','INSERT') or has_table_privilege('anon','public.ranked_results','INSERT') then raise exception 'Ranked results writable by client'; end if;
 if has_table_privilege('authenticated','public.ranked_results','UPDATE') or has_table_privilege('authenticated','public.ranked_results','DELETE') then raise exception 'Ranked results mutable by client'; end if;
 if has_schema_privilege('authenticated','ranked_private','USAGE') or has_schema_privilege('anon','ranked_private','USAGE') then raise exception 'Private ranked schema exposed'; end if;
 if has_function_privilege('anon','public.start_ranked(text)','EXECUTE') or has_function_privilege('anon','public.finish_ranked(uuid,jsonb)','EXECUTE') then raise exception 'Anonymous ranked submission allowed'; end if;
 if has_function_privilege('anon','public.finish_ranked_with_breakdown(uuid,jsonb)','EXECUTE') or has_function_privilege('anon','public.ranked_result_modules(bigint)','EXECUTE') then raise exception 'Anonymous ranked breakdown allowed'; end if;
 if not has_function_privilege('authenticated','public.ranked_result_modules(bigint)','EXECUTE') then raise exception 'Ranked breakdown unavailable'; end if;
 if has_function_privilege('authenticated','public.start_ranked_internal(text)','EXECUTE') then raise exception 'Verification bypass'; end if;
 if has_function_privilege('anon','public.delete_my_account()','EXECUTE') then raise exception 'Anonymous deletion allowed'; end if;
 if has_table_privilege('anon','public.study_backups','SELECT') then raise exception 'Anonymous backup access'; end if;
 if exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname in ('profiles','ranked_results','study_backups','study_sync') and not c.relrowsecurity) then raise exception 'Missing RLS'; end if;
 if has_function_privilege('authenticated','public.finish_ranked_internal(uuid,jsonb)','EXECUTE') then raise exception 'Abandonment bypass'; end if;
 if has_function_privilege('anon','public.abandon_ranked(uuid)','EXECUTE') or has_function_privilege('anon','public.push_study_sync(bigint,jsonb)','EXECUTE') then raise exception 'Anonymous mutation allowed'; end if;
 if has_table_privilege('anon','public.study_sync','SELECT') or has_table_privilege('authenticated','public.study_sync','INSERT') or has_table_privilege('authenticated','public.study_sync','UPDATE') or has_table_privilege('authenticated','public.study_sync','DELETE') then raise exception 'Sync permissions incorrect'; end if;
end $$;
rollback;
