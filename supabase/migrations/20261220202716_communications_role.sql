-- A separate role, because sending to everyone who opted in is a powerful action.
alter type public.app_role add value if not exists 'communications';
create extension if not exists pg_net;
