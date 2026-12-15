begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('e0000000-0000-4000-8000-000000000004','recall-test-d@example.invalid',now()),
 ('e0000000-0000-4000-8000-000000000005','recall-test-e@example.invalid',now());
set local role authenticated;
select set_config('request.jwt.claim.sub','e0000000-0000-4000-8000-000000000004',true);
insert into storage.objects(bucket_id,name) values('profile-images',auth.uid()::text||'/avatar.webp');
do $$ begin
 begin
 insert into storage.objects(bucket_id,name) values('profile-images','e0000000-0000-4000-8000-000000000005/avatar.webp');
 raise exception 'Foreign upload permitted';
 exception when insufficient_privilege then null; end;
 begin
 insert into storage.objects(bucket_id,name) values('profile-images',auth.uid()::text||'/unexpected.webp');
 raise exception 'Unexpected filename permitted';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','e0000000-0000-4000-8000-000000000005',true);
do $$ begin
 update storage.objects set name=auth.uid()::text||'/avatar.webp' where bucket_id='profile-images' and name='e0000000-0000-4000-8000-000000000004/avatar.webp';
 if found then raise exception 'Foreign image update permitted'; end if;
 delete from storage.objects where bucket_id='profile-images' and name='e0000000-0000-4000-8000-000000000004/avatar.webp';
 if found then raise exception 'Foreign image deletion permitted'; end if;
end $$;
select set_config('request.jwt.claim.sub','e0000000-0000-4000-8000-000000000004',true);
delete from storage.objects where bucket_id='profile-images' and name=auth.uid()::text||'/avatar.webp';
rollback;
