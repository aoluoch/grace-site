-- pg_net cannot change schema in place. Its functions stay in the net schema.
drop extension if exists pg_net;
create extension pg_net schema extensions;
