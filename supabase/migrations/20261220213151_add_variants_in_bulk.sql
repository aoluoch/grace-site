-- Creates every size and colour combination of a product in one step.
-- Combinations that already exist are left alone. Opening stock is written to
-- the stock history like any other change.
create function private.add_variants(p_product uuid, p_sizes text[], p_colours text[], p_stock integer, p_price_change integer)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_product public.products;
  v_size text;
  v_colour text;
  v_sku text;
  v_id uuid;
  v_added integer := 0;
  v_base text;
begin
  if not private.has_role('store_manager') then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into v_product from public.products where id = p_product;
  if v_product.id is null then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_stock is null or p_stock < 0 or p_stock > 100000 then raise exception 'invalid_details'; end if;
  if coalesce(array_length(p_sizes, 1), 0) > 20 or coalesce(array_length(p_colours, 1), 0) > 20 then
    raise exception 'invalid_details';
  end if;
  if v_product.price + coalesce(p_price_change, 0) < 1 then raise exception 'invalid_details'; end if;

  -- A short code from the product name, e.g. CLASSIC-GRACE-ARENA-TEE.
  v_base := upper(left(regexp_replace(v_product.slug, '-[a-z0-9]{4}$', ''), 24));

  foreach v_size in array coalesce(nullif(p_sizes, '{}'), array[null::text]) loop
    foreach v_colour in array coalesce(nullif(p_colours, '{}'), array[null::text]) loop
      v_size := nullif(left(btrim(v_size), 40), '');
      v_colour := nullif(left(btrim(v_colour), 40), '');
      continue when exists (
        select 1 from public.product_variants
        where product_id = p_product and size is not distinct from v_size and colour is not distinct from v_colour);
      v_sku := left(concat_ws('-', v_base,
        upper(left(regexp_replace(coalesce(v_colour, ''), '[^A-Za-z]', '', 'g'), 3)),
        upper(regexp_replace(coalesce(v_size, ''), '[^A-Za-z0-9]', '', 'g'))), 54);
      v_sku := regexp_replace(v_sku, '-+$', '');
      if exists (select 1 from public.product_variants where sku = v_sku) then
        v_sku := v_sku || '-' || upper(substr(md5(random()::text), 1, 4));
      end if;
      insert into public.product_variants (product_id, sku, size, colour, stock, price_change)
        values (p_product, v_sku, v_size, v_colour, p_stock, coalesce(p_price_change, 0))
        returning id into v_id;
      if p_stock > 0 then
        insert into public.stock_movements (variant_id, change, reason, actor_id)
          values (v_id, p_stock, 'Opening stock', (select auth.uid()));
      end if;
      v_added := v_added + 1;
    end loop;
  end loop;
  perform private.log('options_added: ' || v_added, 'product', p_product::text);
  return v_added;
end;
$$;

create function public.add_variants(p_product uuid, p_sizes text[], p_colours text[], p_stock integer, p_price_change integer)
returns integer language sql security invoker set search_path = ''
  as 'select private.add_variants(p_product, p_sizes, p_colours, p_stock, p_price_change)';

revoke all on function private.add_variants(uuid, text[], text[], integer, integer),
  public.add_variants(uuid, text[], text[], integer, integer) from public, anon;
grant execute on function private.add_variants(uuid, text[], text[], integer, integer),
  public.add_variants(uuid, text[], text[], integer, integer) to authenticated;
