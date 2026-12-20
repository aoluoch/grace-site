import type { PricingSettings } from "./price";
import { rows } from "./records";
import { supabase } from "./supabase";

export type Category = "books" | "apparel" | "accessories";
export const CATEGORIES: Record<Category, string> = {
  books: "Books",
  apparel: "Apparel",
  accessories: "Accessories",
};

export interface Variant {
  id: string;
  sku: string;
  size: string | null;
  colour: string | null;
  price_change: number;
  stock: number;
  low_stock_at: number;
  active: boolean;
}

export interface ProductImage {
  id: string;
  path: string;
  alt: string;
  position: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: Category;
  author: string | null;
  description: string | null;
  price: number;
  featured: boolean;
  published: boolean;
  created_at: string;
  images: ProductImage[];
  variants: Variant[];
}

export interface StoreSettings extends PricingSettings {
  shop_open: boolean;
  giving_open: boolean;
  delivery_policy: string;
  returns_policy: string;
}

export const PRODUCT_COLUMNS =
  "id, slug, name, category, author, description, price, featured, published, created_at, images:product_images(id, path, alt, position), variants:product_variants(id, sku, size, colour, price_change, stock, low_stock_at, active)";

const tidy = (product: Product): Product => ({
  ...product,
  images: [...product.images].sort((a, b) => a.position - b.position),
});

export async function publishedProducts(): Promise<Product[]> {
  const found = await rows<Product[]>(
    supabase
      .from("products")
      .select(PRODUCT_COLUMNS)
      .eq("published", true)
      .order("featured", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(500),
  );
  return found.map(tidy);
}

export async function productBy(column: "slug" | "id", value: string): Promise<Product | null> {
  const found = await rows<Product | null>(
    supabase.from("products").select(PRODUCT_COLUMNS).eq(column, value).maybeSingle(),
  );
  return found && tidy(found);
}

export const storeSettings = () =>
  rows<StoreSettings>(
    supabase
      .from("store_settings")
      .select(
        "shop_open, giving_open, delivery_standard, delivery_express, free_delivery_over, vat_rate, vat_included, delivery_policy, returns_policy",
      )
      .single(),
  );

export const imageSrc = (path: string) =>
  supabase.storage.from("products").getPublicUrl(path).data.publicUrl;

export const variantLabel = ({ size, colour }: Pick<Variant, "size" | "colour">) =>
  [colour, size].filter(Boolean).join(" / ");

export const inStock = (product: Product) =>
  product.variants.some(({ active, stock }) => active && stock > 0);

/** "KES 1,500", or "From KES 1,500" when options cost different amounts. */
export function priceRange(product: Product): { from: number; varies: boolean } {
  const prices = product.variants
    .filter(({ active }) => active)
    .map(({ price_change }) => product.price + price_change);
  const from = prices.length ? Math.min(...prices) : product.price;
  return { from, varies: prices.some((price) => price !== from) };
}
