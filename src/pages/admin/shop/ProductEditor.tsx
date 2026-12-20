import { ImagePlus } from "lucide-react";
import { type FormEvent, useRef, useState } from "react";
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
import { prepare, sizeLabel, uploadPhoto } from "../../../lib/productPhotos";
import { toast } from "../../../lib/toast";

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
    toast({ tone: "success", title: "Product saved as a draft", body: "Now add photos and options below, then publish it." });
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
  const [progress, setProgress] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [alt, setAlt] = useState(product.name);
  const picker = useRef<HTMLInputElement>(null);

  const add = async (files: File[]) => {
    if (files.length === 0) return;
    if (!alt.trim()) return setProblem("Describe the photos first, for people who can’t see them.");
    setProblem(null);
    let before = 0;
    let after = 0;
    const failed: string[] = [];
    for (const [index, file] of files.entries()) {
      setProgress(`Compressing and saving ${index + 1} of ${files.length}…`);
      try {
        const result = await uploadPhoto(product.id, alt.trim(), await prepare(file));
        before += file.size;
        after += result.stored_bytes;
      } catch (error) {
        failed.push(`${file.name}: ${error instanceof Error ? error.message : "not saved"}`);
      }
    }
    setProgress(null);
    if (picker.current) picker.current.value = "";
    const saved = files.length - failed.length;
    if (saved > 0) {
      toast({
        tone: "success",
        title: saved === 1 ? "Photo added" : `${saved} photos added`,
        body: `Compressed from ${sizeLabel(before)} to ${sizeLabel(after)}, with no visible loss of quality.`,
      });
      reload();
    }
    if (failed.length) setProblem(failed.join(" "));
  };

  const makeFirst = async (id: string) => {
    const order = [id, ...product.images.map((image) => image.id).filter((other) => other !== id)];
    await Promise.all(order.map((image, position) => supabase.from("product_images").update({ position }).eq("id", image)));
    toast({ tone: "success", title: "Main photo changed", body: "It now shows first in the shop." });
    reload();
  };

  const describe = async (id: string, text: string) => {
    const value = text.trim();
    if (!value) return;
    const { error } = await supabase.from("product_images").update({ alt: value.slice(0, 200) }).eq("id", id);
    toast(error ? { tone: "error", title: "Description not saved" } : { tone: "success", title: "Description saved" });
  };

  return (
    <Panel title="2. Photos">
      <p className="text-sm leading-[21px] text-muted">
        Add as many photos as you like. Each one is turned the right way up, cleared of camera and
        location data, and compressed to WebP, so pages load fast and storage stays small.
      </p>
      {product.images.length > 0 && (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
          {product.images.map((image, index) => (
            <li key={image.id} className="flex flex-col gap-2 rounded-lg border border-line p-2.5">
              <img src={imageSrc(image.path)} alt={image.alt} className="aspect-square w-full rounded-md bg-mist object-contain" />
              <label className="sr-only" htmlFor={`alt-${image.id}`}>Description of photo {index + 1}</label>
              <input
                id={`alt-${image.id}`}
                defaultValue={image.alt}
                maxLength={200}
                onBlur={(event) => event.target.value !== image.alt && describe(image.id, event.target.value)}
                className="min-h-9 rounded-[5px] border border-line px-2 text-xs"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                {index === 0 ? <Badge>Main photo</Badge> : <Button variant="text" onClick={() => makeFirst(image.id)}>Make main</Button>}
                <ConfirmButton label="Remove" title="Remove this photo?" confirmLabel="Remove photo" onConfirm={async () => {
                  const { error } = await supabase.from("product_images").delete().eq("id", image.id);
                  if (error) return FAILED;
                  await supabase.storage.from("products").remove([image.path]);
                  toast({ tone: "success", title: "Photo removed" });
                  reload();
                  return null;
                }}>It is deleted from storage too. This cannot be undone.</ConfirmButton>
              </div>
            </li>
          ))}
        </ul>
      )}
      <TextField label="Describe the photos" value={alt} maxLength={200} onChange={(e) => setAlt(e.target.value)} hint="Read aloud to people who can’t see them. You can change each one afterwards." />
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void add([...event.dataTransfer.files]);
        }}
        className={`flex flex-col items-center gap-3 rounded-lg border-2 border-dashed px-5 py-8 text-center ${dragging ? "border-navy bg-ivory" : "border-line bg-white"}`}
      >
        <ImagePlus size={32} aria-hidden="true" className="text-muted" />
        <p className="text-sm font-semibold">Drag photos here, or choose them</p>
        <p className="text-xs text-muted">JPG, PNG or WebP. Large phone photos are fine.</p>
        <input
          ref={picker}
          id="product-photos"
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(event) => void add([...(event.target.files ?? [])])}
          disabled={progress !== null}
        />
        <label htmlFor="product-photos" className={`inline-flex min-h-11 items-center rounded-[5px] bg-navy px-[18px] text-[13px] font-semibold text-white hover:bg-dark ${progress ? "pointer-events-none opacity-50" : ""}`}>
          {progress ?? "Choose photos"}
        </label>
      </div>
      <div aria-live="polite" className="sr-only">{progress}</div>
      <FormProblem message={problem} />
    </Panel>
  );
}

/** Shown before the product exists, so it is clear where photos go. */
function PhotosLater() {
  return (
    <Panel title="2. Photos">
      <div className="flex flex-col items-center gap-2 rounded-lg border-2 border-dashed border-line px-5 py-8 text-center">
        <ImagePlus size={32} aria-hidden="true" className="text-muted" />
        <p className="text-sm font-semibold">Save the details above first</p>
        <p className="text-xs text-muted">Then you can add photos here. They are compressed automatically.</p>
      </div>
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
          {!data && <PhotosLater />}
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
