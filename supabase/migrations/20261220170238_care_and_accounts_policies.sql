grant insert, select on public.requests to service_role;
grant insert on private.request_details to service_role;
grant select, insert, update on private.subscribers to service_role;
grant select on public.event_settings to service_role;

grant select on public.event_settings, public.testimonies, public.appointment_types,
  public.appointment_slots, public.media to anon, authenticated;
grant select on public.requests, public.appointments, public.saved_media, public.notifications to authenticated;
grant insert (media_id), delete on public.saved_media to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant insert (event_id, registration_open, capacity), update (registration_open, capacity)
  on public.event_settings to authenticated;
grant insert (type_id, starts_at, ends_at, mode, capacity), update (status, capacity)
  on public.appointment_slots to authenticated;
grant insert (slug, kind, title, speaker, topic, scripture, description, body, video_id, audio_url, image_path, image_alt, published),
  update (slug, kind, title, speaker, topic, scripture, description, body, video_id, audio_url, image_path, image_alt, published),
  delete on public.media to authenticated;

create policy "Members read their own requests; staff read what they handle"
  on public.requests for select to authenticated
  using (user_id = (select auth.uid()) or kind = any ((select private.handled_kinds())::public.request_kind[]));

create policy "Anyone reads event availability"
  on public.event_settings for select to anon, authenticated using (true);
create policy "Content managers add event settings"
  on public.event_settings for insert to authenticated
  with check ((select private.has_role('content_manager')));
create policy "Content managers change event settings"
  on public.event_settings for update to authenticated
  using ((select private.has_role('content_manager')))
  with check ((select private.has_role('content_manager')));

create policy "Anyone reads published testimonies"
  on public.testimonies for select to anon, authenticated using (true);
create policy "Anyone reads appointment types"
  on public.appointment_types for select to anon, authenticated using (true);

create policy "Visitors read open future slots"
  on public.appointment_slots for select to anon
  using (status = 'open' and starts_at > now());
create policy "Members read open slots and slots they booked; staff read all"
  on public.appointment_slots for select to authenticated
  using (
    (status = 'open' and starts_at > now())
    or (select private.has_role('prayer_team'))
    or exists (select 1 from public.appointments a
      where a.slot_id = appointment_slots.id and a.user_id = (select auth.uid()))
  );
create policy "Prayer team adds slots"
  on public.appointment_slots for insert to authenticated
  with check ((select private.has_role('prayer_team')));
create policy "Prayer team changes slots"
  on public.appointment_slots for update to authenticated
  using ((select private.has_role('prayer_team')))
  with check ((select private.has_role('prayer_team')));

create policy "Members read their own appointments; prayer team reads all"
  on public.appointments for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_role('prayer_team')));

create policy "Visitors read published media"
  on public.media for select to anon using (published);
create policy "Members read published media; content managers read all"
  on public.media for select to authenticated
  using (published or (select private.has_role('content_manager')));
create policy "Content managers add media"
  on public.media for insert to authenticated
  with check ((select private.has_role('content_manager')));
create policy "Content managers change media"
  on public.media for update to authenticated
  using ((select private.has_role('content_manager')))
  with check ((select private.has_role('content_manager')));
create policy "Content managers delete media"
  on public.media for delete to authenticated
  using ((select private.has_role('content_manager')));

create policy "Members read their saved media"
  on public.saved_media for select to authenticated using (user_id = (select auth.uid()));
create policy "Members save media"
  on public.saved_media for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Members remove saved media"
  on public.saved_media for delete to authenticated using (user_id = (select auth.uid()));

create policy "Members read their notifications"
  on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "Members mark notifications read"
  on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Gallery images -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

create policy "Content managers list media files"
  on storage.objects for select to authenticated
  using (bucket_id = 'media' and (select private.has_role('content_manager')));
create policy "Content managers upload media files"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (select private.has_role('content_manager')));
create policy "Content managers delete media files"
  on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (select private.has_role('content_manager')));
