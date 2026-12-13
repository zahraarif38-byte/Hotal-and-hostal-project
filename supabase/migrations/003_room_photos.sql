-- Storage for room photos.
-- Photos are public (anyone browsing can see them).
-- Owners upload into a folder named after their own user id:
--   room-photos/<owner user id>/<random name>.jpg
-- so nobody can overwrite or delete someone else's photos.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('room-photos', 'room-photos', true, 5242880,  -- 5 MB per photo
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "owners upload room photos" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'room-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (select 1 from public.profiles where id = auth.uid() and role = 'owner')
  );

create policy "owners delete own room photos" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'room-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
