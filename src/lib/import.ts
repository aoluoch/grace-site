import { parseCsv } from "./csv";
import type { Category } from "./shop";
import { slugify } from "./text";

export interface ImportedVariant {
  sku: string;
  size: string | null;
  colour: string | null;
  stock: number;
  price_change: number;
  active: boolean;
}

export interface ImportedProduct {
  name: string;
  category: Category;
  subcategory: string | null;
  author: string | null;
  description: string | null;
  price: number;
  featured: boolean;
  /** Photo file names from the export, main photo first. */
  photos: string[];
  variants: ImportedVariant[];
}

const amount = (value = "") => Math.round(Number(value.replace(/[^\d.-]/g, "")) || 0);
const first = (row: Record<string, string>, ...names: string[]) =>
  names.map((name) => row[name]).find((value) => value) ?? "";
const yes = (value: string) => /^(true|yes|1|y)$/i.test(value.trim());
const list = (value: string) => value.split(",").map((item) => item.trim()).filter(Boolean);
const code = (...parts: (string | null)[]) => slugify(parts.filter(Boolean).join(" ")).toUpperCase().slice(0, 60);

/** File names compared loosely, so "don't.jpg" matches "dont.jpg". */
export const photoKey = (name: string) => name.split(/[\\/]/).pop()!.toLowerCase().replace(/[^a-z0-9]/g, "");

function categoryOf(value: string): Category | null {
  const text = value.toLowerCase();
  if (/book/.test(text)) return "books";
  if (/apparel|cloth|shirt|tee|hood|polo/.test(text)) return "apparel";
  // As in the original GAM Shop, caps and wristbands are accessories.
  if (/access|cap|hat|bag|band|mug|tote/.test(text)) return "accessories";
  return null;
}

/** A JSON list or a comma-separated list of photo names, main photo first. */
function photosOf(row: Record<string, string>): string[] {
  const raw = first(row, "images", "photos", "image");
  let names: string[] = [];
  if (raw.startsWith("[")) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) names = parsed.filter((item): item is string => typeof item === "string");
    } catch {
      names = [];
    }
  } else {
    names = list(raw);
  }
  const main = first(row, "thumbnail", "main_image");
  const ordered = [main, ...names].map((name) => name.trim()).filter(Boolean);
  return ordered.filter((name, index) => ordered.findIndex((other) => photoKey(other) === photoKey(name)) === index).slice(0, 12);
}

interface ExportedVariant {
  size?: unknown;
  color?: unknown;
  colour?: unknown;
  stock?: unknown;
  sku?: unknown;
  sku_suffix?: unknown;
  price_adjustment?: unknown;
  price_change?: unknown;
  is_active?: unknown;
  active?: unknown;
}

const textOf = (value: unknown, max = 40) => (typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null);
const numberOf = (value: unknown) => Math.round(Number(value) || 0);

/** The old shop's variants column: one entry per size and colour. */
function exportedVariants(raw: string, baseSku: string): ImportedVariant[] | string {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return "the variants column could not be read.";
  }
  if (!Array.isArray(parsed) || parsed.length === 0) return "the variants column is empty.";
  if (parsed.length > 100) return "it has more than 100 options.";
  return (parsed as ExportedVariant[]).map((item) => {
    const size = textOf(item.size);
    const colour = textOf(item.colour ?? item.color);
    const suffix = textOf(item.sku_suffix);
    return {
      sku: textOf(item.sku, 60) ?? (suffix ? `${baseSku}-${suffix}`.toUpperCase().slice(0, 60) : code(baseSku, size, colour)),
      size,
      colour,
      stock: Math.max(0, numberOf(item.stock)),
      price_change: numberOf(item.price_change ?? item.price_adjustment),
      active: item.is_active !== false && item.active !== false,
    };
  });
}

/**
 * Turns a product export into products. Rows with the same name become options
 * of one product. An exported variants column, or sizes and colours listed with
 * commas, also become options. Problems are reported by row, and nothing is
 * guessed: notes say what still needs checking.
 */
export function readProducts(text: string): { products: ImportedProduct[]; problems: string[]; notes: string[] } {
  const products = new Map<string, ImportedProduct>();
  const problems: string[] = [];
  const notes: string[] = [];
  const skus = new Set<string>();
  parseCsv(text).forEach((row, index) => {
    const line = `Row ${index + 2}`;
    const name = first(row, "name", "product", "product_name", "title");
    const price = amount(first(row, "price", "base_price"));
    const category = categoryOf(first(row, "category", "type"));
    if (!name) return problems.push(`${line}: no product name.`);
    if (name.length > 160) return problems.push(`${line} (${name.slice(0, 40)}…): the name is longer than 160 characters.`);
    if (!price) return problems.push(`${line} (${name}): no price.`);
    if (!category) return problems.push(`${line} (${name}): category must be books, apparel or accessories.`);

    const baseSku = first(row, "sku");
    const stock = Math.max(0, amount(first(row, "stock", "quantity")));
    let variants: ImportedVariant[];
    const exported = first(row, "variants");
    if (exported) {
      const result = exportedVariants(exported, baseSku || code(name));
      if (typeof result === "string") return problems.push(`${line} (${name}): ${result}`);
      variants = result;
    } else {
      const sizes = list(first(row, "size", "format"));
      const colours = list(first(row, "colour", "color"));
      const combinations = (sizes.length ? sizes : [null]).flatMap((size) =>
        (colours.length ? colours : [null]).map((colour) => ({ size, colour })),
      );
      const single = combinations.length === 1;
      if (!single && stock > 0) {
        notes.push(`${name}: ${stock} in stock could not be split between ${combinations.length} options, so each starts at 0. Set the stock for each one.`);
      }
      variants = combinations.map(({ size, colour }) => ({
        sku: single && baseSku ? baseSku : code(baseSku || name, size, colour),
        size: size?.slice(0, 40) ?? null,
        colour: colour?.slice(0, 40) ?? null,
        stock: single ? stock : 0,
        price_change: 0,
        active: true,
      }));
    }

    const key = name.toLowerCase();
    const existing = products.get(key);
    const option = ({ size, colour }: ImportedVariant) => `${size ?? ""}|${colour ?? ""}`.toLowerCase();
    const all = [...(existing?.variants ?? []), ...variants];
    const twice = all.find((variant, at) => all.findIndex((other) => option(other) === option(variant)) !== at);
    if (twice) {
      return problems.push(`${line} (${name}): ${[twice.size, twice.colour].filter(Boolean).join(" ") || "the same option"} is listed twice.`);
    }
    const repeated = variants.find(({ sku }) => skus.has(sku)) ??
      variants.find(({ sku }, at) => variants.findIndex((other) => other.sku === sku) !== at);
    if (repeated) return problems.push(`${line} (${name}): the SKU ${repeated.sku} is used twice.`);
    variants.forEach(({ sku }) => skus.add(sku));

    if (existing) {
      // Another row of the same product: its price difference is kept on the option.
      existing.variants.push(...variants.map((variant) => ({ ...variant, price_change: variant.price_change + price - existing.price })));
      return;
    }
    if (/^(false|no|0)$/i.test(first(row, "is_active", "active"))) {
      notes.push(`${name} was hidden in the old shop. It arrives as a draft like the rest.`);
    }
    products.set(key, {
      name,
      category,
      subcategory: first(row, "subcategory", "sub_category").slice(0, 60) || null,
      author: first(row, "author").slice(0, 120) || null,
      description: first(row, "description") || null,
      price,
      featured: yes(first(row, "featured")),
      photos: photosOf(row),
      variants,
    });
  });
  return { products: [...products.values()], problems, notes };
}
