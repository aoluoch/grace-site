-- Access tests for 20261220162433_access_control.sql.
-- Run the whole file in one go. It always ends with an error that lists the
-- results, which rolls everything back, so no test data is kept.
begin;

create temp table results (n int, test text, pass boolean) on commit drop;
grant all on results to anon, authenticated, service_role;

create function pg_temp.denied(q text) returns boolean language plpgsql as $$
begin
  execute q;
  return false;
exception when insufficient_privilege then
  return true;
end $$;
grant execute on function pg_temp.denied(text) to anon, authenticated, service_role;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000000a', 'a@example.test', '{"full_name":"A"}'),
  ('00000000-0000-4000-8000-00000000000b', 'b@example.test', '{"role":"super_admin"}'),
  ('00000000-0000-4000-8000-00000000000c', 'c@example.test', '{}');
insert into public.staff_roles (user_id, role)
  values ('00000000-0000-4000-8000-00000000000c', 'super_admin');
insert into public.audit_log (action, resource_type) values ('test', 'test');

insert into results select 1, 'sign-up creates profiles', count(*) = 3
  from public.profiles where id::text like '00000000-0000-4000-8000-%';

-- Visitor
set local role anon;
insert into results values
  (2, 'visitor cannot read profiles', pg_temp.denied('select * from public.profiles')),
  (3, 'visitor cannot read staff roles', pg_temp.denied('select * from public.staff_roles')),
  (4, 'visitor cannot read audit log', pg_temp.denied('select * from public.audit_log')),
  (5, 'visitor cannot call rate limiter', pg_temp.denied('select public.hit_rate_limit(''x'', 1, 60)'));

-- Member
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated","aal":"aal1"}';
insert into results select 6, 'member sees only own profile',
  count(*) = 1 and bool_and(id = '00000000-0000-4000-8000-00000000000a') from public.profiles;
with u as (update public.profiles set full_name = 'x' where id = '00000000-0000-4000-8000-00000000000b' returning 1)
  insert into results select 7, 'member cannot edit another profile', count(*) = 0 from u;
with u as (update public.profiles set full_name = 'New' returning 1)
  insert into results select 8, 'member can edit own profile', count(*) = 1 from u;
insert into results values
  (9, 'member cannot grant self a role', pg_temp.denied('insert into public.staff_roles (user_id, role) values (''00000000-0000-4000-8000-00000000000a'', ''super_admin'')')),
  (10, 'member cannot write audit log', pg_temp.denied('insert into public.audit_log (action, resource_type) values (''x'', ''x'')')),
  (11, 'member cannot change profile id', pg_temp.denied('update public.profiles set id = gen_random_uuid()'));

-- A member who typed a role into their own metadata
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated","aal":"aal2","user_metadata":{"role":"super_admin"}}';
insert into results select 12, 'self-edited metadata gives no role', not private.has_role('super_admin');

-- Staff, before and after two-step sign-in
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000c","role":"authenticated","aal":"aal1"}';
insert into results select 13, 'staff without two-step sees no audit log', count(*) = 0 from public.audit_log;
insert into results select 14, 'staff sees own role', count(*) = 1 from public.staff_roles;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000c","role":"authenticated","aal":"aal2"}';
insert into results select 15, 'staff with two-step sees audit log', count(*) >= 1 from public.audit_log;
insert into results values
  (16, 'super admin cannot delete audit log', pg_temp.denied('delete from public.audit_log'));

-- Server
set local role service_role;
insert into results values
  (17, 'server cannot rewrite audit log', pg_temp.denied('update public.audit_log set action = ''z'''));
insert into results select 18, 'rate limiter allows 2 then blocks',
  public.hit_rate_limit('t', 2, 3600) and public.hit_rate_limit('t', 2, 3600)
  and not public.hit_rate_limit('t', 2, 3600);

reset role;
do $$
declare r text;
begin
  select string_agg(n || ' ' || case when pass then 'PASS' else 'FAIL' end || ' ' || test, E'\n' order by n)
    into r from results;
  raise exception E'Results (rolled back):\n%', r;
end $$;
