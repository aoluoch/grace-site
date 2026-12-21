-- Emails sent to people after something happens on the website: a gift or an
-- order is paid, an order is sent, someone subscribes, sends a form or books
-- an appointment. Each event queues one email, once (dedupe). The messages
-- function sends them through Resend and retries failures.
-- Prayer and counselling messages are never copied into emails.

create table private.email_outbox (
  id bigint generated always as identity primary key,
  kind text not null check (kind in (
    'gift_receipt', 'gift_review', 'gift_refunded',
    'order_confirmed', 'order_review', 'order_shipped', 'order_delivered', 'order_cancelled', 'order_refunded',
    'newsletter_welcome', 'request_received', 'appointment_booked', 'appointment_cancelled')),
  address text not null check (char_length(address) between 3 and 254),
  payload jsonb not null default '{}'::jsonb,
  dedupe text not null unique,
  -- Lets the person unsubscribe from the welcome email.
  token text unique,
  status text not null default 'queued' check (status in ('queued', 'sending', 'sent', 'failed')),
  attempts integer not null default 0,
  provider_id text,
  error text,
  created_at timestamptz not null default now(),
  next_try_at timestamptz not null default now(),
  claimed_at timestamptz,
  sent_at timestamptz
);
alter table private.email_outbox enable row level security;
revoke all on private.email_outbox from public, anon, authenticated;
create index email_outbox_due_idx on private.email_outbox (next_try_at) where status = 'queued';

/** Asks the messages function to send queued emails now. Runs after the transaction commits. */
create function private.kick_emails()
returns void
language sql
security definer
set search_path = ''
as $$
  select net.http_post(
    url := 'https://avzelvtxavhuhoudpxjk.supabase.co/functions/v1/messages/outbox',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret',
      (select decrypted_secret from vault.decrypted_secrets where name = 'messages_cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000);
$$;

create function private.queue_email(p_kind text, p_address text, p_payload jsonb, p_dedupe text, p_token text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_address text := lower(trim(p_address));
begin
  if v_address is null or v_address !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then return; end if;
  -- Addresses that bounced or reported us get nothing more.
  if exists (select 1 from private.suppressions
             where channel = 'email' and address = v_address and reason in ('bounced', 'complained')) then
    return;
  end if;
  insert into private.email_outbox (kind, address, payload, dedupe, token)
  values (p_kind, v_address, coalesce(p_payload, '{}'::jsonb), p_dedupe, p_token)
  on conflict (dedupe) do nothing;
  if found then perform private.kick_emails(); end if;
end;
$$;

/** The next emails to send, locked so two runs never send the same one. */
create function private.claim_emails(p_limit integer)
returns table (id bigint, kind text, address text, payload jsonb, token text)
language sql
security definer
set search_path = ''
as $$
  update private.email_outbox o
  set status = 'sending', attempts = o.attempts + 1, claimed_at = now()
  where o.id in (
    select x.id from private.email_outbox x
    where (x.status = 'queued' and x.next_try_at <= now())
       or (x.status = 'sending' and x.claimed_at < now() - interval '10 minutes')
    order by x.id
    limit least(greatest(p_limit, 1), 50)
    for update skip locked)
  returning o.id, o.kind, o.address, o.payload, o.token;
$$;

/** Records what the provider said. Failures are retried with growing waits, five times. */
create function private.email_results(p_results jsonb)
returns void
language sql
security definer
set search_path = ''
as $$
  update private.email_outbox o set
    status = case when x.ok then 'sent'
                  when x.permanent or o.attempts >= 5 then 'failed'
                  else 'queued' end,
    provider_id = left(x.provider_id, 120),
    error = case when x.ok then null else left(x.error, 300) end,
    sent_at = case when x.ok then now() end,
    next_try_at = now() + make_interval(mins => o.attempts * o.attempts * 2),
    claimed_at = null
  from jsonb_to_recordset(p_results) as x(id bigint, ok boolean, permanent boolean, provider_id text, error text)
  where o.id = x.id and o.status = 'sending';
$$;

/** Called every minute: sends anything still waiting. */
create function private.start_due_emails()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from private.email_outbox
             where (status = 'queued' and next_try_at <= now())
                or (status = 'sending' and claimed_at < now() - interval '10 minutes')) then
    perform private.kick_emails();
  end if;
end;
$$;

create function private.forget_old_emails()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from private.email_outbox where created_at < now() - interval '90 days';
$$;

revoke execute on function private.kick_emails(), private.queue_email(text, text, jsonb, text, text),
  private.claim_emails(integer), private.email_results(jsonb), private.start_due_emails(),
  private.forget_old_emails() from public, anon, authenticated;

-- Only the messages function (service role) claims and records emails.
create function public.claim_emails(p_limit integer)
returns table (id bigint, kind text, address text, payload jsonb, token text)
language sql
set search_path = ''
as $$ select * from private.claim_emails(p_limit); $$;
create function public.email_results(p_results jsonb)
returns void
language sql
set search_path = ''
as $$ select private.email_results(p_results); $$;
revoke execute on function public.claim_emails(integer), public.email_results(jsonb) from public, anon, authenticated;
grant execute on function public.claim_emails(integer), public.email_results(jsonb) to service_role;
grant execute on function private.claim_emails(integer), private.email_results(jsonb) to service_role;

-- ---------------------------------------------------------------- triggers

create function private.email_on_gift()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_details private.gift_details;
  v_payment public.payments;
  v_kind text := case new.status when 'paid' then 'gift_receipt' when 'review' then 'gift_review'
                                 when 'refunded' then 'gift_refunded' end;
begin
  if v_kind is null or new.status is not distinct from old.status then return new; end if;
  select * into v_details from private.gift_details where gift_id = new.id;
  select * into v_payment from public.payments where gift_id = new.id order by created_at desc limit 1;
  perform private.queue_email(v_kind, v_details.email, jsonb_build_object(
    'reference', v_payment.reference, 'fund', new.fund, 'amount', new.amount,
    'anonymous', new.anonymous, 'paid_at', coalesce(new.paid_at, now()),
    'channel', v_payment.channel, 'test', coalesce(v_payment.test_mode, false)),
    v_kind || ':' || new.id);
  return new;
end;
$$;
create trigger email_on_gift after update of status on public.gifts
  for each row execute function private.email_on_gift();

create function private.email_on_order()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_details jsonb;
  v_test boolean;
  v_kind text;
begin
  if new.payment_status is distinct from old.payment_status then
    v_kind := case new.payment_status when 'paid' then 'order_confirmed' when 'review' then 'order_review'
                                      when 'refunded' then 'order_refunded' end;
  elsif new.status is distinct from old.status then
    v_kind := case
      when new.status = 'shipped' then 'order_shipped'
      when new.status = 'delivered' then 'order_delivered'
      when new.status = 'cancelled' and new.payment_status in ('paid', 'review') then 'order_cancelled' end;
  end if;
  if v_kind is null then return new; end if;

  select details into v_details from private.order_details where order_id = new.id;
  select test_mode into v_test from public.payments where order_id = new.id and status in ('paid', 'review', 'refunded')
    order by created_at desc limit 1;
  perform private.queue_email(v_kind, v_details ->> 'email', jsonb_build_object(
    'number', new.number, 'subtotal', new.subtotal, 'delivery', new.delivery, 'vat', new.vat,
    'vat_included', new.vat_included, 'total', new.total, 'method', new.delivery_method,
    'tracking', new.tracking, 'paid_at', new.paid_at, 'test', coalesce(v_test, false),
    'customer', jsonb_build_object('address', v_details ->> 'address', 'city', v_details ->> 'city',
      'county', v_details ->> 'county'),
    'items', (select coalesce(jsonb_agg(jsonb_build_object('name', i.name, 'variant', i.variant,
      'quantity', i.quantity, 'unit_price', i.unit_price) order by i.name), '[]'::jsonb)
      from public.order_items i where i.order_id = new.id)),
    v_kind || ':' || new.id);
  return new;
end;
$$;
create trigger email_on_order after update of payment_status, status on public.orders
  for each row execute function private.email_on_order();

create function private.email_on_subscribe()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email_opt_in and (tg_op = 'INSERT' or not old.email_opt_in) then
    perform private.queue_email('newsletter_welcome', new.email, '{}'::jsonb,
      'welcome:' || new.email || ':' || floor(extract(epoch from now()))::text, private.new_token());
  end if;
  return new;
end;
$$;
create trigger email_on_subscribe after insert or update of email_opt_in on private.subscribers
  for each row execute function private.email_on_subscribe();

create function private.email_on_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request public.requests;
begin
  select * into v_request from public.requests where id = new.request_id;
  -- Only what the person needs to recognise it: never their message.
  perform private.queue_email('request_received', new.details ->> 'email', jsonb_build_object(
    'kind', v_request.kind, 'reference', v_request.reference,
    'event_title', v_request.event_title, 'event_date', v_request.event_date,
    'party_size', v_request.party_size),
    'request_received:' || new.request_id);
  return new;
end;
$$;
create trigger email_on_request after insert on private.request_details
  for each row execute function private.email_on_request();

create function private.appointment_payload(p_appointment uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('reference', a.reference, 'type', t.name, 'starts_at', s.starts_at,
    'ends_at', s.ends_at, 'mode', s.mode)
  from public.appointments a
  join public.appointment_slots s on s.id = a.slot_id
  left join public.appointment_types t on t.id = s.type_id
  where a.id = p_appointment;
$$;
revoke execute on function private.appointment_payload(uuid) from public, anon, authenticated;

create function private.email_on_booking()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.queue_email('appointment_booked', new.details ->> 'email',
    private.appointment_payload(new.appointment_id), 'appointment_booked:' || new.appointment_id);
  return new;
end;
$$;
create trigger email_on_booking after insert on private.appointment_details
  for each row execute function private.email_on_booking();

create function private.email_on_appointment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'cancelled' and old.status is distinct from 'cancelled' then
    perform private.queue_email('appointment_cancelled',
      (select details ->> 'email' from private.appointment_details where appointment_id = new.id),
      private.appointment_payload(new.id)
        || jsonb_build_object('by_ministry', (select auth.uid()) is distinct from new.user_id),
      'appointment_cancelled:' || new.id);
  end if;
  return new;
end;
$$;
create trigger email_on_appointment after update of status on public.appointments
  for each row execute function private.email_on_appointment();

revoke execute on function private.email_on_gift(), private.email_on_order(), private.email_on_subscribe(),
  private.email_on_request(), private.email_on_booking(), private.email_on_appointment()
  from public, anon, authenticated;

-- ------------------------------------------------- unsubscribing from welcome emails

create or replace function private.unsubscribe(p_token text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_address text;
  v_campaign uuid;
begin
  select r.address, r.campaign_id into v_address, v_campaign
    from private.campaign_recipients r
    where r.token = p_token and r.address is not null;
  if v_address is null then
    select o.address into v_address from private.email_outbox o where o.token = p_token;
  end if;
  if v_address is null then return null; end if;

  insert into private.suppressions (channel, address, reason)
    values ('email', v_address, 'unsubscribed') on conflict do nothing;
  update private.subscribers set email_opt_in = false, updated_at = now() where email = v_address;
  update public.profiles p set email_opt_in = false
    from auth.users u where u.id = p.id and lower(u.email) = v_address;
  if v_campaign is not null then
    update private.campaign_recipients set unsubscribed_at = now()
      where token = p_token and unsubscribed_at is null;
    if found then
      update public.campaigns set unsubscribed = unsubscribed + 1 where id = v_campaign;
    end if;
  end if;
  return 'email';
end;
$$;

create or replace function private.unsubscribe_info(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with found as (
    select r.address, r.unsubscribed_at is not null as done
      from private.campaign_recipients r where r.token = p_token and r.address is not null
    union all
    select o.address, false from private.email_outbox o where o.token = p_token
    limit 1)
  select jsonb_build_object(
    'channel', 'email',
    'address', left(f.address, 1) || '•••@' || split_part(f.address, '@', 2),
    'done', f.done or exists (select 1 from private.suppressions x where x.channel = 'email' and x.address = f.address))
  from found f;
$$;

-- --------------------------------------------------------------- timers

select cron.schedule('send-emails', '* * * * *', 'select private.start_due_emails()');
select cron.schedule('forget-old-emails', '45 3 * * *', 'select private.forget_old_emails()');
