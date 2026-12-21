-- Stock changes reach open shop pages straight away. Realtime checks each
-- change against the existing read policy, so visitors only receive options
-- of published products, which they can already read.
alter publication supabase_realtime add table public.product_variants;
