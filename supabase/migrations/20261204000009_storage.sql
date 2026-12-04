-- 0009: private storage buckets
insert into storage.buckets (id, name, public) values
  ('audio', 'audio', false),                       -- admin upload only; served via short-lived signed URLs
  ('writing-attachments', 'writing-attachments', false),
  ('exports', 'exports', false)
on conflict (id) do nothing;

create policy "audio: admin manages" on storage.objects for all to authenticated
  using (bucket_id = 'audio' and (select public.is_admin()))
  with check (bucket_id = 'audio' and (select public.is_admin()));

-- per-user folders: <user_id>/<file>
create policy "writing-attachments: own folder" on storage.objects for all to authenticated
  using (bucket_id = 'writing-attachments' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'writing-attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "exports: own folder read" on storage.objects for select to authenticated
  using (bucket_id = 'exports' and (storage.foldername(name))[1] = (select auth.uid())::text);
