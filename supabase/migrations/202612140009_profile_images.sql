begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('profile-images','profile-images',true,2097152,array['image/png','image/jpeg','image/webp'])
on conflict(id) do nothing;
create policy profile_image_insert on storage.objects for insert to authenticated with check(bucket_id='profile-images' and name in (auth.uid()::text||'/avatar.webp',auth.uid()::text||'/banner.webp'));
create policy profile_image_update on storage.objects for update to authenticated using(bucket_id='profile-images' and (storage.foldername(name))[1]=auth.uid()::text) with check(bucket_id='profile-images' and name in (auth.uid()::text||'/avatar.webp',auth.uid()::text||'/banner.webp'));
create policy profile_image_select on storage.objects for select to authenticated using(bucket_id='profile-images' and (storage.foldername(name))[1]=auth.uid()::text);
create policy profile_image_delete on storage.objects for delete to authenticated using(bucket_id='profile-images' and (storage.foldername(name))[1]=auth.uid()::text);
alter table public.profiles add column avatar_image boolean not null default false, add column banner_image boolean not null default false;
grant insert(avatar_image,banner_image),update(avatar_image,banner_image) on public.profiles to authenticated;
commit;
