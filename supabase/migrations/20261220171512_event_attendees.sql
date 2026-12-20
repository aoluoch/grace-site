-- Attendee list for check-in. Opening it is logged, like any private record.
create function private.list_attendees(p_event_id text)
returns table (id uuid, reference text, name text, email text, party_size integer, status text, created_at timestamptz)
language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role('content_manager') then
    perform private.log('open_attendees', 'event', left(p_event_id, 64), false);
    return;
  end if;
  perform private.log('open_attendees', 'event', left(p_event_id, 64));
  return query
    select r.id, r.reference, d.details ->> 'name', d.details ->> 'email', r.party_size, r.status, r.created_at
    from public.requests r
    left join private.request_details d on d.request_id = r.id
    where r.kind = 'event' and r.event_id = p_event_id
    order by r.created_at desc
    limit 5000;
end;
$$;

create function public.list_attendees(p_event_id text)
returns table (id uuid, reference text, name text, email text, party_size integer, status text, created_at timestamptz)
language sql security invoker set search_path = '' as 'select * from private.list_attendees(p_event_id)';

revoke execute on function private.list_attendees(text), public.list_attendees(text) from public, anon;
grant execute on function private.list_attendees(text), public.list_attendees(text) to authenticated;
