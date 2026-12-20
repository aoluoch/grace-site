-- Requests, appointments, testimonies, media, event registration and
-- notifications.
--
-- Sensitive text and contact details live in the private schema, which the Data
-- API does not expose. Functions that need elevated rights also live there; the
-- functions in public are thin wrappers that run as the caller.

-- Profiles ------------------------------------------------------------------

alter table public.profiles
  add column preferred_location text check (char_length(preferred_location) <= 80),
  add column email_opt_in boolean not null default false,
  add column sms_opt_in boolean not null default false;
grant update (preferred_location, email_opt_in, sms_opt_in) on public.profiles to authenticated;

-- Requests ------------------------------------------------------------------

create type public.request_kind as enum (
  'prayer', 'counselling', 'testimony', 'membership', 'visit', 'event'
);

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  kind public.request_kind not null,
  user_id uuid references auth.users (id) on delete set null,
  category text check (char_length(category) <= 80),
  status text not null default 'received' check (status in (
    'received', 'in_review', 'follow_up', 'completed', 'declined',
    'published', 'confirmed', 'attended', 'cancelled'
  )),
  assigned_to uuid references auth.users (id) on delete set null,
  event_id text check (char_length(event_id) <= 64),
  event_title text check (char_length(event_title) <= 200),
  event_date timestamptz,
  party_size integer not null default 1 check (party_size between 1 and 6),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((kind = 'event') = (event_id is not null))
);
create index requests_user_idx on public.requests (user_id, created_at desc);
create index requests_kind_idx on public.requests (kind, created_at desc);
create index requests_assigned_idx on public.requests (assigned_to);
create index requests_event_idx on public.requests (event_id) where event_id is not null;

create table private.request_details (
  request_id uuid primary key references public.requests (id) on delete cascade,
  details jsonb not null
);

create table private.request_notes (
  id bigint generated always as identity primary key,
  request_id uuid not null references public.requests (id) on delete cascade,
  author_id uuid references auth.users (id) on delete set null,
  note text not null check (char_length(note) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index request_notes_request_idx on private.request_notes (request_id);
create index request_notes_author_idx on private.request_notes (author_id);

create trigger requests_touch_updated_at
  before update on public.requests
  for each row execute function private.touch_updated_at();

-- Event registration settings and live counts
create table public.event_settings (
  event_id text primary key check (char_length(event_id) <= 64),
  registration_open boolean not null default true,
  capacity integer check (capacity between 1 and 100000),
  registered integer not null default 0 check (registered >= 0),
  updated_at timestamptz not null default now()
);
create trigger event_settings_touch_updated_at
  before update on public.event_settings
  for each row execute function private.touch_updated_at();

-- Testimonies (approved copies only) -----------------------------------------

create table public.testimonies (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.requests (id) on delete cascade,
  display_name text not null check (char_length(display_name) <= 120),
  category text,
  title text not null check (char_length(title) <= 160),
  body text not null check (char_length(body) <= 6000),
  published_at timestamptz not null default now()
);
create index testimonies_published_idx on public.testimonies (published_at desc);

-- Appointments ---------------------------------------------------------------

create table public.appointment_types (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) <= 80),
  active boolean not null default true
);
insert into public.appointment_types (name) values ('Spiritual guidance'), ('Counselling');

create table public.appointment_slots (
  id uuid primary key default gen_random_uuid(),
  type_id uuid not null references public.appointment_types (id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  mode text not null check (mode in ('online', 'in_person')),
  capacity integer not null default 1 check (capacity between 1 and 50),
  booked integer not null default 0 check (booked >= 0),
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (booked <= capacity),
  unique (type_id, starts_at, mode)
);
create index appointment_slots_open_idx on public.appointment_slots (starts_at) where status = 'open';

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  slot_id uuid not null references public.appointment_slots (id),
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'confirmed'
    check (status in ('confirmed', 'cancelled', 'completed', 'missed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index appointments_user_idx on public.appointments (user_id, created_at desc);
create index appointments_slot_idx on public.appointments (slot_id);
create unique index appointments_one_per_slot_idx
  on public.appointments (slot_id, user_id) where status = 'confirmed';
create trigger appointments_touch_updated_at
  before update on public.appointments
  for each row execute function private.touch_updated_at();

create table private.appointment_details (
  appointment_id uuid primary key references public.appointments (id) on delete cascade,
  details jsonb not null
);

-- Media ----------------------------------------------------------------------

create table public.media (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  kind text not null check (kind in ('video', 'audio', 'devotional', 'gallery')),
  title text not null check (char_length(title) between 1 and 160),
  speaker text check (char_length(speaker) <= 120),
  topic text check (char_length(topic) <= 80),
  scripture text check (char_length(scripture) <= 120),
  description text check (char_length(description) <= 1000),
  body text check (char_length(body) <= 20000),
  video_id text check (video_id ~ '^[A-Za-z0-9_-]{11}$'),
  audio_url text check (audio_url ~ '^https://' and char_length(audio_url) <= 500),
  image_path text check (char_length(image_path) <= 200),
  image_alt text check (char_length(image_alt) <= 200),
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not published or case kind
    when 'video' then video_id is not null
    when 'audio' then audio_url is not null
    when 'devotional' then body is not null
    else image_path is not null and image_alt is not null
  end)
);
create index media_published_idx on public.media (kind, published_at desc) where published;

create function private.stamp_media()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if new.published and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;
create trigger media_stamp before insert or update on public.media
  for each row execute function private.stamp_media();

create table public.saved_media (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  media_id uuid not null references public.media (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, media_id)
);
create index saved_media_media_idx on public.saved_media (media_id);

insert into public.media (slug, kind, title, speaker, topic, description, video_id, published, published_at)
values (
  'gam-kenya-prophetic-kesha', 'video', 'GAM Kenya | Prophetic Kesha',
  'Apostle David Owusu', 'The curse is broken',
  'Enjoy the presence of God tonight through exuberant praise, authentic worship sessions and unadulterated word of God.',
  'zqJ-93mQwKo', true, '2026-10-24T15:25:33Z'
);

-- Notifications and newsletter -------------------------------------------------

create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  area text not null,
  title text not null,
  link text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

create table private.subscribers (
  email text primary key check (email = lower(email) and char_length(email) <= 254),
  name text,
  phone text,
  email_opt_in boolean not null default false,
  sms_opt_in boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table private.request_details enable row level security;
alter table private.request_notes enable row level security;
alter table private.appointment_details enable row level security;
alter table private.subscribers enable row level security;

-- Row-level security and table grants ----------------------------------------------------

alter table public.requests enable row level security;
alter table public.event_settings enable row level security;
alter table public.testimonies enable row level security;
alter table public.appointment_types enable row level security;
alter table public.appointment_slots enable row level security;
alter table public.appointments enable row level security;
alter table public.media enable row level security;
alter table public.saved_media enable row level security;
alter table public.notifications enable row level security;

revoke all on public.requests, public.event_settings, public.testimonies,
  public.appointment_types, public.appointment_slots, public.appointments,
  public.media, public.saved_media, public.notifications
from anon, authenticated, service_role;
