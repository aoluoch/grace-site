-- Each table is handled in its own branch: profiles have no email column.
create or replace function private.lift_suppression()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_address text;
begin
  if not new.email_opt_in or coalesce(old.email_opt_in, false) then return new; end if;
  if tg_table_name = 'subscribers' then
    v_address := new.email;
  else
    select lower(email) into v_address from auth.users where id = new.id;
  end if;
  delete from private.suppressions
    where channel = 'email' and reason = 'unsubscribed' and address = v_address;
  return new;
end;
$$;
