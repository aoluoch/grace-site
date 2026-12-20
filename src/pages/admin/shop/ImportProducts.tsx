import { type ChangeEvent, useState } from "react";
import { FormProblem } from "../../../components/Form";
import { Panel, WorkspaceHeading } from "../../../components/Workspace";
import { Button, ButtonLink } from "../../../components/ui/Button";
import { TextField } from "../../../components/ui/Field";
import { Table } from "../../../components/ui/Table";
import { usePageMeta } from "../../../hooks/usePageMeta";
import { download, toCsv } from "../../../lib/csv";
import { type ImportedProduct, readProducts } from "../../../lib/import";
import { kes } from "../../../lib/price";
import { CATEGORIES } from "../../../lib/shop";
import { supabase } from "../../../lib/supabase";
import { slugify } from "../../../lib/text";

const EXAMPLE = toCsv(
  ["name", "category", "author", "description", "price", "size", "colour", "stock", "sku"],
  [
    ["Example Book", "books", "Author name", "About the book", 1500, "Paperback", "", 18, "BK-001"],
    ["Example Tee", "apparel", "", "About the shirt", 1800, "M", "Navy", 3, "AP-002-NV-M"],
    ["Example Tee", "apparel", "", "About the shirt", 1800, "L", "Navy", 5, "AP-002-NV-L"],
  ],
);

export default function ImportProducts() {
  usePageMeta("Import products");
  const [products, setProducts] = useState<ImportedProduct[]>([]);
  const [problems, setProblems] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [done, setDone] = useState<number | null>(null);

  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setDone(null);
    setMessage(null);
    if (!file) return;
    const result = readProducts(await file.text());
    setProducts(result.products);
    setProblems(result.problems);
    if (!result.products.length && !result.problems.length) setMessage("That file has no products in it.");
  };

  const run = async () => {
    const failed: string[] = [];
    for (const [index, { variants, ...product }] of products.entries()) {
      setProgress(index + 1);
      const { data, error } = await supabase
        .from("products")
        .insert({ ...product, published: false, slug: `${slugify(product.name)}-${crypto.randomUUID().slice(0, 4)}` })
        .select("id")
        .single();
      if (error) {
        failed.push(`${product.name}: could not be added.`);
        continue;
      }
      const added = await supabase.from("product_variants").insert(variants.map((variant) => ({ ...variant, product_id: data.id })));
      if (added.error) {
        // Removes the half-added product, so the file can be fixed and tried again.
        await supabase.from("products").delete().eq("id", data.id);
        failed.push(`${product.name}: ${added.error.code === "23505" ? "a SKU is already used in the shop." : "its options could not be added."}`);
      }
    }
    setProgress(null);
    setDone(products.length - failed.length);
    setProducts([]);
    setProblems(failed);
  };

  return (
    <>
      <WorkspaceHeading title="Import products" intro="Bring products in from a spreadsheet. Everything arrives as a draft for you to check." />
      <Panel title="1. Choose your file">
        <p className="text-sm leading-[22px] text-muted">
          Export your products as CSV. Each row is one size or colour, and rows with the same name become one product. You need name, category and price. Photos are added afterwards.
        </p>
        <div><Button variant="outline" onClick={() => download("gam-shop-example.csv", EXAMPLE)}>Download an example</Button></div>
        <TextField label="CSV file" type="file" accept=".csv,text/csv" onChange={choose} />
        <FormProblem message={message} />
      </Panel>
      {problems.length > 0 && (
        <Panel title={`${problems.length} to fix`}>
          <ul className="list-disc pl-5 text-sm leading-[22px] text-danger">{problems.map((problem) => <li key={problem}>{problem}</li>)}</ul>
          <p className="text-sm text-muted">These are left out. The rest can still be imported.</p>
        </Panel>
      )}
      {products.length > 0 && (
        <Panel title={`2. Check ${products.length} products`}>
          <Table
            caption="Products to import"
            rows={products}
            rowKey={(row) => row.name}
            empty=""
            columns={[
              { label: "Product", cell: (row) => row.name },
              { label: "Category", cell: (row) => CATEGORIES[row.category] },
              { label: "Price", cell: (row) => kes(row.price) },
              { label: "Options", cell: (row) => row.variants.length },
              { label: "Stock", cell: (row) => row.variants.reduce((sum, { stock }) => sum + stock, 0) },
            ]}
          />
          <div><Button onClick={run} disabled={progress !== null}>{progress !== null ? `Adding ${progress} of ${products.length}…` : `Import ${products.length} as drafts`}</Button></div>
        </Panel>
      )}
      <div role="status" className="empty:hidden">
        {done !== null && (
          <Panel title={`${done} products added as drafts`}>
            <p className="text-sm text-muted">Next, add photos, check prices and stock, then publish each one.</p>
            <div><ButtonLink to="/admin/shop/products">Open products</ButtonLink></div>
          </Panel>
        )}
      </div>
    </>
  );
}
