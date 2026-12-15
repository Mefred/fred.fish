-- Run only in a development Supabase database as administrator.
begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('e0000000-0000-4000-8000-000000000001','recall-test-a@example.invalid',now()),
 ('e0000000-0000-4000-8000-000000000002','recall-test-b@example.invalid',now());
set local role authenticated;
select set_config('request.jwt.claim.sub','e0000000-0000-4000-8000-000000000001',true);
insert into public.profiles(id,username) values(auth.uid(),'recall_test_a');
insert into public.study_backups(snapshot) values('{"test":true}');
do $$ declare r jsonb; begin
 r:=public.push_study_sync(0,'{"test":1}');
 if r->>'revision' <> '1' or r->>'conflict' <> 'false' then raise exception 'Initial sync failed'; end if;
 r:=public.push_study_sync(0,'{"test":2}');
 if r->>'conflict' <> 'true' then raise exception 'Stale write accepted'; end if;
 r:=public.push_study_sync(1,'{"test":3}');
 if r->>'revision' <> '2' then raise exception 'Revision did not advance'; end if;
end $$;
select set_config('request.jwt.claim.sub','e0000000-0000-4000-8000-000000000002',true);
insert into public.profiles(id,username) values(auth.uid(),'recall_test_b');
do $$ begin
 if exists(select 1 from public.profiles where username='recall_test_a') then raise exception 'Private profile leaked'; end if;
 if exists(select 1 from public.study_backups) then raise exception 'Backup leaked'; end if;
 if exists(select 1 from public.study_sync) then raise exception 'Sync leaked'; end if;
 update public.profiles set bio='unauthorized' where username='recall_test_a';
 if found then raise exception 'Foreign profile writable'; end if;
end $$;
reset role;
update public.profiles set is_public=true where username='recall_test_a';
set local role anon;
select set_config('request.jwt.claim.sub','',true);
do $$ begin
 if not exists(select 1 from public.profiles where username='recall_test_a') then raise exception 'Public profile inaccessible'; end if;
 if exists(select 1 from public.profiles where username='recall_test_b') then raise exception 'Private profile leaked to anon'; end if;
end $$;
rollback;
