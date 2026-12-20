-- Accounts, staff roles, audit log and rate limiting.

-- Helpers live in a schema the Data API does not expose.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

-- The event trigger keeps working; only direct calls through the API are closed.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

-- Functions created from now on are closed until granted.
-- The PUBLIC default can only be removed globally, not per schema.
alter default privileges revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from anon, authenticated;

create type public.app_role as enum (
  'super_admin', 'prayer_team', 'store_manager', 'finance', 'content_manager'
);

-- Profiles ------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  phone text check (char_length(phone) <= 32),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Staff roles ---------------------------------------------------------------

create table public.staff_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.app_role not null,
  granted_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);
create index staff_roles_granted_by_idx on public.staff_roles (granted_by);

-- Audit log (append-only) ---------------------------------------------------

create table public.audit_log (
  id bigint generated always as identity primary key,
  -- No foreign key: history must outlive the account it describes.
  actor_id uuid,
  action text not null check (char_length(action) <= 80),
  resource_type text not null check (char_length(resource_type) <= 60),
  resource_id text check (char_length(resource_id) <= 120),
  allowed boolean not null default true,
  created_at timestamptz not null default now()
);
create index audit_log_created_at_idx on public.audit_log (created_at desc);
create index audit_log_actor_idx on public.audit_log (actor_id, created_at desc);

-- Rate limits ---------------------------------------------------------------

create table private.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (key, window_start)
);
create index rate_limits_window_idx on private.rate_limits (window_start);
alter table private.rate_limits enable row level security;

-- Functions -----------------------------------------------------------------

-- True when the caller holds the role (or is super admin) AND has completed
-- two-step sign-in for this session. Roles come from the table, never from
-- anything the user can edit, so removing a role takes effect immediately.
create function private.has_role(required public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt() ->> 'aal') = 'aal2', false)
    and exists (
      select 1
      from public.staff_roles r
      where r.user_id = (select auth.uid())
        and r.role in (required, 'super_admin')
    );
$$;
revoke all on function private.has_role(public.app_role) from public;
grant execute on function private.has_role(public.app_role) to authenticated;

create function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function private.touch_updated_at();

create function private.create_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger create_profile_after_signup
  after insert on auth.users
  for each row execute function private.create_profile();

-- Counts one attempt and returns true while the caller is within the limit.
-- Only Edge Functions (service_role) may call it.
create function public.hit_rate_limit(
  p_key text, p_limit integer, p_window_seconds integer
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_window timestamptz := to_timestamp(
    floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds
  );
  v_hits integer;
begin
  insert into private.rate_limits as r (key, window_start)
  values (p_key, v_window)
  on conflict (key, window_start) do update set hits = r.hits + 1
  returning r.hits into v_hits;

  -- Occasional tidy-up keeps the table small.
  if random() < 0.01 then
    delete from private.rate_limits where window_start < now() - interval '2 days';
  end if;

  return v_hits <= p_limit;
end;
$$;
revoke all on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;
grant select, insert, update, delete on private.rate_limits to service_role;

-- Row-level security and grants --------------------------------------------

alter table public.profiles enable row level security;
alter table public.staff_roles enable row level security;
alter table public.audit_log enable row level security;

revoke all on public.profiles, public.staff_roles, public.audit_log from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;
grant select on public.staff_roles, public.audit_log to authenticated;

revoke all on public.audit_log from service_role;
grant select, insert on public.audit_log to service_role;
grant select, insert, update, delete on public.profiles, public.staff_roles to service_role;

create policy "Members read their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id or (select private.has_role('super_admin')));

create policy "Members update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Staff read their own roles"
  on public.staff_roles for select to authenticated
  using ((select auth.uid()) = user_id or (select private.has_role('super_admin')));

create policy "Super admins read the audit log"
  on public.audit_log for select to authenticated
  using ((select private.has_role('super_admin')));
