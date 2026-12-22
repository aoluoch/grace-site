import { BookOpen, Gift, type LucideIcon, Shirt } from "lucide-react";
import type { PricingSettings } from "./price";
import { allRows, rows } from "./records";
import { supabase } from "./supabase";

export type Category = "books" | "apparel" | "accessories";
export const CATEGORIES: Record<Category, string> = {
  books: "Books",
  apparel: "Apparel",
  accessories: "Accessories",
};

/** The GAM Shop categories, described as in the original shop. */
export const CATEGORY_INFO: Record<Category, { label: string; description: string; types: string[] }> = {
  books: {
    label: "Books",
    description: "Spiritual books and teachings by Apostle David Owusu and Rev. Eunice.",
    types: ["Teaching", "Devotional", "Prayer"],
  },
  apparel: {
    label: "Apparel",
    description: "Quality t-shirts in various sizes and colours.",
    types: ["T-shirts", "Hoodies", "Polo shirts"],
  },
  accessories: {
    label: "Accessories",
    description: "Caps, rubber bands and other faith-inspired accessories.",
    types: ["Caps", "Wristbands", "Rubber bands", "Bags"],
  },
};

export const CATEGORY_KEYS = Object.keys(CATEGORIES) as Category[];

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
  /** An optional type within the category, such as T-shirts or Caps. */
  subcategory: string | null;
  author: string | null;
  description: string | null;
  price: number;
  featured: boolean;
  published: boolean;
  created_at: string;
  images: ProductImage[];
  variants: Variant[];
}

/** A product as lists show it: its first photo, and no long description. */
export type ProductSummary = Omit<Product, "description">;

export interface StoreSettings extends PricingSettings {
  shop_open: boolean;
  giving_open: boolean;
  delivery_policy: string;
  returns_policy: string;
}

export const SUMMARY_COLUMNS =
  "id, slug, name, category, subcategory, author, price, featured, published, created_at, images:product_images(id, path, alt, position), variants:product_variants(id, sku, size, colour, price_change, stock, low_stock_at, active)";
const PRODUCT_COLUMNS = `description, ${SUMMARY_COLUMNS}`;

export const tidy = <P extends ProductSummary>(product: P): P => ({
  ...product,
  images: [...product.images].sort((a, b) => a.position - b.position),
  // The database returns options in no fixed order, which would shuffle the colours.
  variants: [...product.variants].sort((a, b) => a.sku.localeCompare(b.sku)),
});

export async function publishedProducts(): Promise<ProductSummary[]> {
  const found = await allRows<ProductSummary>((from, to) =>
    supabase
      .from("products")
      .select(SUMMARY_COLUMNS)
      .eq("published", true)
      .order("featured", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id")
      .order("position", { referencedTable: "images" })
      .limit(1, { referencedTable: "images" })
      .range(from, to),
  );
  return found.map(tidy);
}

/** Drafts too, for staff. */
export const everyProduct = () =>
  allRows<ProductSummary>((from, to) =>
    supabase.from("products").select(SUMMARY_COLUMNS).order("created_at", { ascending: false }).order("id").range(from, to),
  );

/** Puts an option's new stock into a product. Other products are returned as they were. */
export function withStock<P extends { variants: Variant[] }>(product: P, row: Variant): P {
  if (!product.variants.some(({ id }) => id === row.id)) return product;
  return { ...product, variants: product.variants.map((item) => (item.id === row.id ? { ...item, ...row } : item)) };
}

/** The same for a list, which stays the same list when nothing in it changed. */
export function listWithStock<P extends { variants: Variant[] }>(products: P[], row: Variant): P[] {
  const next = products.map((product) => withStock(product, row));
  return next.some((product, index) => product !== products[index]) ? next : products;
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

export const inStock = (product: Pick<Product, "variants">) =>
  product.variants.some(({ active, stock }) => active && stock > 0);

/** "KES 1,500", or "From KES 1,500" when options cost different amounts. */
export function priceRange(product: Pick<Product, "price" | "variants">): { from: number; varies: boolean } {
  const prices = product.variants
    .filter(({ active }) => active)
    .map(({ price_change }) => product.price + price_change);
  const from = prices.length ? Math.min(...prices) : product.price;
  return { from, varies: prices.some((price) => price !== from) };
}

/** Sizes offered for apparel, smallest first. Staff can add their own too. */
export const APPAREL_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];
export const BOOK_FORMATS = ["Paperback", "Hardcover", "Large print"];
export const ACCESSORY_SIZES = ["One size", "S/M", "L/XL"];

/** Colours with a swatch. Other names still work and show a neutral swatch. */
export const COLOURS: Record<string, string> = {
  Black: "#111111",
  White: "#ffffff",
  Navy: "#14243c",
  Grey: "#8a8f98",
  Red: "#b91c1c",
  Maroon: "#701f36",
  Blue: "#1d4ed8",
  "Sky blue": "#7cb7e6",
  Green: "#15803d",
  Olive: "#6b7a3a",
  Yellow: "#eab308",
  Gold: "#c5a059",
  Orange: "#ea580c",
  Purple: "#7e22ce",
  Pink: "#ec4899",
  Brown: "#7c4a2d",
  Beige: "#e6dcc6",
};

export function swatch(colour: string): string {
  const known = Object.entries(COLOURS).find(([name]) => name.toLowerCase() === colour.trim().toLowerCase());
  if (known) return known[1];
  // A colour CSS understands, such as "teal", is shown as itself.
  const plain = colour.trim().toLowerCase().replace(/\s+/g, "");
  return typeof CSS !== "undefined" && CSS.supports("color", plain) ? plain : "linear-gradient(135deg,#e5e7eb,#9ca3af)";
}

/** Sizes in a sensible order: known sizes first, by size, then the rest. */
export function sortSizes(sizes: string[]): string[] {
  const order = [...APPAREL_SIZES, ...BOOK_FORMATS, ...ACCESSORY_SIZES];
  return [...sizes].sort((a, b) => {
    const [x, y] = [order.indexOf(a), order.indexOf(b)];
    if (x >= 0 && y >= 0) return x - y;
    if (x >= 0) return -1;
    if (y >= 0) return 1;
    return a.localeCompare(b, undefined, { numeric: true });
  });
}

/** What a product page opens on: the first colour listed, in its smallest size in stock. */
export function firstChoice<V extends Pick<Variant, "colour" | "size" | "stock">>(variants: V[]): V | undefined {
  const inStock = variants.filter(({ stock }) => stock > 0);
  const colour = (inStock[0] ?? variants[0])?.colour;
  const choices = (inStock.length > 0 ? inStock : variants).filter((item) => item.colour === colour);
  const [smallest] = sortSizes(choices.flatMap(({ size }) => (size === null ? [] : [size])));
  return choices.find(({ size }) => size === smallest) ?? choices[0];
}

/** The icon shown for each category, as in the original GAM Shop. */
export const CATEGORY_ICONS: Record<Category, LucideIcon> = { books: BookOpen, apparel: Shirt, accessories: Gift };
