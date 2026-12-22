-- Totals and counts worked out by the database. The website used to download
-- the rows and add them up, which stops being right past 1,000 rows.
-- Each one runs with the caller's own access, so row-level security still
-- decides what is counted.

create function public.finance_summary(p_from timestamptz)
returns jsonb language sql stable set search_path to '' as $$
  select jsonb_build_object(
    'gifts', coalesce(sum(amount) filter (where status = 'paid' and test_mode = false and order_id is null), 0),
    'orders', coalesce(sum(amount) filter (where status = 'paid' and test_mode = false and order_id is not null), 0),
    'review', count(*) filter (where status = 'review'),
    'tests', count(*) filter (where test_mode))
  from public.payments
  where status in ('paid', 'review', 'refunded') and paid_at >= p_from;
$$;

create function public.shop_summary()
returns jsonb language sql stable set search_path to '' as $$
  select jsonb_build_object(
    'to_send', (select count(*) from public.orders where payment_status = 'paid' and status = 'processing'),
    'flagged', (select count(*) from public.orders where needs_attention),
    'low', (select count(*) from public.product_variants where active and stock <= low_stock_at),
    'reviews', (select count(*) from public.reviews where status = 'pending'));
$$;

create function public.request_summary(p_from timestamptz)
returns jsonb language sql stable set search_path to '' as $$
  select jsonb_build_object(
    'waiting', coalesce((select jsonb_object_agg(kind, total) from (
        select kind, count(*) as total from public.requests
        where status in ('received', 'follow_up') group by kind) w), '{}'::jsonb),
    'days', coalesce((select jsonb_object_agg(day, total) from (
        select (created_at at time zone 'Africa/Nairobi')::date as day, count(*) as total
        from public.requests where created_at >= p_from group by 1) d), '{}'::jsonb));
$$;

create function public.product_rating(p_product uuid)
returns jsonb language sql stable set search_path to '' as $$
  select jsonb_build_object('count', count(*), 'average', round(avg(rating), 1))
  from public.reviews where product_id = p_product and status = 'approved';
$$;

revoke execute on function public.finance_summary(timestamptz), public.shop_summary(),
  public.request_summary(timestamptz), public.product_rating(uuid) from public, anon;
grant execute on function public.finance_summary(timestamptz), public.shop_summary(),
  public.request_summary(timestamptz), public.product_rating(uuid) to authenticated;
grant execute on function public.product_rating(uuid) to anon;

-- The page now asks for one part at a time, so older gifts are no longer cut off.
create or replace function private.my_gifts()
returns table (reference text, fund text, amount integer, status text, created_at timestamptz)
language sql stable security definer set search_path to '' as $$
  select y.reference, g.fund, g.amount, g.status, g.created_at
  from public.gifts g join public.payments y on y.gift_id = g.id
  where g.user_id = (select auth.uid()) and g.status in ('paid', 'refunded', 'review')
  order by g.created_at desc, y.reference;
$$;
