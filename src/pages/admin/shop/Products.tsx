import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Loaded, WorkspaceHeading } from "../../../components/Workspace";
import { Badge } from "../../../components/ui/Badge";
import { ButtonLink } from "../../../components/ui/Button";
import { TextField } from "../../../components/ui/Field";
import { Tabs } from "../../../components/ui/Tabs";
import { Table } from "../../../components/ui/Table";
import { useLoad } from "../../../hooks/useLoad";
import { usePageMeta } from "../../../hooks/usePageMeta";
import { kes } from "../../../lib/price";
import { rows } from "../../../lib/records";
import { type Category, CATEGORIES, CATEGORY_KEYS, type Product, PRODUCT_COLUMNS } from "../../../lib/shop";
import { supabase } from "../../../lib/supabase";

const ADD: Record<Category, string> = { books: "Add book", apparel: "Add apparel", accessories: "Add accessory" };

export default function Products() {
  usePageMeta("Products");
  const [search, setSearch] = useState("");
  const [params] = useSearchParams();
  const category = CATEGORY_KEYS.find((key) => key === params.get("category")) ?? null;
  const products = useLoad("admin-products", () =>
    rows<Product[]>(supabase.from("products").select(PRODUCT_COLUMNS).order("created_at", { ascending: false }).limit(1000)),
  );
  return (
    <>
      <WorkspaceHeading
        title={category ? `${CATEGORIES[category]} products` : "Products"}
        intro="Every item in the shop, by category. Open one to change its details, photos, sizes, colours and stock."
        action={<ButtonLink to={`/admin/shop/products/new${category ? `?category=${category}` : ""}`}>{category ? ADD[category] : "Add product"}</ButtonLink>}
      />
      <Loaded state={products} what="products">
        {(data) => (
          <>
          <Tabs
            label="Product categories"
            tabs={[
              { label: "All", to: "/admin/shop/products", count: data.length, current: !category },
              ...CATEGORY_KEYS.map((key: Category) => ({
                label: CATEGORIES[key],
                to: `/admin/shop/products?category=${key}`,
                count: data.filter((row) => row.category === key).length,
                current: category === key,
              })),
            ]}
          />
          <TextField label="Search products" type="search" placeholder="Name, type or SKU" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Table
            caption={category ? `${CATEGORIES[category]} products` : "Products"}
            rows={data.filter((row) =>
              (!category || row.category === category) &&
              `${row.name} ${row.subcategory ?? ""} ${row.variants.map(({ sku }) => sku).join(" ")}`.toLowerCase().includes(search.trim().toLowerCase()))}
            rowKey={(row) => row.id}
            empty="No products to show."
            columns={[
              { label: "Product", cell: (row) => row.name },
              { label: "Category", cell: (row) => CATEGORIES[row.category] },
              { label: "Type", cell: (row) => row.subcategory ?? "—" },
              { label: "Price", cell: (row) => kes(row.price) },
              { label: "Stock", cell: (row) => row.variants.reduce((sum, { stock }) => sum + stock, 0) },
              { label: "Photos", cell: (row) => row.images.length || "None" },
              { label: "Status", cell: (row) => <Badge tone={row.published ? "green" : "gold"}>{row.published ? "Published" : "Draft"}</Badge> },
              { label: "", cell: (row) => <ButtonLink to={`/admin/shop/products/${row.id}`} variant="text">Edit<span className="sr-only"> {row.name}</span></ButtonLink> },
            ]}
          />
          </>
        )}
      </Loaded>
    </>
  );
}
