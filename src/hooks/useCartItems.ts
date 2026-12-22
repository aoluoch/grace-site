import { useState } from "react";
import { useCart } from "../lib/cart";
import { rows } from "../lib/records";
import { type Product, storeSettings, type Variant } from "../lib/shop";
import { supabase } from "../lib/supabase";
import { useLiveStock } from "./useLiveStock";
import { useLoad } from "./useLoad";

export interface CartItem {
  variant: Variant;
  product: Pick<Product, "id" | "slug" | "name" | "category" | "price" | "images">;
  price: number;
  quantity: number;
  /** Why this line cannot be bought as it stands. */
  problem: string | null;
}

type Row = Variant & { product: CartItem["product"] | null };

/** The cart with today's names, prices and stock. */
export function useCartItems() {
  const lines = useCart();
  const [ids, setIds] = useState(() => lines.map(({ variant_id }) => variant_id));
  // Only a new item needs loading. Removing one keeps the page steady.
  const added = lines.filter(({ variant_id }) => !ids.includes(variant_id));
  if (added.length > 0) setIds([...ids, ...added.map(({ variant_id }) => variant_id)]);
  const loaded = useLoad(`cart:${ids.join(",")}`, async () => {
    const [variants, settings] = await Promise.all([
      ids.length
        ? rows<Row[]>(
            supabase
              .from("product_variants")
              .select("id, sku, size, colour, price_change, stock, low_stock_at, active, product:products(id, slug, name, category, price, images:product_images(id, path, alt, position))")
              .in("id", ids),
          )
        : [],
      storeSettings(),
    ]);
    return { variants, settings };
  }, { keep: true });
  // Warns about items that sell out while the cart is open.
  const products = loaded.data?.variants.flatMap(({ product }) => (product ? [product.id] : [])) ?? [];
  useLiveStock(
    (row) =>
      loaded.update((data) => ({
        ...data,
        variants: data.variants.map((item) => (item.id === row.id ? { ...item, ...row } : item)),
      })),
    loaded.reload,
    products.length ? products : null,
  );

  const items = lines.flatMap(({ variant_id, quantity }): CartItem[] => {
    const row = loaded.data?.variants.find(({ id }) => id === variant_id);
    if (!row?.product) return [];
    return [
      {
        variant: row,
        product: row.product,
        price: row.product.price + row.price_change,
        quantity,
        problem:
          !row.active || row.stock === 0
            ? "Out of stock. Please remove it."
            : row.stock < quantity
              ? `Only ${row.stock} left. Please choose fewer.`
              : null,
      },
    ];
  });
  return {
    status: loaded.status,
    settings: loaded.data?.settings ?? null,
    items,
    /** Items removed from the shop since they were added. */
    missing: loaded.data
      ? lines.filter(({ variant_id }) => !items.some(({ variant }) => variant.id === variant_id))
      : [],
    subtotal: items.reduce((sum, { price, quantity }) => sum + price * quantity, 0),
    isEmpty: lines.length === 0,
  };
}
