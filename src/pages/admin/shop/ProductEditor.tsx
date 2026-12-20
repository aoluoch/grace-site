import { type FormEvent, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ConfirmButton } from "../../../components/ConfirmButton";
import { FormProblem } from "../../../components/Form";
import { Loaded, Panel, WorkspaceHeading } from "../../../components/Workspace";
import { Badge } from "../../../components/ui/Badge";
import { Button, ButtonLink } from "../../../components/ui/Button";
import { Checkbox, Options, SelectField, TextArea, TextField } from "../../../components/ui/Field";
import { Table } from "../../../components/ui/Table";
import { useLoad } from "../../../hooks/useLoad";
import { usePageMeta } from "../../../hooks/usePageMeta";
import { kes } from "../../../lib/price";
import { CATEGORIES, imageSrc, type Product, productBy, variantLabel } from "../../../lib/shop";
import { readForm } from "../../../lib/submit";
import { supabase } from "../../../lib/supabase";
import { slugify } from "../../../lib/text";

const EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const FAILED = "We couldn’t save that. Please check the details and try again.";

function Details({ product }: { product: Product | null }) {
  const navigate = useNavigate();
  const [problem, setProblem] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = readForm(event.currentTarget);
    const text = (name: string) => String(values[name] ?? "").trim() || null;
    const name = text("name");
    const price = Number(values.price);
    setSaved(false);
    if (!name) return setProblem("Add a product name.");
    if (!Number.isInteger(price) || price < 1) return setProblem("Enter the price in whole shillings.");
    if (values.published && !product?.variants.some(({ active }) => active)) return setProblem("Add at least one option with stock before publishing.");
    const row = { name, category: values.category, author: text("author"), description: text("description"), price, featured: values.featured === true, published: values.published === true };
    if (product) {
      const { error } = await supabase.from("products").update(row).eq("id", product.id);
      setProblem(error ? FAILED : null);
      setSaved(!error);
      return;
    }
    const { data, error } = await supabase
      .from("products")
      .insert({ ...row, slug: `${slugify(name)}-${crypto.randomUUID().slice(0, 4)}` })
      .select("id")
      .single();
    if (error) return setProblem(FAILED);
    navigate(`/admin/shop/products/${data.id}`, { replace: true });
  };

  return (
    <Panel title="1. Details">
      <form onSubmit={save} className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Product name" name="name" maxLength={160} defaultValue={product?.name} />
          <SelectField label="Category" name="category" defaultValue={product?.category ?? "books"}><Options values={CATEGORIES} /></SelectField>
          <TextField label="Base price (KES)" name="price" type="number" min={1} step={1} defaultValue={product?.price} />
          <TextField label="Author (books)" name="author" maxLength={120} defaultValue={product?.author ?? ""} />
        </div>
        <TextArea label="Description" name="description" rows={6} maxLength={5000} defaultValue={product?.description ?? ""} />
        {product && (
          <div>
            <Checkbox label="Published in the shop" name="published" defaultChecked={product.published} />
            <Checkbox label="Feature on the shop’s front page" name="featured" defaultChecked={product.featured} />
          </div>
        )}
        <FormProblem message={problem} />
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit">{product ? "Save details" : "Save and continue"}</Button>
          {product?.published && <ButtonLink to={`/shop/product/${product.slug}`} variant="text">View in shop</ButtonLink>}
          <span role="status" className="text-[13px] text-success">{saved && "Saved"}</span>
        </div>
      </form>
    </Panel>
  );
}

function Photos({ product, reload }: { product: Product; reload: () => void }) {
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const add = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get("photo");
    const alt = String(data.get("alt")).trim();
    if (!(file instanceof File) || file.size === 0) return setProblem("Choose a photo.");
    if (!EXTENSIONS[file.type]) return setProblem("Use a JPG, PNG or WebP photo.");
    if (file.size > 5 * 1024 * 1024) return setProblem("Use a photo smaller than 5 MB.");
    if (!alt) return setProblem("Describe the photo, for people who can’t see it.");
    setPending(true);
    const path = `${product.id}/${crypto.randomUUID()}.${EXTENSIONS[file.type]}`;
    const upload = await supabase.storage.from("products").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
    const { error } = upload.error
      ? upload
      : await supabase.from("product_images").insert({ product_id: product.id, path, alt, position: product.images.length });
    setPending(false);
    setProblem(error ? "The photo did not upload. Please try again." : null);
    if (!error) {
      form.reset();
      reload();
    }
  };

  const makeFirst = async (id: string) => {
    const order = [id, ...product.images.map((image) => image.id).filter((other) => other !== id)];
    await Promise.all(order.map((image, position) => supabase.from("product_images").update({ position }).eq("id", image)));
    reload();
  };

  return (
    <Panel title="2. Photos">
      {product.images.length > 0 && (
        <ul className="flex flex-wrap gap-4">
          {product.images.map((image, index) => (
            <li key={image.id} className="flex w-36 flex-col gap-1">
              <img src={imageSrc(image.path)} alt={image.alt} className="aspect-square w-full rounded-md border border-line bg-mist object-contain" />
              {index === 0 ? <Badge>Main photo</Badge> : <Button variant="text" onClick={() => makeFirst(image.id)}>Make main</Button>}
              <ConfirmButton label="Remove" title="Remove this photo?" confirmLabel="Remove photo" onConfirm={async () => {
                const { error } = await supabase.from("product_images").delete().eq("id", image.id);
                if (error) return FAILED;
                await supabase.storage.from("products").remove([image.path]);
                reload();
                return null;
              }}>This cannot be undone.</ConfirmButton>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={add} className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Add a photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" hint="JPG, PNG or WebP, up to 5 MB." />
          <TextField label="Describe the photo" name="alt" maxLength={200} hint="Read aloud to people who can’t see it." />
        </div>
        <FormProblem message={problem} />
        <div><Button type="submit" variant="outline" disabled={pending}>{pending ? "Uploading…" : "Add photo"}</Button></div>
      </form>
    </Panel>
  );
}

function Variants({ product, reload }: { product: Product; reload: () => void }) {
  const [problem, setProblem] = useState<string | null>(null);

  const add = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = readForm(form);
    const sku = String(values.sku).trim();
    const [stock, change, low] = [values.stock, values.change, values.low].map((value) => Number(value || 0));
    if (!sku) return setProblem("Add a SKU, the item’s own code.");
    if (![stock, change, low].every(Number.isInteger) || stock < 0 || low < 0) return setProblem("Use whole numbers for stock and price.");
    if (product.price + change < 1) return setProblem("The price would be below KES 1.");
    const { error } = await supabase.from("product_variants").insert({
      product_id: product.id, sku, size: String(values.size).trim() || null, colour: String(values.colour).trim() || null,
      stock, price_change: change, low_stock_at: low,
    });
    setProblem(error ? (error.code === "23505" ? "That SKU, or that size and colour, already exists." : FAILED) : null);
    if (!error) {
      form.reset();
      reload();
    }
  };

  return (
    <Panel title="3. Options and stock">
      <Table
        caption="Options"
        rows={product.variants}
        rowKey={(row) => row.id}
        empty="Every product needs at least one option. For a single version, leave size and colour empty."
        columns={[
          { label: "Option", cell: (row) => variantLabel(row) || "Standard" },
          { label: "SKU", cell: (row) => row.sku },
          { label: "Price", cell: (row) => kes(product.price + row.price_change) },
          { label: "Stock", cell: (row) => row.stock },
          { label: "Status", cell: (row) => <Badge tone={row.active ? "green" : "mist"}>{row.active ? "On sale" : "Off sale"}</Badge> },
          {
            label: "",
            cell: (row) => (
              <Button variant="text" onClick={async () => {
                const { error } = await supabase.from("product_variants").update({ active: !row.active }).eq("id", row.id);
                setProblem(error ? FAILED : null);
                reload();
              }}>{row.active ? "Take off sale" : "Put on sale"}<span className="sr-only"> {row.sku}</span></Button>
            ),
          },
        ]}
      />
      <form onSubmit={add} className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <TextField label="Size or format" name="size" maxLength={40} placeholder="M, or Paperback" />
          <TextField label="Colour" name="colour" maxLength={40} />
          <TextField label="SKU" name="sku" maxLength={60} placeholder="BK-001" />
          <TextField label="Stock" name="stock" type="number" min={0} defaultValue={0} />
          <TextField label="Price difference (KES)" name="change" type="number" defaultValue={0} hint="0 uses the base price." />
          <TextField label="Warn when stock reaches" name="low" type="number" min={0} defaultValue={3} />
        </div>
        <FormProblem message={problem} />
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" variant="outline">Add option</Button>
          <ButtonLink to="/admin/shop/stock" variant="text">Change stock levels</ButtonLink>
        </div>
      </form>
    </Panel>
  );
}

export default function ProductEditor() {
  const { id = "new" } = useParams();
  const navigate = useNavigate();
  usePageMeta("Edit product");
  const product = useLoad(`admin-product:${id}`, async () => ({ data: id === "new" ? null : await productBy("id", id) }));
  return (
    <Loaded state={product} what="this product">
      {({ data }) => (
        <>
          <WorkspaceHeading title={data ? data.name : "Add product"} intro={data ? "Add photos and options, then publish." : "Start with the details. Photos and stock come next."} action={<ButtonLink to="/admin/shop/products" variant="outline">All products</ButtonLink>} />
          <Details key={`${data?.id}:${data?.variants.length}`} product={data} />
          {data && (
            <>
              <Photos product={data} reload={product.reload} />
              <Variants product={data} reload={product.reload} />
              <ConfirmButton label="Delete product" title={`Delete “${data.name}”?`} confirmLabel="Delete for good" onConfirm={async () => {
                const { error } = await supabase.from("products").delete().eq("id", data.id);
                if (error) return FAILED;
                if (data.images.length) await supabase.storage.from("products").remove(data.images.map(({ path }) => path));
                navigate("/admin/shop/products");
                return null;
              }}>
                Its photos, options and stock history go too. Past orders keep their details. To hide it instead, untick “Published in the shop”.
              </ConfirmButton>
            </>
          )}
        </>
      )}
    </Loaded>
  );
}
