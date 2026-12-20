-- Access and consent tests for email and SMS campaigns.
-- Run the whole file in one go. It always ends with an error that lists the
-- results, which rolls everything back, so no test data is kept.
begin;
create temp table results (n serial, test text, pass boolean) on commit drop;
grant all on results to anon, authenticated, service_role; grant all on sequence results_n_seq to anon, authenticated, service_role;
create temp table ref (k text primary key, v text) on commit drop; grant all on ref to anon, authenticated, service_role;
create function pg_temp.fails(q text, expected text default null) returns boolean language plpgsql as $$
begin execute q; return false;
exception when others then return expected is null or sqlerrm like '%'||expected||'%' or sqlstate = expected; end $$;
grant execute on function pg_temp.fails(text,text) to anon, authenticated, service_role;
create function pg_temp.act_as(u text, lvl text default 'aal2') returns void language sql as $$
 select set_config('request.jwt.claims', json_build_object('sub','00000000-0000-4000-8000-00000000000'||u,'role','authenticated','aal',lvl)::text, true) $$;
grant execute on function pg_temp.act_as(text,text) to authenticated, service_role, anon;

-- Real people are left out of the counts (all of this is rolled back).
update public.profiles set email_opt_in = false, sms_opt_in = false;
update private.subscribers set email_opt_in = false, sms_opt_in = false;

-- a: communications staff, b: content manager, c: member opted in to both, d: member not opted in
insert into auth.users(id,email,email_confirmed_at) select ('00000000-0000-4000-8000-00000000000'||c)::uuid, c||'@example.test', now() from unnest(array['a','b','c','d']) c;
insert into public.staff_roles(user_id,role) values ('00000000-0000-4000-8000-00000000000a','communications'),('00000000-0000-4000-8000-00000000000b','content_manager');
update public.profiles set email_opt_in = true, sms_opt_in = true, phone = '0712 345 678' where id = '00000000-0000-4000-8000-00000000000c';
update public.profiles set phone = '0799 000 000' where id = '00000000-0000-4000-8000-00000000000d';
update public.profiles set phone = '0700 111 222' where id = '00000000-0000-4000-8000-00000000000a';
insert into private.subscribers(email,phone,email_opt_in,sms_opt_in) values
  ('c@example.test','+254712345678',true,true),     -- same person as member c: counted once
  ('news@example.test',null,true,false),
  ('textonly@example.test','0101 234 567',false,true),
  ('bad@example.test','12',false,true),             -- unusable phone: skipped
  ('no@example.test','0722 000 000',false,false);

insert into results(test,pass) values
  ('Kenyan numbers are put in international form', private.sms_number('0712 345 678')='+254712345678' and private.sms_number('254712345678')='+254712345678' and private.sms_number('+44 7700 900123')='+447700900123'),
  ('unusable numbers are skipped', private.sms_number('12') is null and private.sms_number('') is null and private.sms_number('0812345678') is null);

-- Visitors and other staff
set local role anon;
insert into results(test,pass) values
  ('visitors cannot read campaigns', pg_temp.fails('select * from public.campaigns')),
  ('visitors cannot count audiences', pg_temp.fails($$select public.campaign_estimate('email','everyone')$$)),
  ('visitors cannot unsubscribe others directly', pg_temp.fails($$select public.unsubscribe('x')$$));
reset role; set local role authenticated; select pg_temp.act_as('b');
insert into results(test,pass) values
  ('other staff cannot add campaigns', pg_temp.fails($$insert into public.campaigns(name,channel,body) values ('x','email','y')$$)),
  ('other staff cannot count audiences', pg_temp.fails($$select public.campaign_estimate('email','everyone')$$,'not_allowed'));
insert into results(test,pass) select 'other staff see no campaigns', count(*)=0 from public.campaigns;
select pg_temp.act_as('a','aal1');
insert into results(test,pass) values
  ('communications staff need two-step sign-in', pg_temp.fails($$select public.campaign_estimate('email','everyone')$$,'not_allowed'));

-- Communications staff
select pg_temp.act_as('a');
insert into results(test,pass) values
  ('email reaches each opted-in address once', public.campaign_estimate('email','everyone')=2),
  ('subscribers only', public.campaign_estimate('email','subscribers')=2),
  ('members only', public.campaign_estimate('email','members')=1),
  ('SMS reaches each usable opted-in number once', public.campaign_estimate('sms','everyone')=2);
with x as (insert into public.campaigns(name,channel,subject,body) values ('Update','email','Hello','Body text') returning id)
  insert into ref select 'e', id::text from x;
with x as (insert into public.campaigns(name,channel,body) values ('Text','sms','Service tonight') returning id)
  insert into ref select 's', id::text from x;
insert into results(test,pass) values
  ('a new campaign cannot start as scheduled', pg_temp.fails($$insert into public.campaigns(name,channel,body,status) values ('x','email','y','scheduled')$$)),
  ('staff cannot set counts themselves', pg_temp.fails($$update public.campaigns set sent = 99 where id = (select v::uuid from ref where k='e')$$)),
  ('scheduling needs the count that was shown', pg_temp.fails($$select public.schedule_campaign((select v::uuid from ref where k='e'), now(), 5)$$,'audience_changed')),
  ('a time in the past is refused', pg_temp.fails($$select public.schedule_campaign((select v::uuid from ref where k='e'), now() - interval '1 day', 2)$$,'invalid_time')),
  ('a time too far ahead is refused', pg_temp.fails($$select public.schedule_campaign((select v::uuid from ref where k='e'), now() + interval '1 year', 2)$$,'invalid_time'));
update public.campaigns set subject = '' where id = (select v::uuid from ref where k='e');
insert into results(test,pass) values ('an email needs a subject', pg_temp.fails($$select public.schedule_campaign((select v::uuid from ref where k='e'), now(), 2)$$,'invalid_details'));
update public.campaigns set subject = 'Hello' where id = (select v::uuid from ref where k='e');
select public.schedule_campaign((select v::uuid from ref where k='e'), now(), 2);
insert into results(test,pass) select 'scheduling records the count and who did it', status='scheduled' and recipients=2 and scheduled_by='00000000-0000-4000-8000-00000000000a' from public.campaigns where id=(select v::uuid from ref where k='e');
with u as (update public.campaigns set body='changed' where id=(select v::uuid from ref where k='e') returning 1)
  insert into results(test,pass) select 'a scheduled campaign cannot be edited', count(*)=0 from u;
with u as (delete from public.campaigns where id=(select v::uuid from ref where k='e') returning 1)
  insert into results(test,pass) select 'a scheduled campaign cannot be deleted', count(*)=0 from u;
select public.cancel_campaign((select v::uuid from ref where k='e'));
insert into results(test,pass) select 'unscheduling returns it to draft', status='draft' and recipients is null from public.campaigns where id=(select v::uuid from ref where k='e');
select public.schedule_campaign((select v::uuid from ref where k='e'), now(), 2);
insert into results(test,pass) select 'a test send goes only to the sender', (public.campaign_test((select v::uuid from ref where k='s'))->>'address')='+254700111222';
insert into results(test,pass) values ('staff cannot run the sender', pg_temp.fails($$select public.claim_campaign(array['email'])$$));

-- The messages function
reset role; set local role service_role;
insert into results(test,pass) values ('the sender cannot read campaigns directly', pg_temp.fails('select * from public.campaigns'));
insert into ref select 'claim', public.claim_campaign(array['email','sms'])->>'id';
create temp table batch on commit drop as select * from public.next_recipients((select v::uuid from ref where k='e'), 100);
reset role;
insert into results(test,pass) select 'the claimed campaign is the due one', (select v from ref where k='claim')=(select v from ref where k='e');
insert into results(test,pass) select 'each recipient is handed out once', count(*)=2 and count(distinct token)=2 from batch;
insert into results(test,pass) select 'nobody is handed out twice', count(*)=0 from public.next_recipients((select v::uuid from ref where k='e'), 100);
set local role service_role;
select public.record_results((select v::uuid from ref where k='e'),
  (select jsonb_agg(jsonb_build_object('id', id, 'ok', address <> 'news@example.test', 'provider_id', 'p', 'error', null)) from batch), null);
reset role;
insert into results(test,pass) select 'results close the campaign with counts', status='sent' and sent=1 and failed=1 and sent_at is not null from public.campaigns where id=(select v::uuid from ref where k='e');

-- Unsubscribing
insert into ref select 'tok', token from batch where address='c@example.test';
set local role anon;
insert into results(test,pass) values ('visitors cannot read the recipient list', pg_temp.fails('select * from private.campaign_recipients'));
reset role; set local role service_role;
insert into results(test,pass) select 'the link shows the address mostly hidden', (public.unsubscribe_info((select v from ref where k='tok'))->>'address')='c•••@example.test';
insert into results(test,pass) select 'an unknown link does nothing', public.unsubscribe('nope') is null;
insert into results(test,pass) select 'unsubscribing works', public.unsubscribe((select v from ref where k='tok'))='email';
insert into results(test,pass) select 'repeating it is harmless', public.unsubscribe((select v from ref where k='tok'))='email';
reset role;
insert into results(test,pass) select 'it turns off the member and subscriber email consent',
  not (select email_opt_in from public.profiles where id='00000000-0000-4000-8000-00000000000c')
  and not (select email_opt_in from private.subscribers where email='c@example.test');
insert into results(test,pass) select 'it leaves SMS consent alone', (select sms_opt_in from public.profiles where id='00000000-0000-4000-8000-00000000000c');
insert into results(test,pass) select 'the campaign counts it once', unsubscribed=1 from public.campaigns where id=(select v::uuid from ref where k='e');
update private.subscribers set email_opt_in = true where email='c@example.test';
set local role authenticated; select pg_temp.act_as('a');
insert into results(test,pass) values ('opting in again on purpose counts again', public.campaign_estimate('email','subscribers')=2);
reset role;
insert into private.suppressions values ('email','news@example.test','bounced');
update private.subscribers set email_opt_in = true where email='news@example.test';
set local role authenticated; select pg_temp.act_as('a');
insert into results(test,pass) values ('a bounced address stays excluded', public.campaign_estimate('email','subscribers')=1);
reset role;

insert into results(test,pass) select 'scheduling and tests are logged', count(*)>=3 from public.audit_log where resource_type='campaign';
insert into results(test,pass) select 'the sending timer is scheduled', count(*)=1 from cron.job where jobname='send-campaigns' and active;
insert into results(test,pass) select 'the timer secret checks out', private.check_cron_secret((select decrypted_secret from vault.decrypted_secrets where name='messages_cron_secret')) and not private.check_cron_secret('guess') and not private.check_cron_secret(null);
do $$ declare r text; begin select count(*) filter (where pass)||' of '||count(*)||' passed'||coalesce(E'\nFAILED:\n'||string_agg(test,E'\n') filter (where not coalesce(pass,false)),'') into r from results; raise exception 'ROLLED BACK. %', r; end $$;
