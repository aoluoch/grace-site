-- Descriptions are now formatted (bold, lists, headings), which takes more characters than plain text.
alter table public.products drop constraint if exists products_description_check;
alter table public.products add constraint products_description_check check (char_length(description) <= 20000);
