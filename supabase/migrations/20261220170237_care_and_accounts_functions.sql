-- Helpers --------------------------------------------------------------------

create function private.make_reference(prefix text)
returns text language sql volatile set search_path = '' as $$
  select prefix || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
$$;

/* The kinds of request the caller's roles allow. */
create function private.handled_kinds()
returns public.request_kind[]
language sql stable security definer set search_path = '' as $$
  select array(
    select k from unnest(enum_range(null::public.request_kind)) k
    where case
      when k in ('prayer', 'counselling') then private.has_role('prayer_team')
      when k = 'testimony' then private.has_role('prayer_team') or private.has_role('content_manager')
      else private.has_role('content_manager')
    end
  );
$$;

create function private.log(p_action text, p_type text, p_id text, p_allowed boolean default true)
returns void language sql security definer set search_path = '' as $$
  insert into public.audit_log (actor_id, action, resource_type, resource_id, allowed)
  values ((select auth.uid()), p_action, p_type, p_id, p_allowed);
$$;

create function private.notify(p_user uuid, p_area text, p_title text, p_link text)
returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, area, title, link)
  select p_user, p_area, p_title, p_link where p_user is not null;
$$;

/* Records staff changes to tables they may edit directly. */
create function private.audit_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_row jsonb := to_jsonb(coalesce(new, old));
begin
  if (select auth.uid()) is not null then
    perform private.log(
      tg_table_name || '.' || lower(tg_op), tg_table_name,
      coalesce(v_row ->> 'id', v_row ->> 'event_id')
    );
  end if;
  return null;
end;
$$;
create trigger media_audit after insert or update or delete on public.media
  for each row execute function private.audit_change();
create trigger slots_audit after insert or delete on public.appointment_slots
  for each row execute function private.audit_change();
create trigger slots_status_audit after update of status, capacity on public.appointment_slots
  for each row execute function private.audit_change();
create trigger event_settings_audit after insert or update of registration_open, capacity on public.event_settings
  for each row execute function private.audit_change();

/* Keeps event counts right and refuses places beyond capacity. */
create function private.count_registration()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_before integer := 0;
  v_after integer := 0;
  v_event public.event_settings;
begin
  if tg_op <> 'INSERT' and old.kind = 'event' and old.status <> 'cancelled' then
    v_before := old.party_size;
  end if;
  if tg_op <> 'DELETE' and new.kind = 'event' and new.status <> 'cancelled' then
    v_after := new.party_size;
  end if;
  if v_after = v_before then return null; end if;

  insert into public.event_settings (event_id)
  values (coalesce(new.event_id, old.event_id)) on conflict do nothing;
  update public.event_settings
    set registered = greatest(registered + v_after - v_before, 0)
    where event_id = coalesce(new.event_id, old.event_id)
    returning * into v_event;

  if v_after > v_before then
    if not v_event.registration_open then raise exception 'registration_closed'; end if;
    if v_event.registered > v_event.capacity then raise exception 'event_full'; end if;
  end if;
  return null;
end;
$$;
create trigger requests_count_registration
  after insert or update or delete on public.requests
  for each row execute function private.count_registration();

/* Frees the place when a member's account is deleted. */
create function private.release_deleted_booking()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.status = 'confirmed' then
    update public.appointment_slots set booked = greatest(booked - 1, 0) where id = old.slot_id;
  end if;
  return null;
end;
$$;
create trigger appointments_release_on_delete after delete on public.appointments
  for each row execute function private.release_deleted_booking();

-- Public submissions (Edge Function only) ---------------------------------------

create function public.create_request(
  p_kind public.request_kind, p_user uuid, p_category text, p_details jsonb,
  p_event_id text default null, p_event_title text default null,
  p_event_date timestamptz default null, p_party_size integer default 1
)
returns text language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid;
  v_reference text := private.make_reference(case p_kind
    when 'prayer' then 'PRY' when 'counselling' then 'CNS' when 'testimony' then 'TST'
    when 'membership' then 'MEM' when 'visit' then 'VIS' else 'EVT' end);
begin
  insert into public.requests
    (reference, kind, user_id, category, status, event_id, event_title, event_date, party_size)
  values
    (v_reference, p_kind, p_user, p_category,
     case when p_kind = 'event' then 'confirmed' else 'received' end,
     p_event_id, p_event_title, p_event_date, p_party_size)
  returning id into v_id;
  insert into private.request_details (request_id, details) values (v_id, p_details);
  return v_reference;
end;
$$;

/* Adds consent; it never removes it or reveals whether an address is known. */
create function public.subscribe(
  p_email text, p_name text, p_phone text, p_email_opt_in boolean, p_sms_opt_in boolean
)
returns void language sql security invoker set search_path = '' as $$
  insert into private.subscribers as s (email, name, phone, email_opt_in, sms_opt_in)
  values (lower(p_email), p_name, p_phone, p_email_opt_in, p_sms_opt_in)
  on conflict (email) do update set
    email_opt_in = s.email_opt_in or excluded.email_opt_in,
    sms_opt_in = s.sms_opt_in or excluded.sms_opt_in,
    phone = coalesce(s.phone, excluded.phone),
    updated_at = now();
$$;

-- Member actions ------------------------------------------------------------------

create function private.book_appointment(p_slot uuid, p_details jsonb)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_id uuid;
  v_reference text := private.make_reference('APT');
begin
  if v_user is null or coalesce((select (auth.jwt() ->> 'is_anonymous')::boolean), false) then
    raise exception 'sign_in_required';
  end if;
  if (p_details ->> 'consent') is distinct from 'true'
    or char_length(coalesce(p_details ->> 'name', '')) not between 1 and 120
    or char_length(coalesce(p_details ->> 'phone', '')) not between 7 and 32
    or char_length(coalesce(p_details ->> 'topic', '')) > 2000
    or coalesce(p_details ->> 'contact', '') not in ('phone', 'email')
  then
    raise exception 'invalid_details';
  end if;

  -- One booking at a time per member, so the limit below cannot be raced.
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  if (select count(*) from public.appointments a
      join public.appointment_slots s on s.id = a.slot_id
      where a.user_id = v_user and a.status = 'confirmed' and s.starts_at > now()) >= 3
  then
    raise exception 'too_many_bookings';
  end if;

  update public.appointment_slots set booked = booked + 1
    where id = p_slot and status = 'open' and starts_at > now() and booked < capacity;
  if not found then raise exception 'slot_unavailable'; end if;

  begin
    insert into public.appointments (reference, slot_id, user_id)
    values (v_reference, p_slot, v_user) returning id into v_id;
  exception when unique_violation then
    raise exception 'already_booked';
  end;

  insert into private.appointment_details (appointment_id, details)
  values (v_id, jsonb_build_object(
    'name', p_details ->> 'name',
    'email', (select email from auth.users where id = v_user),
    'phone', p_details ->> 'phone',
    'contact', p_details ->> 'contact',
    'topic', p_details ->> 'topic'
  ));
  perform private.notify(v_user, 'Appointments', 'Your appointment is booked', '/account/appointments');
  return v_reference;
end;
$$;

create function private.cancel_appointment(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_slot uuid;
begin
  update public.appointments a set status = 'cancelled'
    from public.appointment_slots s
    where a.id = p_id and a.user_id = (select auth.uid())
      and a.status = 'confirmed' and s.id = a.slot_id and s.starts_at > now()
    returning a.slot_id into v_slot;
  if v_slot is null then raise exception 'cannot_cancel'; end if;
  update public.appointment_slots set booked = booked - 1 where id = v_slot;
end;
$$;

create function private.cancel_registration(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.requests set status = 'cancelled'
    where id = p_id and kind = 'event' and user_id = (select auth.uid())
      and status = 'confirmed' and (event_date is null or event_date > now());
  if not found then raise exception 'cannot_cancel'; end if;
end;
$$;

-- Staff actions ---------------------------------------------------------------------

/* Returns a private record and logs who opened it. Refusals are logged too. */
create function private.open_request(p_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_request public.requests;
  v_details jsonb;
begin
  select * into v_request from public.requests where id = p_id;
  if v_request.id is null or not v_request.kind = any (private.handled_kinds()) then
    perform private.log('open_record', 'request', p_id::text, false);
    return null;
  end if;
  select details into v_details from private.request_details where request_id = p_id;
  if (v_details ->> 'hide_name') = 'true' then
    v_details := v_details - 'name';
    if v_details ->> 'follow_up' = 'none' then
      v_details := v_details - 'email' - 'phone';
    end if;
  end if;
  perform private.log('open_record', v_request.kind::text, v_request.reference);
  return jsonb_build_object(
    'request', to_jsonb(v_request) - 'user_id',
    'details', v_details,
    'assignee', (select full_name from public.profiles where id = v_request.assigned_to),
    'testimony', (select to_jsonb(t) from public.testimonies t where t.request_id = p_id),
    'notes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'note', n.note, 'created_at', n.created_at,
        'author', coalesce(p.full_name, 'Former staff')) order by n.created_at desc)
      from private.request_notes n left join public.profiles p on p.id = n.author_id
      where n.request_id = p_id), '[]'::jsonb)
  );
end;
$$;

create function private.update_request(
  p_id uuid, p_status text, p_note text, p_assign_to_me boolean
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_old public.requests;
begin
  select * into v_old from public.requests where id = p_id for update;
  if v_old.id is null or not v_old.kind = any (private.handled_kinds()) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if p_status is not null and p_status <> v_old.status then
    if not p_status = any (case v_old.kind
      when 'event' then array['confirmed', 'attended', 'cancelled']
      -- Testimonies are published only through publish_testimony.
      when 'testimony' then array['received', 'in_review', 'follow_up', 'declined']
      else array['received', 'in_review', 'follow_up', 'completed', 'declined']
    end) or v_old.status = 'published' then
      raise exception 'invalid_status';
    end if;
    update public.requests set status = p_status where id = p_id;
    perform private.log('status: ' || v_old.status || ' to ' || p_status, v_old.kind::text, v_old.reference);
    perform private.notify(v_old.user_id,
      case v_old.kind when 'event' then 'Events' when 'membership' then 'Membership' else 'Prayer & care' end,
      'There is an update on ' || v_old.reference,
      case v_old.kind when 'event' then '/account/events' when 'membership' then '/account/membership'
        else '/account/prayer' end);
  end if;
  if p_assign_to_me then
    update public.requests set assigned_to = (select auth.uid()) where id = p_id;
    perform private.log('assigned_to_self', v_old.kind::text, v_old.reference);
  end if;
  if nullif(trim(p_note), '') is not null then
    insert into private.request_notes (request_id, author_id, note)
    values (p_id, (select auth.uid()), trim(p_note));
    perform private.log('note_added', v_old.kind::text, v_old.reference);
  end if;
end;
$$;

/* Publishing needs the author's consent; their anonymity choice always wins. */
create function private.publish_testimony(p_id uuid, p_publish boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_request public.requests;
  v_details jsonb;
begin
  select * into v_request from public.requests where id = p_id and kind = 'testimony' for update;
  if v_request.id is null or not 'testimony' = any (private.handled_kinds()) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if not p_publish then
    delete from public.testimonies where request_id = p_id;
    update public.requests set status = 'in_review' where id = p_id;
    perform private.log('unpublished', 'testimony', v_request.reference);
    return;
  end if;
  select details into v_details from private.request_details where request_id = p_id;
  if (v_details ->> 'publish_consent') is distinct from 'true' then
    raise exception 'no_consent';
  end if;
  insert into public.testimonies (request_id, display_name, category, title, body)
  values (p_id,
    case when v_details ->> 'anonymous' = 'true' then 'Anonymous' else v_details ->> 'name' end,
    v_request.category, v_details ->> 'title', v_details ->> 'message')
  on conflict (request_id) do nothing;
  update public.requests set status = 'published' where id = p_id;
  perform private.log('published', 'testimony', v_request.reference);
  perform private.notify(v_request.user_id, 'Prayer & care', 'Your testimony has been published', '/testimonies');
end;
$$;

create function private.open_appointment(p_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_reference text;
begin
  select reference into v_reference from public.appointments where id = p_id;
  if v_reference is null or not private.has_role('prayer_team') then
    perform private.log('open_record', 'appointment', p_id::text, false);
    return null;
  end if;
  perform private.log('open_record', 'appointment', v_reference);
  return (select details from private.appointment_details where appointment_id = p_id);
end;
$$;

create function private.set_appointment_status(p_id uuid, p_status text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_old public.appointments;
begin
  if not private.has_role('prayer_team') then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  select * into v_old from public.appointments where id = p_id for update;
  if v_old.status is distinct from 'confirmed'
    or p_status not in ('completed', 'missed', 'cancelled') then
    raise exception 'invalid_status';
  end if;
  update public.appointments set status = p_status where id = p_id;
  if p_status = 'cancelled' then
    update public.appointment_slots set booked = booked - 1 where id = v_old.slot_id;
    perform private.notify(v_old.user_id, 'Appointments',
      'Your appointment was cancelled by the ministry', '/account/appointments');
  end if;
  perform private.log('status: confirmed to ' || p_status, 'appointment', v_old.reference);
end;
$$;

create function private.list_staff()
returns table (user_id uuid, email text, full_name text, roles public.app_role[], two_step boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.has_role('super_admin') then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  return query
    select u.id, u.email::text, coalesce(p.full_name, ''), array_agg(r.role order by r.role),
      exists (select 1 from auth.mfa_factors f where f.user_id = u.id and f.status = 'verified')
    from public.staff_roles r
    join auth.users u on u.id = r.user_id
    left join public.profiles p on p.id = u.id
    group by u.id, u.email, p.full_name
    order by u.email;
end;
$$;

create function private.set_staff_role(p_email text, p_role public.app_role, p_grant boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid;
begin
  if not private.has_role('super_admin') then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  select id into v_user from auth.users
    where lower(email) = lower(trim(p_email)) and email_confirmed_at is not null;
  if v_user is null then raise exception 'no_such_account'; end if;
  if p_grant then
    insert into public.staff_roles (user_id, role, granted_by)
    values (v_user, p_role, (select auth.uid())) on conflict do nothing;
  else
    -- Stops the last administrators locking everyone out.
    if v_user = (select auth.uid()) and p_role = 'super_admin' then
      raise exception 'cannot_remove_self';
    end if;
    delete from public.staff_roles where user_id = v_user and role = p_role;
  end if;
  perform private.log(
    case when p_grant then 'granted ' else 'removed ' end || p_role, 'staff_role', v_user::text);
end;
$$;

-- Wrappers the website calls; each runs with the caller's own rights -------------------

create function public.book_appointment(p_slot uuid, p_details jsonb) returns text
  language sql security invoker set search_path = '' as 'select private.book_appointment(p_slot, p_details)';
create function public.cancel_appointment(p_id uuid) returns void
  language sql security invoker set search_path = '' as 'select private.cancel_appointment(p_id)';
create function public.cancel_registration(p_id uuid) returns void
  language sql security invoker set search_path = '' as 'select private.cancel_registration(p_id)';
create function public.open_request(p_id uuid) returns jsonb
  language sql security invoker set search_path = '' as 'select private.open_request(p_id)';
create function public.update_request(p_id uuid, p_status text, p_note text, p_assign_to_me boolean) returns void
  language sql security invoker set search_path = '' as 'select private.update_request(p_id, p_status, p_note, p_assign_to_me)';
create function public.publish_testimony(p_id uuid, p_publish boolean) returns void
  language sql security invoker set search_path = '' as 'select private.publish_testimony(p_id, p_publish)';
create function public.open_appointment(p_id uuid) returns jsonb
  language sql security invoker set search_path = '' as 'select private.open_appointment(p_id)';
create function public.set_appointment_status(p_id uuid, p_status text) returns void
  language sql security invoker set search_path = '' as 'select private.set_appointment_status(p_id, p_status)';
create function public.list_staff()
  returns table (user_id uuid, email text, full_name text, roles public.app_role[], two_step boolean)
  language sql security invoker set search_path = '' as 'select * from private.list_staff()';
create function public.set_staff_role(p_email text, p_role public.app_role, p_grant boolean) returns void
  language sql security invoker set search_path = '' as 'select private.set_staff_role(p_email, p_role, p_grant)';

-- Function grants: closed first, then opened one by one --------------------------------

revoke execute on all functions in schema private from public, anon;
revoke execute on all functions in schema public from public, anon;

grant execute on function
  private.handled_kinds(),
  private.book_appointment(uuid, jsonb), public.book_appointment(uuid, jsonb),
  private.cancel_appointment(uuid), public.cancel_appointment(uuid),
  private.cancel_registration(uuid), public.cancel_registration(uuid),
  private.open_request(uuid), public.open_request(uuid),
  private.update_request(uuid, text, text, boolean), public.update_request(uuid, text, text, boolean),
  private.publish_testimony(uuid, boolean), public.publish_testimony(uuid, boolean),
  private.open_appointment(uuid), public.open_appointment(uuid),
  private.set_appointment_status(uuid, text), public.set_appointment_status(uuid, text),
  private.list_staff(), public.list_staff(),
  private.set_staff_role(text, public.app_role, boolean), public.set_staff_role(text, public.app_role, boolean)
to authenticated;

grant execute on function
  private.make_reference(text),
  public.create_request(public.request_kind, uuid, text, jsonb, text, text, timestamptz, integer),
  public.subscribe(text, text, text, boolean, boolean)
to service_role;
