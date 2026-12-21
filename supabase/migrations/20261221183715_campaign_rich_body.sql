-- Campaign messages are now written in the formatting editor and stored as a
-- small set of HTML tags, which takes more characters than plain text.
alter table public.campaigns drop constraint campaigns_body_check;
alter table public.campaigns add constraint campaigns_body_check check (char_length(body) <= 20000);
