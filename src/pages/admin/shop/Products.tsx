import { useState } from "react";
import { Loaded, WorkspaceHeading } from "../../../components/Workspace";
import { Badge } from "../../../components/ui/Badge";
import { ButtonLink } from "../../../components/ui/Button";
import { TextField } from "../../../components/ui/Field";
import { Table } from "../../../components/ui/Table";
import { useLoad } from "../../../hooks/useLoad";
import { usePageMeta } from "../../../hooks/usePageMeta";
import { kes } from "../../../lib/price";
import { rows } from "../../../lib/records";
import { CATEGORIES, type Product, PRODUCT_COLUMNS } from "../../../lib/shop";
import { supabase } from "../../../lib/supabase";

export default function Products() {
  usePageMeta("Products");
  const [search, setSearch] = useState("");
  const products = useLoad("admin-products", () =>
    rows<Product[]>(supabase.from("products").select(PRODUCT_COLUMNS).order("created_at", { ascending: false }).limit(1000)),
  );
  return (
    <>
      <WorkspaceHeading title="Products" intro="Manage the shop catalogue." action={<ButtonLink to="/admin/shop/products/new">Add product</ButtonLink>} />
      <TextField label="Search products" type="search" placeholder="Name or SKU" value={search} onChange={(e) => setSearch(e.target.value)} />
      <Loaded state={products} what="products">
        {(data) => (
          <Table
            caption="Products"
            rows={data.filter((row) => `${row.name} ${row.variants.map(({ sku }) => sku).join(" ")}`.toLowerCase().includes(search.trim().toLowerCase()))}
            rowKey={(row) => row.id}
            empty="No products to show."
            columns={[
              { label: "Product", cell: (row) => row.name },
              { label: "Category", cell: (row) => CATEGORIES[row.category] },
              { label: "Price", cell: (row) => kes(row.price) },
              { label: "Stock", cell: (row) => row.variants.reduce((sum, { stock }) => sum + stock, 0) },
              { label: "Photos", cell: (row) => row.images.length || "None" },
              { label: "Status", cell: (row) => <Badge tone={row.published ? "green" : "gold"}>{row.published ? "Published" : "Draft"}</Badge> },
              { label: "", cell: (row) => <ButtonLink to={`/admin/shop/products/${row.id}`} variant="text">Edit<span className="sr-only"> {row.name}</span></ButtonLink> },
            ]}
          />
        )}
      </Loaded>
    </>
  );
}
