begin;
insert into auth.users(id,email,email_confirmed_at) values('e0000000-0000-4000-8000-000000000003','recall-test-c@example.invalid',now());
insert into public.profiles(id,username,is_public) values('e0000000-0000-4000-8000-000000000003','recall_test_c',true);
-- Capture answer fixture as administrator; never expose this in production.
select set_config('recall.test_answers',(select jsonb_object_agg(q->>'key',q->'correct')::text from ranked_private.banks b cross join lateral jsonb_array_elements(b.questions) q where b.active),true);
set local role authenticated;
select set_config('request.jwt.claim.sub','e0000000-0000-4000-8000-000000000003',true);
do $$
declare first_exam jsonb; second_exam jsonb; third_exam jsonb; result jsonb; retry jsonb; answers jsonb:=current_setting('recall.test_answers')::jsonb; rejected boolean;
begin
 first_exam:=public.start_ranked('all');
 if jsonb_array_length(first_exam->'questions')<> (select count(*) from jsonb_object_keys(answers)) then raise exception 'Incomplete exam'; end if;
 if exists(select 1 from jsonb_array_elements(first_exam->'questions') q where q ? 'correct') then raise exception 'Answer key leaked'; end if;
 second_exam:=public.start_ranked('all');
 rejected:=false;
 begin perform public.finish_ranked((first_exam->>'session')::uuid,answers); exception when raise_exception then rejected:=true; end;
 if not rejected then raise exception 'Superseded session accepted'; end if;
 perform public.abandon_ranked((second_exam->>'session')::uuid);
 rejected:=false;
 begin perform public.finish_ranked((second_exam->>'session')::uuid,answers); exception when raise_exception then rejected:=true; end;
 if not rejected then raise exception 'Abandoned session accepted'; end if;
 third_exam:=public.start_ranked('all');
 result:=public.finish_ranked_with_breakdown((third_exam->>'session')::uuid,answers);
 if (result->>'correct')::int<>(result->>'total')::int or (result->>'elapsed_ms')::bigint<=0 then raise exception 'Incorrect grading'; end if;
 if (select count(*) from public.ranked_result_modules((result->>'id')::bigint)) < 1 then raise exception 'Missing module breakdown'; end if;
 if (select coalesce(sum(correct), -1) from public.ranked_result_modules((result->>'id')::bigint)) <> (result->>'correct')::int then raise exception 'Incorrect module breakdown correct count'; end if;
 if (select coalesce(sum(total), -1) from public.ranked_result_modules((result->>'id')::bigint)) <> (result->>'total')::int then raise exception 'Incorrect module breakdown total count'; end if;
 retry:=public.finish_ranked_with_breakdown((third_exam->>'session')::uuid,answers);
 if retry is distinct from result then raise exception 'Submission not idempotent'; end if;
 if (select count(*) from public.ranked_results where user_id=auth.uid())<>1 then raise exception 'Duplicate result'; end if;
end $$;
rollback;
