-- Puts held stock back for one order. The caller must hold the order's lock.
create function private.release_stock(p_order uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.product_variants v set stock = v.stock + i.quantity
    from public.order_items i where i.order_id = p_order and i.variant_id = v.id;
  insert into public.stock_movements (variant_id, change, reason)
    select variant_id, quantity, p_reason from public.order_items
    where order_id = p_order and variant_id is not null;
  update public.orders set stock_held = false where id = p_order;
end;
$$;

-- Frees stock from checkouts that were never paid. Runs every few minutes.
create function private.release_expired_orders()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_order record;
  v_count integer := 0;
begin
  for v_order in
    select id, number from public.orders
    where payment_status = 'pending' and stock_held and held_until < now()
    order by held_until limit 200
    for update skip locked
  loop
    perform private.release_stock(v_order.id, 'Checkout expired: ' || v_order.number);
    update public.orders set payment_status = 'expired' where id = v_order.id;
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

-- Prices the basket from the catalogue, holds the stock and opens a payment.
create function private.create_order(
  p_user uuid, p_items jsonb, p_method text, p_details jsonb, p_token_hash text
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_settings public.store_settings;
  v_line record;
  v_order uuid := gen_random_uuid();
  v_number text := 'GAM-' || to_char(now() at time zone 'Africa/Nairobi', 'YYYYMMDD') || '-'
    || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
  v_lines jsonb := '[]'::jsonb;
  v_subtotal integer := 0;
  v_delivery integer;
  v_vat integer;
  v_total integer;
  v_price integer;
begin
  select * into v_settings from public.store_settings;
  if not v_settings.shop_open then raise exception 'shop_closed'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 30 then
    raise exception 'cart_empty';
  end if;

  -- Locks variants in one fixed order, so two checkouts cannot block each other.
  for v_line in
    select v.id, v.stock, v.active, v.sku, v.size, v.colour, v.price_change,
      p.id as product_id, p.name, p.price, p.published, w.quantity
    from (
      select (x ->> 'variant_id')::uuid as id, sum((x ->> 'quantity')::integer)::integer as quantity
      from jsonb_array_elements(p_items) x group by 1
    ) w
    join public.product_variants v on v.id = w.id
    join public.products p on p.id = v.product_id
    order by v.id
    for update of v
  loop
    if not (v_line.active and v_line.published) then raise exception 'item_unavailable: %', v_line.name; end if;
    if v_line.quantity not between 1 and 20 then raise exception 'bad_quantity'; end if;
    if v_line.stock < v_line.quantity then raise exception 'not_enough_stock: %', v_line.name; end if;
    v_price := v_line.price + v_line.price_change;
    if v_price < 1 then raise exception 'item_unavailable: %', v_line.name; end if;
    v_subtotal := v_subtotal + v_price * v_line.quantity;
    v_lines := v_lines || jsonb_build_object(
      'variant_id', v_line.id, 'product_id', v_line.product_id, 'name', v_line.name,
      'variant', nullif(concat_ws(' / ', v_line.colour, v_line.size), ''),
      'sku', v_line.sku, 'unit_price', v_price, 'quantity', v_line.quantity);
  end loop;
  if jsonb_array_length(v_lines) <> (select count(distinct x ->> 'variant_id') from jsonb_array_elements(p_items) x) then
    raise exception 'item_unavailable: an item in your cart';
  end if;

  v_delivery := case
    when p_method = 'express' and v_settings.delivery_express is not null then v_settings.delivery_express
    when p_method = 'standard' then
      case when v_subtotal >= v_settings.free_delivery_over then 0 else v_settings.delivery_standard end
  end;
  if v_delivery is null then raise exception 'bad_delivery_method'; end if;
  if v_settings.vat_included then
    v_vat := round(v_subtotal * v_settings.vat_rate / (100 + v_settings.vat_rate));
    v_total := v_subtotal + v_delivery;
  else
    v_vat := round(v_subtotal * v_settings.vat_rate / 100);
    v_total := v_subtotal + v_vat + v_delivery;
  end if;

  insert into public.orders
    (id, number, user_id, subtotal, delivery, vat, vat_included, total, delivery_method)
  values
    (v_order, v_number, p_user, v_subtotal, v_delivery, v_vat, v_settings.vat_included, v_total, p_method);
  insert into public.order_items (order_id, product_id, variant_id, name, variant, sku, unit_price, quantity)
    select v_order, x.product_id, x.variant_id, x.name, x.variant, x.sku, x.unit_price, x.quantity
    from jsonb_to_recordset(v_lines) as x(product_id uuid, variant_id uuid, name text, variant text, sku text, unit_price integer, quantity integer);
  insert into private.order_details (order_id, details) values (v_order, p_details);
  insert into public.payments (reference, order_id, amount) values (v_number, v_order, v_total);
  insert into private.payment_tokens (reference, token_hash) values (v_number, p_token_hash);

  update public.product_variants v set stock = v.stock - i.quantity
    from public.order_items i where i.order_id = v_order and i.variant_id = v.id;
  insert into public.stock_movements (variant_id, change, reason)
    select variant_id, -quantity, 'Order ' || v_number from public.order_items where order_id = v_order;

  return jsonb_build_object('reference', v_number, 'total', v_total);
end;
$$;

create function private.create_gift(
  p_user uuid, p_fund text, p_amount integer, p_anonymous boolean, p_name text, p_email text, p_token_hash text
)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_gift uuid;
  v_reference text := private.make_reference('GFT');
begin
  if not (select giving_open from public.store_settings) then raise exception 'giving_closed'; end if;
  insert into public.gifts (user_id, fund, amount, anonymous)
    values (p_user, p_fund, p_amount, p_anonymous) returning id into v_gift;
  insert into private.gift_details (gift_id, name, email) values (v_gift, p_name, p_email);
  insert into public.payments (reference, gift_id, amount) values (v_reference, v_gift, p_amount);
  insert into private.payment_tokens (reference, token_hash) values (v_reference, p_token_hash);
  return v_reference;
end;
$$;

/*
 * Records what Paystack's servers say about a payment. Safe to call any number
 * of times: a paid payment is never processed twice. Money counts only when the
 * exact amount arrived in shillings; anything else is held for a person to check.
 */
create function private.settle_payment(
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

-- What a customer may see about their payment. Needs the matching token.
create function private.payment_view(p_reference text, p_token_hash text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'reference', y.reference, 'kind', case when y.order_id is null then 'gift' else 'order' end,
    'status', case when o.payment_status = 'expired' then 'expired' else y.status end,
    'amount', y.amount, 'fulfilment', o.status, 'tracking', o.tracking, 'fund', g.fund,
    'items', (select jsonb_agg(jsonb_build_object('name', i.name, 'variant', i.variant, 'quantity', i.quantity))
      from public.order_items i where i.order_id = y.order_id))
  from public.payments y
  join private.payment_tokens t on t.reference = y.reference and t.token_hash = p_token_hash
  left join public.orders o on o.id = y.order_id
  left join public.gifts g on g.id = y.gift_id
  where y.reference = p_reference;
$$;

-- Members --------------------------------------------------------------------

create function private.my_gifts()
returns table (reference text, fund text, amount integer, status text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select y.reference, g.fund, g.amount, g.status, g.created_at
  from public.gifts g join public.payments y on y.gift_id = g.id
  where g.user_id = (select auth.uid()) and g.status in ('paid', 'refunded', 'review')
  order by g.created_at desc limit 200;
$$;

create function private.review_state(p_product uuid)
returns text language sql stable security definer set search_path = '' as $$
  select case
    when exists (select 1 from public.reviews where product_id = p_product and user_id = (select auth.uid())) then 'done'
    when exists (select 1 from public.orders o join public.order_items i on i.order_id = o.id
      where o.user_id = (select auth.uid()) and o.payment_status = 'paid' and i.product_id = p_product) then 'allowed'
    else 'not_bought' end;
$$;

create function private.submit_review(p_product uuid, p_rating integer, p_body text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if private.review_state(p_product) <> 'allowed' then raise exception 'cannot_review'; end if;
  insert into public.reviews (product_id, user_id, display_name, rating, body)
  values (p_product, (select auth.uid()),
    coalesce(nullif(left(split_part((select full_name from public.profiles where id = (select auth.uid())), ' ', 1), 60), ''), 'Customer'),
    p_rating, nullif(trim(p_body), ''));
end;
$$;

-- Staff ----------------------------------------------------------------------

create function private.open_order(p_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_order public.orders;
begin
  select * into v_order from public.orders where id = p_id;
  if v_order.id is null or not private.has_role('store_manager') then
    perform private.log('open_record', 'order', p_id::text, false);
    return null;
  end if;
  perform private.log('open_record', 'order', v_order.number);
  return jsonb_build_object(
    'order', to_jsonb(v_order) - 'user_id',
    'details', (select details from private.order_details where order_id = p_id),
    'items', (select jsonb_agg(to_jsonb(i) - 'order_id') from public.order_items i where i.order_id = p_id),
    'notes', coalesce((select jsonb_agg(jsonb_build_object('note', n.note, 'created_at', n.created_at,
        'author', coalesce(p.full_name, 'Former staff')) order by n.created_at desc)
      from private.order_notes n left join public.profiles p on p.id = n.author_id where n.order_id = p_id), '[]'::jsonb));
end;
$$;

-- Staff move the parcel along. Nothing here can mark an order as paid.
create function private.update_order(p_id uuid, p_status text, p_tracking text, p_note text, p_resolved boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_order public.orders;
begin
  if not private.has_role('store_manager') then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into v_order from public.orders where id = p_id for update;
  if v_order.id is null then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_status is not null and p_status <> v_order.status then
    if p_status not in ('processing', 'shipped', 'delivered', 'cancelled') then raise exception 'invalid_status'; end if;
    if p_status in ('processing', 'shipped', 'delivered') and v_order.payment_status <> 'paid' then raise exception 'not_paid'; end if;
    if v_order.status = 'cancelled' then raise exception 'invalid_status'; end if;
    if p_status = 'cancelled' and v_order.stock_held and v_order.status in ('pending', 'processing') then
      perform private.release_stock(p_id, 'Order cancelled: ' || v_order.number);
    end if;
    update public.orders set status = p_status where id = p_id;
    perform private.log('status: ' || v_order.status || ' to ' || p_status, 'order', v_order.number);
    perform private.notify(v_order.user_id, 'GAM Shop', 'There is an update on ' || v_order.number, '/account/orders');
  end if;
  update public.orders set tracking = nullif(trim(p_tracking), ''),
    needs_attention = needs_attention and not p_resolved where id = p_id;
  if nullif(trim(p_note), '') is not null then
    insert into private.order_notes (order_id, author_id, note) values (p_id, (select auth.uid()), trim(p_note));
    perform private.log('note_added', 'order', v_order.number);
  end if;
end;
$$;

create function private.adjust_stock(p_variant uuid, p_change integer, p_reason text)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_stock integer;
begin
  if not private.has_role('store_manager') then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_change = 0 or nullif(trim(p_reason), '') is null then raise exception 'invalid_details'; end if;
  update public.product_variants set stock = stock + p_change
    where id = p_variant and stock + p_change >= 0 returning stock into v_stock;
  if v_stock is null then raise exception 'stock_below_zero'; end if;
  insert into public.stock_movements (variant_id, change, reason, actor_id)
    values (p_variant, p_change, left(trim(p_reason), 120), (select auth.uid()));
  perform private.log('stock ' || case when p_change > 0 then '+' else '' end || p_change, 'product_variants', p_variant::text);
  return v_stock;
end;
$$;

create function private.moderate_review(p_id uuid, p_status text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role('store_manager') then raise exception 'not_allowed' using errcode = '42501'; end if;
  update public.reviews set status = p_status where id = p_id;
  perform private.log('review ' || p_status, 'review', p_id::text);
end;
$$;

-- Payment records with names, for finance staff. Every export is logged.
create function private.finance_export(p_kind text, p_from date, p_to date)
returns table (paid_at timestamptz, reference text, description text, name text, email text,
  amount integer, vat integer, delivery integer, channel text, status text, test_mode boolean)
language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role('finance') then
    perform private.log('export', left(p_kind, 20), p_from || ' to ' || p_to, false);
    return;
  end if;
  perform private.log('export', left(p_kind, 20), p_from || ' to ' || p_to);
  return query
    select y.paid_at, y.reference,
      case when o.id is not null then 'Shop order' else g.fund end,
      case when g.anonymous then 'Anonymous' else coalesce(od.details ->> 'name', gd.name) end,
      case when g.anonymous then null else coalesce(od.details ->> 'email', gd.email) end,
      y.amount, o.vat, o.delivery, y.channel, y.status, y.test_mode
    from public.payments y
    left join public.orders o on o.id = y.order_id
    left join private.order_details od on od.order_id = o.id
    left join public.gifts g on g.id = y.gift_id
    left join private.gift_details gd on gd.gift_id = g.id
    where y.status in ('paid', 'refunded', 'review')
      and (p_kind = 'orders') = (y.order_id is not null)
      and (y.paid_at at time zone 'Africa/Nairobi')::date between p_from and p_to
    order by y.paid_at desc limit 20000;
end;
$$;

-- Wrappers ---------------------------------------------------------------------

create function public.create_order(p_user uuid, p_items jsonb, p_method text, p_details jsonb, p_token_hash text) returns jsonb
  language sql security invoker set search_path = '' as 'select private.create_order(p_user, p_items, p_method, p_details, p_token_hash)';
create function public.create_gift(p_user uuid, p_fund text, p_amount integer, p_anonymous boolean, p_name text, p_email text, p_token_hash text) returns text
  language sql security invoker set search_path = '' as 'select private.create_gift(p_user, p_fund, p_amount, p_anonymous, p_name, p_email, p_token_hash)';
create function public.settle_payment(p_reference text, p_status text, p_amount bigint, p_currency text, p_provider_id text, p_channel text, p_test boolean, p_paid_at timestamptz) returns text
  language sql security invoker set search_path = '' as 'select private.settle_payment(p_reference, p_status, p_amount, p_currency, p_provider_id, p_channel, p_test, p_paid_at)';
create function public.payment_view(p_reference text, p_token_hash text) returns jsonb
  language sql security invoker set search_path = '' as 'select private.payment_view(p_reference, p_token_hash)';
create function public.my_gifts() returns table (reference text, fund text, amount integer, status text, created_at timestamptz)
  language sql security invoker set search_path = '' as 'select * from private.my_gifts()';
create function public.review_state(p_product uuid) returns text
  language sql security invoker set search_path = '' as 'select private.review_state(p_product)';
create function public.submit_review(p_product uuid, p_rating integer, p_body text) returns void
  language sql security invoker set search_path = '' as 'select private.submit_review(p_product, p_rating, p_body)';
create function public.open_order(p_id uuid) returns jsonb
  language sql security invoker set search_path = '' as 'select private.open_order(p_id)';
create function public.update_order(p_id uuid, p_status text, p_tracking text, p_note text, p_resolved boolean) returns void
  language sql security invoker set search_path = '' as 'select private.update_order(p_id, p_status, p_tracking, p_note, p_resolved)';
create function public.adjust_stock(p_variant uuid, p_change integer, p_reason text) returns integer
  language sql security invoker set search_path = '' as 'select private.adjust_stock(p_variant, p_change, p_reason)';
create function public.moderate_review(p_id uuid, p_status text) returns void
  language sql security invoker set search_path = '' as 'select private.moderate_review(p_id, p_status)';
create function public.finance_export(p_kind text, p_from date, p_to date)
  returns table (paid_at timestamptz, reference text, description text, name text, email text,
    amount integer, vat integer, delivery integer, channel text, status text, test_mode boolean)
  language sql security invoker set search_path = '' as 'select * from private.finance_export(p_kind, p_from, p_to)';

revoke execute on all functions in schema private from public, anon;
revoke execute on all functions in schema public from public, anon;

-- Money functions: Edge Functions only.
grant execute on function
  private.create_order(uuid, jsonb, text, jsonb, text), public.create_order(uuid, jsonb, text, jsonb, text),
  private.create_gift(uuid, text, integer, boolean, text, text, text), public.create_gift(uuid, text, integer, boolean, text, text, text),
  private.settle_payment(text, text, bigint, text, text, text, boolean, timestamptz), public.settle_payment(text, text, bigint, text, text, text, boolean, timestamptz),
  private.payment_view(text, text), public.payment_view(text, text)
to service_role;

grant execute on function
  private.my_gifts(), public.my_gifts(),
  private.review_state(uuid), public.review_state(uuid),
  private.submit_review(uuid, integer, text), public.submit_review(uuid, integer, text),
  private.open_order(uuid), public.open_order(uuid),
  private.update_order(uuid, text, text, text, boolean), public.update_order(uuid, text, text, text, boolean),
  private.adjust_stock(uuid, integer, text), public.adjust_stock(uuid, integer, text),
  private.moderate_review(uuid, text), public.moderate_review(uuid, text),
  private.finance_export(text, date, date), public.finance_export(text, date, date)
to authenticated;
