-- An optional product type within a category, as in the old GAM Shop (for example T-shirts or Caps).
alter table public.products
  add column subcategory text check (subcategory is null or char_length(btrim(subcategory)) between 1 and 60);
grant insert (subcategory), update (subcategory) on public.products to authenticated;
create index products_category_idx on public.products (category, subcategory);
