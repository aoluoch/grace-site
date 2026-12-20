grant select on public.store_settings, public.products, public.product_images, public.product_variants to anon, authenticated;
grant select (id, product_id, display_name, rating, body, status, created_at) on public.reviews to anon, authenticated;
grant select on public.orders, public.order_items, public.payments, public.stock_movements, public.wishlist, public.addresses to authenticated;
grant select (id, fund, amount, anonymous, status, paid_at, created_at) on public.gifts to authenticated;
grant insert (product_id), delete on public.wishlist to authenticated;
grant insert (label, recipient, phone, street, city, county), update (label, recipient, phone, street, city, county), delete on public.addresses to authenticated;

grant update (shop_open, giving_open, delivery_standard, delivery_express, free_delivery_over, vat_rate, vat_included, delivery_policy, returns_policy)
  on public.store_settings to authenticated;
grant insert (slug, name, category, author, description, price, featured, published),
  update (slug, name, category, author, description, price, featured, published), delete on public.products to authenticated;
grant insert (product_id, path, alt, position), update (alt, position), delete on public.product_images to authenticated;
-- Stock can be set when a variant is added. After that it changes only through
-- adjust_stock and orders, so every movement is recorded.
grant insert (product_id, sku, size, colour, price_change, stock, low_stock_at, active),
  update (sku, size, colour, price_change, low_stock_at, active), delete on public.product_variants to authenticated;

create policy "Anyone reads store settings" on public.store_settings for select to anon, authenticated using (true);
create policy "Store managers change store settings" on public.store_settings for update to authenticated
  using ((select private.has_role('store_manager'))) with check ((select private.has_role('store_manager')));

create policy "Visitors read published products" on public.products for select to anon using (published);
create policy "Members read published products; store managers read all" on public.products for select to authenticated
  using (published or (select private.has_role('store_manager')));
create policy "Store managers add products" on public.products for insert to authenticated with check ((select private.has_role('store_manager')));
create policy "Store managers change products" on public.products for update to authenticated
  using ((select private.has_role('store_manager'))) with check ((select private.has_role('store_manager')));
create policy "Store managers delete products" on public.products for delete to authenticated using ((select private.has_role('store_manager')));

-- The product's own policy decides who can see its images and variants.
create policy "Images follow their product" on public.product_images for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id));
create policy "Store managers add images" on public.product_images for insert to authenticated with check ((select private.has_role('store_manager')));
create policy "Store managers change images" on public.product_images for update to authenticated
  using ((select private.has_role('store_manager'))) with check ((select private.has_role('store_manager')));
create policy "Store managers delete images" on public.product_images for delete to authenticated using ((select private.has_role('store_manager')));

create policy "Variants follow their product" on public.product_variants for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id));
create policy "Store managers add variants" on public.product_variants for insert to authenticated with check ((select private.has_role('store_manager')));
create policy "Store managers change variants" on public.product_variants for update to authenticated
  using ((select private.has_role('store_manager'))) with check ((select private.has_role('store_manager')));
create policy "Store managers delete variants" on public.product_variants for delete to authenticated using ((select private.has_role('store_manager')));

create policy "Store managers read stock history" on public.stock_movements for select to authenticated using ((select private.has_role('store_manager')));

create policy "Members read their own orders; shop and finance read all" on public.orders for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_role('store_manager')) or (select private.has_role('finance')));
create policy "Items follow their order" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));
create policy "Finance reads payments" on public.payments for select to authenticated using ((select private.has_role('finance')));
create policy "Finance reads gifts" on public.gifts for select to authenticated using ((select private.has_role('finance')));

create policy "Members read their wishlist" on public.wishlist for select to authenticated using (user_id = (select auth.uid()));
create policy "Members add to their wishlist" on public.wishlist for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Members remove from their wishlist" on public.wishlist for delete to authenticated using (user_id = (select auth.uid()));

create policy "Members read their addresses" on public.addresses for select to authenticated using (user_id = (select auth.uid()));
create policy "Members add addresses" on public.addresses for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Members change their addresses" on public.addresses for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Members delete their addresses" on public.addresses for delete to authenticated using (user_id = (select auth.uid()));

create policy "Visitors read approved reviews" on public.reviews for select to anon using (status = 'approved');
create policy "Members read approved reviews; store managers read all" on public.reviews for select to authenticated
  using (status = 'approved' or (select private.has_role('store_manager')));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('products', 'products', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']);
create policy "Store managers list product files" on storage.objects for select to authenticated
  using (bucket_id = 'products' and (select private.has_role('store_manager')));
create policy "Store managers upload product files" on storage.objects for insert to authenticated
  with check (bucket_id = 'products' and (select private.has_role('store_manager')));
create policy "Store managers delete product files" on storage.objects for delete to authenticated
  using (bucket_id = 'products' and (select private.has_role('store_manager')));

create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('release-expired-orders', '*/5 * * * *', 'select private.release_expired_orders()');
