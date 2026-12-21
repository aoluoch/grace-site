import { Plus } from "lucide-react";
import { Loaded, WorkspaceHeading } from "../../../components/Workspace";
import { Badge } from "../../../components/ui/Badge";
import { ButtonLink } from "../../../components/ui/Button";
import { useLoad } from "../../../hooks/useLoad";
import { usePageMeta } from "../../../hooks/usePageMeta";
import { rows } from "../../../lib/records";
import { CATEGORY_ICONS, CATEGORY_INFO, CATEGORY_KEYS, type Product, PRODUCT_COLUMNS } from "../../../lib/shop";
import { supabase } from "../../../lib/supabase";

/** The shop's three categories, with what is in each. */
export default function Categories() {
  usePageMeta("Shop categories");
  const products = useLoad("admin-products", () =>
    rows<Product[]>(supabase.from("products").select(PRODUCT_COLUMNS).order("created_at", { ascending: false }).limit(1000)),
  );
  return (
    <>
      <WorkspaceHeading
        title="Categories"
        intro="The shop has three categories, as in the original GAM Shop. Use the optional type on each product, such as T-shirts or Caps, to group items within a category."
      />
      <Loaded state={products} what="categories">
        {(data) => (
          <div className="grid gap-4 lg:grid-cols-3">
            {CATEGORY_KEYS.map((key) => {
              const info = CATEGORY_INFO[key];
              const Icon = CATEGORY_ICONS[key];
              const items = data.filter((product) => product.category === key);
              const published = items.filter((product) => product.published).length;
              const units = items.reduce((sum, product) => sum + product.variants.reduce((total, { stock }) => total + stock, 0), 0);
              const low = items.flatMap((product) => product.variants).filter((variant) => variant.active && variant.stock <= variant.low_stock_at).length;
              const types = new Map<string, number>();
              items.forEach(({ subcategory }) => subcategory && types.set(subcategory, (types.get(subcategory) ?? 0) + 1));
              return (
                <article key={key} className="flex flex-col gap-4 rounded-lg border border-line bg-white p-5">
                  <div className="flex items-start gap-3">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-mist"><Icon size={22} aria-hidden="true" /></span>
                    <div className="flex flex-col gap-1">
                      <h2 className="text-lg font-bold">{info.label}</h2>
                      <p className="text-sm leading-5 text-muted">{info.description}</p>
                    </div>
                  </div>
                  <dl className="grid grid-cols-3 gap-2 text-center">
                    {[["Published", published], ["Drafts", items.length - published], ["In stock", units]].map(([label, value]) => (
                      <div key={label} className="rounded-md bg-mist px-2 py-2.5">
                        <dt className="text-xs text-muted">{label}</dt>
                        <dd className="text-lg font-bold">{value}</dd>
                      </div>
                    ))}
                  </dl>
                  {low > 0 && <p className="text-sm text-danger">{low} {low === 1 ? "option is" : "options are"} low on stock.</p>}
                  <div className="flex flex-col gap-2">
                    <h3 className="label-caps text-muted">Types in use</h3>
                    {types.size ? (
                      <ul className="flex flex-wrap gap-1.5">
                        {[...types].sort().map(([type, count]) => <li key={type}><Badge>{type} · {count}</Badge></li>)}
                      </ul>
                    ) : (
                      <p className="text-sm text-muted">None yet. Suggested: {info.types.join(", ")}.</p>
                    )}
                  </div>
                  <div className="mt-auto flex flex-wrap gap-2">
                    <ButtonLink to={`/admin/shop/products?category=${key}`} variant="outline">View {items.length} {items.length === 1 ? "product" : "products"}</ButtonLink>
                    <ButtonLink to={`/admin/shop/products/new?category=${key}`} icon={Plus}>Add</ButtonLink>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Loaded>
    </>
  );
}
