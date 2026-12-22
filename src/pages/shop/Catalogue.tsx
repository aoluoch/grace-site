import { Info } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { ContentError } from "../../components/ContentError";
import { ProductGrid } from "../../components/ProductCard";
import { Button } from "../../components/ui/Button";
import { Options, SelectField, TextField } from "../../components/ui/Field";
import { Notice } from "../../components/ui/Notice";
import { PageHeader } from "../../components/ui/PageHeader";
import { Section } from "../../components/ui/Section";
import { useLiveStock } from "../../hooks/useLiveStock";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { Tabs } from "../../components/ui/Tabs";
import { CATEGORIES, CATEGORY_INFO, CATEGORY_KEYS, inStock, priceRange, listWithStock, publishedProducts, sortSizes } from "../../lib/shop";

const PRICES = { "0-1000": "Up to KES 1,000", "1000-2500": "KES 1,000–2,500", "2500-99999999": "Over KES 2,500" };
const SORTS = { featured: "Featured", newest: "Newest", low: "Price: low to high", high: "Price: high to low" };

export default function Catalogue() {
  usePageMeta("Shop catalogue", "Browse books, apparel and accessories from Grace Arena.");
  const products = useLoad("products", publishedProducts, { keep: true });
  useLiveStock((row) => products.update((list) => listWithStock(list, row)), products.reload);
  const [params, setParams] = useSearchParams();
  const get = (name: string) => params.get(name) ?? "";
  const set = (name: string, value: string) =>
    setParams(
      (current) => {
        if (value) current.set(name, value);
        else current.delete(name);
        return current;
      },
      { replace: true },
    );

  const all = products.data ?? [];
  const chosen = CATEGORY_KEYS.find((key) => key === get("category")) ?? null;
  const tabLink = (key: string) => {
    const next = new URLSearchParams(params);
    if (key) next.set("category", key);
    else next.delete("category");
    next.delete("option");
    const query = next.toString();
    return `/shop/catalogue${query ? `?${query}` : ""}`;
  };
  const live = all.flatMap(({ variants }) => variants.filter(({ active }) => active));
  const colourOptions = [...new Set(live.map(({ colour }) => colour).filter((value): value is string => !!value))].sort();
  const sizeOptions = sortSizes([...new Set(live.map(({ size }) => size).filter((value): value is string => !!value))]);
  const options = [...sizeOptions, ...colourOptions];
  const [low, high] = (get("price") || "0-99999999").split("-").map(Number);
  const search = get("q").trim().toLowerCase();
  const found = all.filter((product) => {
    const { from } = priceRange(product);
    return (
      `${product.name} ${product.author ?? ""} ${product.subcategory ?? ""}`.toLowerCase().includes(search) &&
      (!get("category") || product.category === get("category")) &&
      from >= low &&
      from <= high &&
      (get("stock") !== "in" || inStock(product)) &&
      (!get("option") || product.variants.some(({ size, colour, active }) => active && (size === get("option") || colour === get("option"))))
    );
  });
  const sort = get("sort");
  if (sort === "newest") found.sort((a, b) => b.created_at.localeCompare(a.created_at));
  if (sort === "low") found.sort((a, b) => priceRange(a).from - priceRange(b).from);
  if (sort === "high") found.sort((a, b) => priceRange(b).from - priceRange(a).from);

  return (
    <>
      <PageHeader
        eyebrow={`GAM Shop / ${chosen ? CATEGORY_INFO[chosen].label : "Catalogue"}`}
        title={chosen ? `${CATEGORY_INFO[chosen].label}.` : "Browse the shop."}
        intro={chosen ? CATEGORY_INFO[chosen].description : "Books, apparel and accessories."}
      />
      <Section>
        <Tabs
          label="Shop categories"
          tabs={[
            { label: "All products", to: tabLink(""), count: all.length || undefined, current: !chosen },
            ...CATEGORY_KEYS.map((key) => ({
              label: CATEGORIES[key],
              to: tabLink(key),
              count: all.length ? all.filter((product) => product.category === key).length : undefined,
              current: chosen === key,
            })),
          ]}
        />
        <div className="grid items-start gap-6 lg:grid-cols-[220px_1fr]">
          <div className="grid gap-4 rounded-lg border border-line bg-ivory p-4 sm:grid-cols-2 lg:grid-cols-1">
            <h2 className="label-caps text-muted sm:col-span-2 lg:col-span-1">Filters</h2>
            <SelectField label="Price range" value={get("price")} onChange={(e) => set("price", e.target.value)}>
              <option value="">Any price</option>
              <Options values={PRICES} />
            </SelectField>
            <SelectField label="Availability" value={get("stock")} onChange={(e) => set("stock", e.target.value)}>
              <option value="">All</option>
              <option value="in">In stock</option>
            </SelectField>
            {options.length > 0 && (
              <SelectField label="Size / colour" value={get("option")} onChange={(e) => set("option", e.target.value)}>
                <option value="">Any</option>
                {sizeOptions.length > 0 && <optgroup label="Sizes and formats"><Options values={sizeOptions} /></optgroup>}
                {colourOptions.length > 0 && <optgroup label="Colours"><Options values={colourOptions} /></optgroup>}
              </SelectField>
            )}
            <Button variant="text" onClick={() => setParams({}, { replace: true })}>Reset filters</Button>
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField label="Search products" type="search" placeholder="Search the catalogue" value={get("q")} onChange={(e) => set("q", e.target.value)} />
              <SelectField label="Sort by" value={sort || "featured"} onChange={(e) => set("sort", e.target.value === "featured" ? "" : e.target.value)}>
                <Options values={SORTS} />
              </SelectField>
            </div>
            {products.status === "loading" && <p className="text-muted">Loading products…</p>}
            {products.status === "error" && <ContentError what="the catalogue" />}
            {products.data && (
              <p role="status" className="text-[13px] font-semibold">
                {found.length} {found.length === 1 ? "product" : "products"}
              </p>
            )}
            {products.data && found.length === 0 && (
              <Notice icon={Info} title={all.length ? "No products match" : "Our new shop opens soon"}>
                {all.length ? "Try removing a filter." : "Please check back shortly."}
              </Notice>
            )}
            <ProductGrid products={found} />
          </div>
        </div>
      </Section>
    </>
  );
}
