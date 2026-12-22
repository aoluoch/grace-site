-- Two rare order cases: cancelling an order whose late payment found an item
-- sold out, and a payment that arrives after staff cancelled the order.

create or replace function private.release_stock(p_order uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_number text := (select number from public.orders where id = p_order);
  v_item record;
begin
  -- Gives back what this order really took. A late payment may have found an
  -- item sold out, and then nothing was taken for it.
  for v_item in
    select m.variant_id, -sum(m.change)::integer as quantity
    from public.stock_movements m
    where m.variant_id in (select variant_id from public.order_items where order_id = p_order)
      and right(m.reason, char_length(v_number)) = v_number
    group by m.variant_id having sum(m.change) < 0
    order by m.variant_id
  loop
    update public.product_variants set stock = stock + v_item.quantity where id = v_item.variant_id;
    insert into public.stock_movements (variant_id, change, reason)
      values (v_item.variant_id, v_item.quantity, p_reason);
  end loop;
  update public.orders set stock_held = false where id = p_order;
end;
$$;

create or replace function private.settle_payment(
  p_reference text, p_status text, p_amount bigint, p_currency text,
  p_provider_id text, p_channel text, p_test boolean, p_paid_at timestamptz
)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_payment public.payments;
  v_order public.orders;
  v_exact boolean;
  v_short boolean := false;
  v_item record;
begin
  select * into v_payment from public.payments where reference = p_reference for update;
  if v_payment.reference is null then return 'unknown'; end if;
  if v_payment.order_id is not null then
    select * into v_order from public.orders where id = v_payment.order_id for update;
  end if;

  if p_status = 'success' then
    if v_payment.status in ('paid', 'refunded', 'review') then return v_payment.status; end if;
    v_exact := p_currency = 'KES' and p_amount = v_payment.amount::bigint * 100;
    update public.payments set
      status = case when v_exact then 'paid' else 'review' end,
      provider_id = p_provider_id, channel = left(p_channel, 40), test_mode = p_test,
      paid_at = coalesce(p_paid_at, now())
      where reference = p_reference;

    if v_payment.gift_id is not null then
      update public.gifts set status = case when v_exact then 'paid' else 'review' end,
        paid_at = coalesce(p_paid_at, now()) where id = v_payment.gift_id;
    elsif not v_exact then
      update public.orders set payment_status = 'review', needs_attention = true where id = v_order.id;
    elsif v_order.status = 'cancelled' then
      -- Staff already cancelled it. Leave the stock alone and ask them to refund.
      update public.orders set payment_status = 'paid', paid_at = coalesce(p_paid_at, now()),
        needs_attention = true where id = v_order.id;
    else
      -- Payment can arrive after the hold ended, so take the stock again.
      if not v_order.stock_held then
        for v_item in
          select variant_id, quantity from public.order_items where order_id = v_order.id order by variant_id
        loop
          update public.product_variants set stock = stock - v_item.quantity
            where id = v_item.variant_id and stock >= v_item.quantity;
          if found then
            insert into public.stock_movements (variant_id, change, reason)
            values (v_item.variant_id, -v_item.quantity, 'Late payment: ' || v_order.number);
          else
            v_short := true;
          end if;
        end loop;
      end if;
      update public.orders set payment_status = 'paid', paid_at = coalesce(p_paid_at, now()),
        status = 'processing', stock_held = true, needs_attention = v_short where id = v_order.id;
      perform private.notify(v_order.user_id, 'GAM Shop', 'Payment received for ' || v_order.number, '/account/orders');
    end if;
    return case when v_exact then 'paid' else 'review' end;

  elsif p_status = 'reversed' then
    if v_payment.status not in ('paid', 'review') then return v_payment.status; end if;
    update public.payments set status = 'refunded' where reference = p_reference;
    update public.gifts set status = 'refunded' where id = v_payment.gift_id;
    update public.orders set payment_status = 'refunded', needs_attention = true where id = v_payment.order_id;
    return 'refunded';

  elsif p_status = 'failed' then
    if v_payment.status <> 'pending' then return v_payment.status; end if;
    update public.payments set status = 'failed' where reference = p_reference;
    update public.gifts set status = 'failed' where id = v_payment.gift_id;
    if v_order.id is not null then
      if v_order.stock_held then
        perform private.release_stock(v_order.id, 'Payment failed: ' || v_order.number);
      end if;
      update public.orders set payment_status = 'failed' where id = v_order.id;
    end if;
    return 'failed';
  end if;

  return v_payment.status;
end;
$$;

create or replace function private.email_on_order()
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
    v_kind := case new.payment_status
      when 'paid' then case when new.status = 'cancelled' then 'order_cancelled' else 'order_confirmed' end
      when 'review' then 'order_review'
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
