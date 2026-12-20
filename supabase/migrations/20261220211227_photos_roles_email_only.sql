-- Product photos, own-role protection and email-only announcements.

-- Product photos ---------------------------------------------------------------
-- Photos reach storage only through the images Edge Function, which compresses
-- them to WebP. Staff can no longer upload originals directly.
drop policy if exists "Store managers upload product files" on storage.objects;
update storage.buckets
  set allowed_mime_types = array['image/webp'], file_size_limit = 3145728
  where id = 'products';

-- Lets an Edge Function ask, as the caller, whether they hold a role.
create function public.has_staff_role(p_role public.app_role) returns boolean
  language sql stable security invoker set search_path = '' as 'select private.has_role(p_role)';
revoke all on function public.has_staff_role(public.app_role) from public, anon;
grant execute on function public.has_staff_role(public.app_role) to authenticated;

-- Roles --------------------------------------------------------------------------
-- Nobody can change their own roles, so a super admin cannot remove themselves
-- and nobody can widen their own access. Another super admin must do it.
create or replace function private.set_staff_role(p_email text, p_role public.app_role, p_grant boolean)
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
  if v_user = (select auth.uid()) then
    perform private.log('change own role refused', 'staff_role', v_user::text, false);
    raise exception 'cannot_change_self';
  end if;
  if p_grant then
    insert into public.staff_roles (user_id, role, granted_by)
    values (v_user, p_role, (select auth.uid())) on conflict do nothing;
  else
    delete from public.staff_roles where user_id = v_user and role = p_role;
  end if;
  perform private.log(
    case when p_grant then 'granted ' else 'removed ' end || p_role, 'staff_role', v_user::text);
end;
$$;

-- Email only ---------------------------------------------------------------------
-- SMS is no longer offered. Its consent and phone fields are removed, so the
-- ministry holds no data it does not use.
delete from private.suppressions where channel = 'sms';
delete from public.campaigns where channel = 'sms';
alter table public.campaigns drop constraint campaigns_channel_check;
alter table public.campaigns add constraint campaigns_channel_check check (channel = 'email');
alter table public.campaigns alter column channel set default 'email';
alter table private.suppressions drop constraint suppressions_channel_check;
alter table private.suppressions add constraint suppressions_channel_check check (channel = 'email');

create or replace function private.audience(p_channel text, p_audience text)
returns table (address text)
language sql stable security definer set search_path = '' as $$
  select distinct a.address
  from (
    select lower(s.email) as address
      from private.subscribers s
      where p_audience in ('everyone', 'subscribers') and s.email_opt_in
    union all
    select lower(u.email)
      from public.profiles p join auth.users u on u.id = p.id
      where p_audience in ('everyone', 'members')
        and p.email_opt_in and u.email_confirmed_at is not null and u.deleted_at is null
  ) a
  where p_channel = 'email' and a.address is not null
    and not exists (select 1 from private.suppressions x where x.channel = 'email' and x.address = a.address);
$$;

create or replace function private.campaign_test(p_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v public.campaigns;
begin
  if not private.has_role('communications') then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into v from public.campaigns where id = p_id;
  if v.id is null then raise exception 'not_allowed' using errcode = '42501'; end if;
  perform private.log('campaign_test', 'campaign', p_id::text);
  return jsonb_build_object('channel', v.channel, 'subject', v.subject, 'body', v.body,
    'address', (select email from auth.users where id = (select auth.uid())));
end;
$$;

create or replace function private.schedule_campaign(p_id uuid, p_send_at timestamptz, p_expected integer)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.campaigns;
  v_count integer;
begin
  if not private.has_role('communications') then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into v from public.campaigns where id = p_id for update;
  if v.id is null or v.status <> 'draft' then raise exception 'invalid_status'; end if;
  if char_length(btrim(v.body)) = 0 or char_length(btrim(coalesce(v.subject, ''))) = 0 then
    raise exception 'invalid_details';
  end if;
  if p_send_at is null or p_send_at < now() - interval '5 minutes' or p_send_at > now() + interval '90 days' then
    raise exception 'invalid_time';
  end if;
  v_count := (select count(*) from private.audience(v.channel, v.audience));
  if v_count = 0 then raise exception 'no_recipients'; end if;
  if v_count <> p_expected then raise exception 'audience_changed'; end if;
  update public.campaigns set status = 'scheduled', send_at = greatest(p_send_at, now()),
    recipients = v_count, scheduled_by = (select auth.uid()), last_error = null
    where id = p_id;
  perform private.log('campaign_scheduled: ' || v_count || ' email', 'campaign', p_id::text);
end;
$$;

create or replace function private.claim_campaign(p_channels text[])
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v public.campaigns;
begin
  update private.campaign_recipients set status = 'failed', error = 'No answer from the provider'
    where status = 'sending' and sent_at < now() - interval '15 minutes';

  update public.campaigns set last_error = 'Email sending is not set up yet.'
    where status = 'scheduled' and send_at <= now() and not ('email' = any (p_channels))
      and last_error is distinct from 'Email sending is not set up yet.';

  select * into v from public.campaigns
    where status in ('scheduled', 'sending') and send_at <= now() and channel = any (p_channels)
    order by send_at limit 1 for update skip locked;
  if v.id is null then return null; end if;

  if v.status = 'scheduled' then
    insert into private.campaign_recipients (campaign_id, address, token)
      select v.id, a.address, private.new_token() from private.audience(v.channel, v.audience) a
      on conflict do nothing;
    update public.campaigns set status = 'sending', last_error = null,
      recipients = (select count(*) from private.campaign_recipients where campaign_id = v.id)
      where id = v.id;
  end if;
  return jsonb_build_object('id', v.id, 'channel', v.channel, 'subject', v.subject, 'body', v.body);
end;
$$;

create or replace function private.unsubscribe_info(p_token text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'channel', 'email',
    'address', left(r.address, 1) || '•••@' || split_part(r.address, '@', 2),
    'done', r.unsubscribed_at is not null
      or exists (select 1 from private.suppressions x where x.channel = 'email' and x.address = r.address))
  from private.campaign_recipients r
  where r.token = p_token and r.address is not null;
$$;

create or replace function private.unsubscribe(p_token text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_address text;
  v_campaign uuid;
begin
  select r.address, r.campaign_id into v_address, v_campaign
    from private.campaign_recipients r
    where r.token = p_token and r.address is not null;
  if v_address is null then return null; end if;

  insert into private.suppressions (channel, address, reason)
    values ('email', v_address, 'unsubscribed') on conflict do nothing;
  update private.subscribers set email_opt_in = false, updated_at = now() where email = v_address;
  update public.profiles p set email_opt_in = false
    from auth.users u where u.id = p.id and lower(u.email) = v_address;
  update private.campaign_recipients set unsubscribed_at = now()
    where token = p_token and unsubscribed_at is null;
  if found then
    update public.campaigns set unsubscribed = unsubscribed + 1 where id = v_campaign;
  end if;
  return 'email';
end;
$$;

drop trigger subscribers_lift_suppression on private.subscribers;
drop trigger profiles_lift_suppression on public.profiles;
create or replace function private.lift_suppression()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.email_opt_in and not coalesce(old.email_opt_in, false) then
    delete from private.suppressions where channel = 'email' and reason = 'unsubscribed'
      and address = case when tg_table_name = 'subscribers' then new.email
        else (select lower(email) from auth.users where id = new.id) end;
  end if;
  return new;
end;
$$;

alter table public.profiles drop column sms_opt_in;
alter table private.subscribers drop column sms_opt_in, drop column phone;

create trigger subscribers_lift_suppression after insert or update on private.subscribers
  for each row execute function private.lift_suppression();
create trigger profiles_lift_suppression after update of email_opt_in on public.profiles
  for each row execute function private.lift_suppression();

drop function public.subscribe(text, text, text, boolean, boolean);
-- Adds consent; it never removes it or reveals whether an address is known.
create function public.subscribe(p_email text, p_name text)
returns void language sql security invoker set search_path = '' as $$
  insert into private.subscribers as s (email, name, email_opt_in)
  values (lower(p_email), p_name, true)
  on conflict (email) do update set email_opt_in = true, updated_at = now();
$$;
revoke all on function public.subscribe(text, text) from public, anon, authenticated;
grant execute on function public.subscribe(text, text) to service_role;

drop function private.sms_number(text);
