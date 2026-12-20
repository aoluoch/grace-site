-- Catalogue, orders, payments and giving. All amounts are whole Kenyan shillings.

create table public.store_settings (
  id boolean primary key default true check (id),
  -- Both stay closed until the ministry is ready to take real payments.
  shop_open boolean not null default false,
  giving_open boolean not null default false,
  delivery_standard integer not null default 300 check (delivery_standard between 0 and 100000),
  delivery_express integer default 500 check (delivery_express between 0 and 100000),
  free_delivery_over integer default 5000 check (free_delivery_over > 0),
  vat_rate numeric(4, 2) not null default 16 check (vat_rate between 0 and 50),
  vat_included boolean not null default true,
  delivery_policy text not null default '' check (char_length(delivery_policy) <= 4000),
  returns_policy text not null default '' check (char_length(returns_policy) <= 4000),
  updated_at timestamptz not null default now()
);
insert into public.store_settings (id) values (true);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  name text not null check (char_length(name) between 1 and 160),
  category text not null check (category in ('books', 'apparel', 'accessories')),
  author text check (char_length(author) <= 120),
  description text check (char_length(description) <= 5000),
  price integer not null check (price between 1 and 10000000),
  featured boolean not null default false,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_published_idx on public.products (category, created_at desc) where published;

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  path text not null check (char_length(path) <= 200),
  alt text not null check (char_length(alt) between 1 and 200),
  position integer not null default 0
);
create index product_images_product_idx on public.product_images (product_id, position);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  sku text not null unique check (char_length(sku) between 1 and 60),
  size text check (char_length(size) <= 40),
  colour text check (char_length(colour) <= 40),
  price_change integer not null default 0 check (price_change between -1000000 and 1000000),
  stock integer not null default 0 check (stock between 0 and 1000000),
  low_stock_at integer not null default 3 check (low_stock_at between 0 and 10000),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique nulls not distinct (product_id, size, colour)
);

create table public.stock_movements (
  id bigint generated always as identity primary key,
  variant_id uuid not null references public.product_variants (id) on delete cascade,
  change integer not null,
  reason text not null check (char_length(reason) <= 120),
  actor_id uuid,
  created_at timestamptz not null default now()
);
create index stock_movements_variant_idx on public.stock_movements (variant_id, created_at desc);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  user_id uuid references auth.users (id) on delete set null,
  payment_status text not null default 'pending'
    check (payment_status in ('pending', 'paid', 'failed', 'expired', 'review', 'refunded')),
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
  subtotal integer not null check (subtotal >= 0),
  delivery integer not null check (delivery >= 0),
  vat integer not null check (vat >= 0),
  vat_included boolean not null,
  total integer not null check (total > 0),
  delivery_method text not null check (delivery_method in ('standard', 'express')),
  tracking text check (char_length(tracking) <= 200),
  -- Paid, but the stock had already been released to someone else.
  needs_attention boolean not null default false,
  stock_held boolean not null default true,
  held_until timestamptz not null default now() + interval '30 minutes',
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_user_idx on public.orders (user_id, created_at desc);
create index orders_created_idx on public.orders (created_at desc);
create index orders_held_idx on public.orders (held_until) where payment_status = 'pending' and stock_held;

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  variant_id uuid references public.product_variants (id) on delete set null,
  name text not null,
  variant text,
  sku text not null,
  unit_price integer not null check (unit_price > 0),
  quantity integer not null check (quantity between 1 and 20)
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);
create index order_items_variant_idx on public.order_items (variant_id);

create table private.order_details (
  order_id uuid primary key references public.orders (id) on delete cascade,
  details jsonb not null
);
create table private.order_notes (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  author_id uuid references auth.users (id) on delete set null,
  note text not null check (char_length(note) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index order_notes_order_idx on private.order_notes (order_id);
create index order_notes_author_idx on private.order_notes (author_id);

create table public.gifts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  fund text not null check (fund in ('tithes_offerings', 'seed_partnership', 'missions_outreach')),
  amount integer not null check (amount between 10 and 10000000),
  anonymous boolean not null default false,
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'failed', 'review', 'refunded')),
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
create index gifts_user_idx on public.gifts (user_id, created_at desc);
create index gifts_created_idx on public.gifts (created_at desc);
create table private.gift_details (
  gift_id uuid primary key references public.gifts (id) on delete cascade,
  name text,
  email text not null
);

-- One row per Paystack transaction. Only the server ever writes here.
create table public.payments (
  reference text primary key,
  order_id uuid unique references public.orders (id) on delete restrict,
  gift_id uuid unique references public.gifts (id) on delete restrict,
  amount integer not null check (amount > 0),
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'failed', 'review', 'refunded')),
  provider_id text,
  channel text,
  test_mode boolean,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((order_id is null) <> (gift_id is null))
);
create index payments_created_idx on public.payments (created_at desc);
-- Lets a customer follow their own payment without an account.
create table private.payment_tokens (
  reference text primary key references public.payments (reference) on delete cascade,
  token_hash text not null
);

create table public.wishlist (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);
create index wishlist_product_idx on public.wishlist (product_id);

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 40),
  recipient text not null check (char_length(recipient) between 1 and 120),
  phone text not null check (char_length(phone) between 7 and 32),
  street text not null check (char_length(street) between 1 and 300),
  city text not null check (char_length(city) between 1 and 80),
  county text not null check (char_length(county) between 1 and 60),
  created_at timestamptz not null default now()
);
create index addresses_user_idx on public.addresses (user_id);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) <= 60),
  rating integer not null check (rating between 1 and 5),
  body text check (char_length(body) <= 2000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  unique (product_id, user_id)
);
create index reviews_user_idx on public.reviews (user_id);
create index reviews_status_idx on public.reviews (status, created_at desc);

create trigger store_settings_touch before update on public.store_settings for each row execute function private.touch_updated_at();
create trigger products_touch before update on public.products for each row execute function private.touch_updated_at();
create trigger orders_touch before update on public.orders for each row execute function private.touch_updated_at();
create trigger payments_touch before update on public.payments for each row execute function private.touch_updated_at();

create trigger store_settings_audit after update on public.store_settings for each row execute function private.audit_change();
create trigger products_audit after insert or update or delete on public.products for each row execute function private.audit_change();
create trigger variants_audit after insert or delete on public.product_variants for each row execute function private.audit_change();
create trigger variants_change_audit after update of price_change, active, sku, size, colour on public.product_variants for each row execute function private.audit_change();

alter table private.order_details enable row level security;
alter table private.order_notes enable row level security;
alter table private.gift_details enable row level security;
alter table private.payment_tokens enable row level security;
alter table public.store_settings enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.stock_movements enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.gifts enable row level security;
alter table public.payments enable row level security;
alter table public.wishlist enable row level security;
alter table public.addresses enable row level security;
alter table public.reviews enable row level security;

revoke all on public.store_settings, public.products, public.product_images, public.product_variants,
  public.stock_movements, public.orders, public.order_items, public.gifts, public.payments,
  public.wishlist, public.addresses, public.reviews
from anon, authenticated, service_role;
