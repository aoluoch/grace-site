-- Email and SMS campaigns to people who opted in.
--
-- Staff with the communications role write drafts. Scheduling needs the
-- current recipient count, so nobody sends to an audience they have not seen.
-- The `messages` Edge Function does the sending. Staff never see the list of
-- addresses, only counts.

-- Campaigns ------------------------------------------------------------------

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  channel text not null check (channel in ('email', 'sms')),
  audience text not null default 'everyone' check (audience in ('everyone', 'subscribers', 'members')),
  subject text check (char_length(subject) <= 150),
  body text not null default '' check (char_length(body) <= 10000),
  status text not null default 'draft'
    check (status in ('draft', 'scheduled', 'sending', 'sent', 'cancelled')),
  send_at timestamptz,
  recipients integer,
  sent integer not null default 0,
  failed integer not null default 0,
  unsubscribed integer not null default 0,
  last_error text check (char_length(last_error) <= 300),
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  scheduled_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sent_at timestamptz
);
create index campaigns_due_idx on public.campaigns (send_at) where status in ('scheduled', 'sending');
create index campaigns_created_by_idx on public.campaigns (created_by);
create index campaigns_scheduled_by_idx on public.campaigns (scheduled_by);
create trigger campaigns_touch_updated_at before update on public.campaigns
  for each row execute function private.touch_updated_at();

-- Who each campaign went to. Addresses are removed after 180 days; the
-- unsubscribe link in an old message then explains how to opt out instead.
create table private.campaign_recipients (
  id bigint generated always as identity primary key,
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  address text,
  token text not null unique,
  status text not null default 'pending' check (status in ('pending', 'sending', 'sent', 'failed')),
  provider_id text,
  error text,
  sent_at timestamptz,
  unsubscribed_at timestamptz,
  unique (campaign_id, address)
);
create index campaign_recipients_queue_idx on private.campaign_recipients (campaign_id, status);

-- Addresses that must never receive campaigns: unsubscribed, bounced or
-- complained. Opting in again on purpose removes the entry.
create table private.suppressions (
  channel text not null check (channel in ('email', 'sms')),
  address text not null,
  reason text not null check (reason in ('unsubscribed', 'bounced', 'complained')),
  created_at timestamptz not null default now(),
  primary key (channel, address)
);

alter table public.campaigns enable row level security;
alter table private.campaign_recipients enable row level security;
alter table private.suppressions enable row level security;

revoke all on public.campaigns from anon, authenticated, service_role;
grant select, delete on public.campaigns to authenticated;
grant insert (name, channel, audience, subject, body) on public.campaigns to authenticated;
grant update (name, channel, audience, subject, body) on public.campaigns to authenticated;

create policy "Communications staff read campaigns" on public.campaigns
  for select to authenticated using ((select private.has_role('communications')));
create policy "Communications staff add drafts" on public.campaigns
  for insert to authenticated with check ((select private.has_role('communications')) and status = 'draft');
create policy "Communications staff edit drafts" on public.campaigns
  for update to authenticated
  using ((select private.has_role('communications')) and status = 'draft')
  with check ((select private.has_role('communications')) and status = 'draft');
create policy "Communications staff delete drafts" on public.campaigns
  for delete to authenticated using ((select private.has_role('communications')) and status = 'draft');

-- Helpers ------------------------------------------------------------------

-- A phone number in international form, or null when it cannot be used.
create function private.sms_number(p text)
returns text language sql immutable set search_path = '' as $$
  select case
    when d ~ '^0[17][0-9]{8}$' then '+254' || substr(d, 2)
    when d ~ '^254[17][0-9]{8}$' then '+' || d
    when d ~ '^[17][0-9]{8}$' then '+254' || d
    when btrim(coalesce(p, '')) like '+%' and d ~ '^[1-9][0-9]{7,14}$' then '+' || d
  end
  from (select regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g') as d) x;
$$;

-- Everyone a campaign may reach right now: opted in to that channel, not
-- suppressed, each address once.
create function private.audience(p_channel text, p_audience text)
returns table (address text)
language sql stable security definer set search_path = '' as $$
  with people as (
    select lower(s.email) as email, s.phone
      from private.subscribers s
      where p_audience in ('everyone', 'subscribers')
        and case when p_channel = 'email' then s.email_opt_in else s.sms_opt_in end
    union all
    select lower(u.email), p.phone
      from public.profiles p join auth.users u on u.id = p.id
      where p_audience in ('everyone', 'members')
        and u.email_confirmed_at is not null
        and u.deleted_at is null
        and case when p_channel = 'email' then p.email_opt_in else p.sms_opt_in end
  )
  select distinct a.address
  from (select case when p_channel = 'email' then email else private.sms_number(phone) end as address from people) a
  where a.address is not null
    and not exists (select 1 from private.suppressions x where x.channel = p_channel and x.address = a.address);
$$;

create function private.new_token()
returns text language sql volatile set search_path = '' as $$
  select substr(translate(encode(extensions.gen_random_bytes(12), 'base64'), '+/=', 'xyz'), 1, 14);
$$;

-- Staff ----------------------------------------------------------------------

create function private.campaign_estimate(p_channel text, p_audience text)
returns integer language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.has_role('communications') then raise exception 'not_allowed' using errcode = '42501'; end if;
  return (select count(*) from private.audience(p_channel, p_audience));
end;
$$;

/*
 * Moves a finished draft to the queue. p_expected must be the count the person
 * just confirmed: if the audience changed since, they are asked to look again.
 */
create function private.schedule_campaign(p_id uuid, p_send_at timestamptz, p_expected integer)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.campaigns;
  v_count integer;
begin
  if not private.has_role('communications') then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into v from public.campaigns where id = p_id for update;
  if v.id is null or v.status <> 'draft' then raise exception 'invalid_status'; end if;
  if char_length(btrim(v.body)) = 0
    or (v.channel = 'email' and char_length(btrim(coalesce(v.subject, ''))) = 0)
    or (v.channel = 'sms' and char_length(v.body) > 300) then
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
  perform private.log('campaign_scheduled: ' || v_count || ' ' || v.channel, 'campaign', p_id::text);
end;
$$;

-- Takes a scheduled campaign back to draft, until sending has started.
create function private.cancel_campaign(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role('communications') then raise exception 'not_allowed' using errcode = '42501'; end if;
  update public.campaigns set status = 'draft', send_at = null, recipients = null, scheduled_by = null
    where id = p_id and status = 'scheduled';
  if not found then raise exception 'invalid_status'; end if;
  perform private.log('campaign_unscheduled', 'campaign', p_id::text);
end;
$$;

-- What a test send needs: the campaign, and the caller's own address only.
create function private.campaign_test(p_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v public.campaigns;
begin
  if not private.has_role('communications') then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into v from public.campaigns where id = p_id;
  if v.id is null then raise exception 'not_allowed' using errcode = '42501'; end if;
  perform private.log('campaign_test', 'campaign', p_id::text);
  return jsonb_build_object(
    'channel', v.channel, 'subject', v.subject, 'body', v.body,
    'address', case when v.channel = 'email'
      then (select email from auth.users where id = (select auth.uid()))
      else private.sms_number((select phone from public.profiles where id = (select auth.uid()))) end);
end;
$$;

-- Sending (the messages function only) -------------------------------------

-- The next campaign with work to do. Builds its recipient list on first claim.
create function private.claim_campaign()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v public.campaigns;
begin
  -- Recipients stuck mid-send for a while are counted as failed, never resent.
  update private.campaign_recipients set status = 'failed', error = 'No answer from the provider'
    where status = 'sending' and sent_at < now() - interval '15 minutes';

  select * into v from public.campaigns
    where status in ('scheduled', 'sending') and send_at <= now()
    order by send_at limit 1 for update skip locked;
  if v.id is null then return null; end if;

  if v.status = 'scheduled' then
    insert into private.campaign_recipients (campaign_id, address, token)
      select v.id, a.address, private.new_token() from private.audience(v.channel, v.audience) a
      on conflict do nothing;
    update public.campaigns set status = 'sending',
      recipients = (select count(*) from private.campaign_recipients where campaign_id = v.id)
      where id = v.id;
  end if;
  return jsonb_build_object('id', v.id, 'channel', v.channel, 'subject', v.subject, 'body', v.body);
end;
$$;

-- Hands out the next recipients, marking them so no other run sends to them.
create function private.next_recipients(p_campaign uuid, p_limit integer)
returns table (id bigint, address text, token text)
language sql security definer set search_path = '' as $$
  update private.campaign_recipients r set status = 'sending', sent_at = now()
  where r.id in (
    select id from private.campaign_recipients
    where campaign_id = p_campaign and status = 'pending'
    order by id limit least(p_limit, 500) for update skip locked
  )
  returning r.id, r.address, r.token;
$$;

-- Records what the provider said, and closes the campaign when nothing is left.
create function private.record_results(p_campaign uuid, p_results jsonb, p_error text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update private.campaign_recipients r set
    status = case when (x.ok) then 'sent' else 'failed' end,
    provider_id = left(x.provider_id, 120), error = left(x.error, 300), sent_at = now()
  from jsonb_to_recordset(p_results) as x(id bigint, ok boolean, provider_id text, error text)
  where r.id = x.id and r.campaign_id = p_campaign;

  update public.campaigns c set
    sent = (select count(*) from private.campaign_recipients where campaign_id = c.id and status = 'sent'),
    failed = (select count(*) from private.campaign_recipients where campaign_id = c.id and status = 'failed'),
    last_error = coalesce(left(p_error, 300), c.last_error)
  where c.id = p_campaign;

  update public.campaigns set status = 'sent', sent_at = now()
  where id = p_campaign and status = 'sending'
    and not exists (select 1 from private.campaign_recipients
      where campaign_id = p_campaign and status in ('pending', 'sending'));
end;
$$;

-- Leaves a campaign queued with a reason, when the provider is not set up.
create function private.campaign_problem(p_campaign uuid, p_error text)
returns void language sql security definer set search_path = '' as $$
  update public.campaigns set last_error = left(p_error, 300) where id = p_campaign;
$$;

-- Unsubscribing ------------------------------------------------------------

-- Shows which channel a link is for, with the address mostly hidden.
create function private.unsubscribe_info(p_token text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'channel', c.channel,
    'address', case
      when c.channel = 'email' then left(r.address, 1) || '•••@' || split_part(r.address, '@', 2)
      else '•••' || right(r.address, 3) end,
    'done', r.unsubscribed_at is not null
      or exists (select 1 from private.suppressions x where x.channel = c.channel and x.address = r.address))
  from private.campaign_recipients r join public.campaigns c on c.id = r.campaign_id
  where r.token = p_token and r.address is not null;
$$;

-- Stops every campaign of that channel to that address. Safe to repeat.
create function private.unsubscribe(p_token text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_channel text;
  v_address text;
  v_campaign uuid;
begin
  select c.channel, r.address, c.id into v_channel, v_address, v_campaign
    from private.campaign_recipients r join public.campaigns c on c.id = r.campaign_id
    where r.token = p_token and r.address is not null;
  if v_address is null then return null; end if;

  insert into private.suppressions (channel, address, reason)
    values (v_channel, v_address, 'unsubscribed') on conflict do nothing;
  if v_channel = 'email' then
    update private.subscribers set email_opt_in = false, updated_at = now() where email = v_address;
    update public.profiles p set email_opt_in = false
      from auth.users u where u.id = p.id and lower(u.email) = v_address;
  else
    update private.subscribers set sms_opt_in = false, updated_at = now() where private.sms_number(phone) = v_address;
    update public.profiles set sms_opt_in = false where private.sms_number(phone) = v_address;
  end if;
  update private.campaign_recipients set unsubscribed_at = now()
    where token = p_token and unsubscribed_at is null;
  if found then
    update public.campaigns set unsubscribed = unsubscribed + 1 where id = v_campaign;
  end if;
  return v_channel;
end;
$$;

-- Opting in again on purpose lifts an unsubscribe (but not a bounce).
create function private.lift_suppression()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'subscribers' then
    if new.email_opt_in and not coalesce(old.email_opt_in, false) then
      delete from private.suppressions where channel = 'email' and address = new.email and reason = 'unsubscribed';
    end if;
    if new.sms_opt_in and not coalesce(old.sms_opt_in, false) then
      delete from private.suppressions where channel = 'sms' and address = private.sms_number(new.phone) and reason = 'unsubscribed';
    end if;
  else
    if new.email_opt_in and not old.email_opt_in then
      delete from private.suppressions where channel = 'email' and reason = 'unsubscribed'
        and address = (select lower(email) from auth.users where id = new.id);
    end if;
    if new.sms_opt_in and not old.sms_opt_in then
      delete from private.suppressions where channel = 'sms' and reason = 'unsubscribed' and address = private.sms_number(new.phone);
    end if;
  end if;
  return new;
end;
$$;
create trigger subscribers_lift_suppression after insert or update on private.subscribers
  for each row execute function private.lift_suppression();
create trigger profiles_lift_suppression after update of email_opt_in, sms_opt_in on public.profiles
  for each row execute function private.lift_suppression();

-- Removes addresses from old campaigns. Counts stay.
create function private.forget_old_recipients()
returns void language sql security definer set search_path = '' as $$
  update private.campaign_recipients r set address = null
  from public.campaigns c
  where c.id = r.campaign_id and r.address is not null and c.sent_at < now() - interval '180 days';
$$;

-- Wrappers ------------------------------------------------------------------

create function public.campaign_estimate(p_channel text, p_audience text) returns integer
  language sql security invoker set search_path = '' as 'select private.campaign_estimate(p_channel, p_audience)';
create function public.schedule_campaign(p_id uuid, p_send_at timestamptz, p_expected integer) returns void
  language sql security invoker set search_path = '' as 'select private.schedule_campaign(p_id, p_send_at, p_expected)';
create function public.cancel_campaign(p_id uuid) returns void
  language sql security invoker set search_path = '' as 'select private.cancel_campaign(p_id)';
create function public.campaign_test(p_id uuid) returns jsonb
  language sql security invoker set search_path = '' as 'select private.campaign_test(p_id)';
create function public.claim_campaign() returns jsonb
  language sql security invoker set search_path = '' as 'select private.claim_campaign()';
create function public.next_recipients(p_campaign uuid, p_limit integer) returns table (id bigint, address text, token text)
  language sql security invoker set search_path = '' as 'select * from private.next_recipients(p_campaign, p_limit)';
create function public.record_results(p_campaign uuid, p_results jsonb, p_error text) returns void
  language sql security invoker set search_path = '' as 'select private.record_results(p_campaign, p_results, p_error)';
create function public.campaign_problem(p_campaign uuid, p_error text) returns void
  language sql security invoker set search_path = '' as 'select private.campaign_problem(p_campaign, p_error)';
create function public.unsubscribe_info(p_token text) returns jsonb
  language sql security invoker set search_path = '' as 'select private.unsubscribe_info(p_token)';
create function public.unsubscribe(p_token text) returns text
  language sql security invoker set search_path = '' as 'select private.unsubscribe(p_token)';

revoke all on function
  private.sms_number(text), private.audience(text, text), private.new_token(),
  private.campaign_estimate(text, text), private.schedule_campaign(uuid, timestamptz, integer),
  private.cancel_campaign(uuid), private.campaign_test(uuid), private.claim_campaign(),
  private.next_recipients(uuid, integer), private.record_results(uuid, jsonb, text),
  private.campaign_problem(uuid, text), private.unsubscribe_info(text), private.unsubscribe(text),
  private.lift_suppression(), private.forget_old_recipients(),
  public.campaign_estimate(text, text), public.schedule_campaign(uuid, timestamptz, integer),
  public.cancel_campaign(uuid), public.campaign_test(uuid), public.claim_campaign(),
  public.next_recipients(uuid, integer), public.record_results(uuid, jsonb, text),
  public.campaign_problem(uuid, text), public.unsubscribe_info(text), public.unsubscribe(text)
from public, anon, authenticated;

-- Staff, through the website.
grant execute on function
  private.campaign_estimate(text, text), private.schedule_campaign(uuid, timestamptz, integer),
  private.cancel_campaign(uuid), private.campaign_test(uuid),
  public.campaign_estimate(text, text), public.schedule_campaign(uuid, timestamptz, integer),
  public.cancel_campaign(uuid), public.campaign_test(uuid)
to authenticated;
-- The messages Edge Function.
grant execute on function
  private.claim_campaign(), private.next_recipients(uuid, integer), private.record_results(uuid, jsonb, text),
  private.campaign_problem(uuid, text), private.unsubscribe_info(text), private.unsubscribe(text),
  public.claim_campaign(), public.next_recipients(uuid, integer), public.record_results(uuid, jsonb, text),
  public.campaign_problem(uuid, text), public.unsubscribe_info(text), public.unsubscribe(text)
to service_role;

-- Schedule ------------------------------------------------------------------

-- The function checks this value, so only the database's own timer can start sending.
select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'messages_cron_secret',
  'Lets pg_cron start the messages Edge Function');

create function private.check_cron_secret(p_secret text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(p_secret = (select decrypted_secret from vault.decrypted_secrets where name = 'messages_cron_secret'), false);
$$;
create function public.check_cron_secret(p_secret text) returns boolean
  language sql security invoker set search_path = '' as 'select private.check_cron_secret(p_secret)';
revoke all on function private.check_cron_secret(text), public.check_cron_secret(text) from public, anon, authenticated;
grant execute on function private.check_cron_secret(text), public.check_cron_secret(text) to service_role;

-- Calls the function each minute, but only when a campaign is due.
create function private.start_due_campaigns()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.campaigns where status in ('scheduled', 'sending') and send_at <= now()) then
    perform net.http_post(
      url := 'https://avzelvtxavhuhoudpxjk.supabase.co/functions/v1/messages/run',
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret',
        (select decrypted_secret from vault.decrypted_secrets where name = 'messages_cron_secret')),
      body := '{}'::jsonb,
      timeout_milliseconds := 60000);
  end if;
end;
$$;
revoke all on function private.start_due_campaigns() from public, anon, authenticated;

select cron.schedule('send-campaigns', '* * * * *', 'select private.start_due_campaigns()');
select cron.schedule('forget-campaign-recipients', '30 3 * * *', 'select private.forget_old_recipients()');
