-- A refused change is rolled back with its error, so it is not logged here.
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
  -- Nobody changes their own roles, so a super admin cannot remove themselves.
  if v_user = (select auth.uid()) then raise exception 'cannot_change_self'; end if;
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
