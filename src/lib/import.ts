import { parseCsv } from "./csv";
import type { Category } from "./shop";
import { slugify } from "./text";

export interface ImportedProduct {
  name: string;
  category: Category;
  subcategory: string | null;
  author: string | null;
  description: string | null;
  price: number;
  variants: { sku: string; size: string | null; colour: string | null; stock: number; price_change: number }[];
}

const amount = (value = "") => Math.round(Number(value.replace(/[^\d.]/g, "")));
const first = (row: Record<string, string>, ...names: string[]) =>
  names.map((name) => row[name]).find((value) => value) ?? "";

function categoryOf(value: string): Category | null {
  const text = value.toLowerCase();
  if (/book/.test(text)) return "books";
  if (/apparel|cloth|shirt|tee|hood|polo/.test(text)) return "apparel";
  // As in the original GAM Shop, caps and wristbands are accessories.
  if (/access|cap|hat|bag|band|mug|tote/.test(text)) return "accessories";
  return null;
}

/**
 * Turns a product export into products. Rows with the same name become options
 * of one product. Problems are reported by row, and nothing is guessed.
 */
export function readProducts(text: string): { products: ImportedProduct[]; problems: string[] } {
  const products = new Map<string, ImportedProduct>();
  const problems: string[] = [];
  const skus = new Set<string>();
  parseCsv(text).forEach((row, index) => {
    const line = `Row ${index + 2}`;
    const name = first(row, "name", "product", "product_name", "title");
    const price = amount(first(row, "price", "base_price"));
    const category = categoryOf(first(row, "category", "type"));
    if (!name) return problems.push(`${line}: no product name.`);
    if (!price) return problems.push(`${line} (${name}): no price.`);
    if (!category) return problems.push(`${line} (${name}): category must be books, apparel or accessories.`);
    const size = first(row, "size", "format") || null;
    const colour = first(row, "colour", "color") || null;
    const sku =
      first(row, "sku") ||
      slugify([name, colour, size].filter(Boolean).join(" ")).toUpperCase().slice(0, 60);
    if (skus.has(sku)) return problems.push(`${line} (${name}): the SKU ${sku} is used twice.`);
    skus.add(sku);
    const key = name.toLowerCase();
    const product = products.get(key) ?? {
      name,
      category,
      subcategory: first(row, "subcategory", "sub_category").slice(0, 60) || null,
      author: first(row, "author") || null,
      description: first(row, "description") || null,
      price,
      variants: [],
    };
    product.variants.push({
      sku,
      size,
      colour,
      stock: amount(first(row, "stock", "quantity")) || 0,
      price_change: price - product.price,
    });
    products.set(key, product);
  });
  return { products: [...products.values()], problems };
}
