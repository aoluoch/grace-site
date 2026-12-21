import { Check, ImagePlus, X } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ConfirmButton } from "../../../components/ConfirmButton";
import { FormProblem } from "../../../components/Form";
import { Loaded, Panel, WorkspaceHeading } from "../../../components/Workspace";
import { Badge } from "../../../components/ui/Badge";
import { Button, ButtonLink } from "../../../components/ui/Button";
import { Checkbox, Options, SelectField, TextField } from "../../../components/ui/Field";
import { useLoad } from "../../../hooks/useLoad";
import { usePageMeta } from "../../../hooks/usePageMeta";
import { kes } from "../../../lib/price";
import {
  ACCESSORY_SIZES, APPAREL_SIZES, BOOK_FORMATS, type Category, CATEGORIES, CATEGORY_INFO, CATEGORY_KEYS, COLOURS, imageSrc, type Product, productBy, sortSizes, type Variant, variantLabel,
} from "../../../lib/shop";
import { RichTextEditor } from "../../../components/RichTextEditor";
import { Swatch } from "../../../components/Swatch";
import { call } from "../../../lib/records";
import { readForm } from "../../../lib/submit";
import { supabase } from "../../../lib/supabase";
import { slugify } from "../../../lib/text";
import { prepare, sizeLabel, uploadPhoto } from "../../../lib/productPhotos";
import { toast } from "../../../lib/toast";

const FAILED = "We couldn’t save that. Please check the details and try again.";
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Photos chosen before a new product was saved, waiting to be uploaded to it. */
const queued = new Map<string, { files: File[]; alt: string }>();

function Details({ product, photos = [] }: { product: Product | null; photos?: File[] }) {
  const navigate = useNavigate();
  const [problem, setProblem] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [params] = useSearchParams();
  const asked = params.get("category") as Category | null;
  const [category, setCategory] = useState<Category>(product?.category ?? (asked && CATEGORY_KEYS.includes(asked) ? asked : "books"));

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = readForm(event.currentTarget);
    const text = (name: string) => String(values[name] ?? "").trim() || null;
    const name = text("name");
    const price = Number(values.price);
    setSaved(false);
    if (!name) return setProblem("Add a product name.");
    if (!Number.isInteger(price) || price < 1) return setProblem("Enter the price in whole shillings.");
    if ((text("description")?.length ?? 0) > 20000) return setProblem("The description is too long. Please shorten it.");
    if (values.published && !product?.variants.some(({ active }) => active)) return setProblem("Add at least one option with stock before publishing.");
    const row = { name, category: values.category, subcategory: text("subcategory")?.slice(0, 60) ?? null, author: text("author"), description: text("description"), price, featured: values.featured === true, published: values.published === true };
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
    if (photos.length) queued.set(data.id, { files: photos, alt: name });
    toast({
      tone: "success",
      title: "Product saved as a draft",
      body: photos.length ? "Your photos are being compressed and saved. Add options below, then publish it." : "Now add photos and options below, then publish it.",
    });
    navigate(`/admin/shop/products/${data.id}`, { replace: true });
  };

  return (
    <Panel title="1. Details">
      <form onSubmit={save} className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Product name" name="name" maxLength={160} defaultValue={product?.name} />
          <SelectField label="Category" name="category" value={category} onChange={(e) => setCategory(e.target.value as Category)} hint={CATEGORY_INFO[category].description}>
            <Options values={CATEGORIES} />
          </SelectField>
          <TextField
            label="Type (optional)"
            name="subcategory"
            maxLength={60}
            list="product-types"
            defaultValue={product?.subcategory ?? ""}
            hint={`For example ${CATEGORY_INFO[category].types.slice(0, 2).join(" or ")}. Shown with the category in the shop.`}
          />
          <datalist id="product-types">
            {CATEGORY_INFO[category].types.map((type) => <option key={type} value={type} />)}
          </datalist>
          <TextField label="Base price (KES)" name="price" type="number" min={1} step={1} defaultValue={product?.price} />
          {category === "books" && <TextField label="Author" name="author" maxLength={120} defaultValue={product?.author ?? ""} />}
        </div>
        <RichTextEditor
          label="Description"
          name="description"
          defaultValue={product?.description}
          hint="Use headings, lists and bold text to make details easy to scan. Links open in a new tab."
        />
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

/** A drop area that also opens the file picker when clicked or activated by keyboard. */
function Dropzone({ onFiles, busy }: { onFiles: (files: File[]) => void; busy: string | null }) {
  const [dragging, setDragging] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const take = (files: File[]) => {
    if (picker.current) picker.current.value = "";
    if (files.length) onFiles(files);
  };
  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        if (!busy) take([...event.dataTransfer.files]);
      }}
      onClick={(event) => {
        if (!busy && event.target === event.currentTarget) picker.current?.click();
      }}
      className={`flex cursor-pointer flex-col items-center gap-3 rounded-lg border-2 border-dashed px-5 py-8 text-center transition-colors ${dragging ? "border-navy bg-ivory" : "border-line bg-white hover:border-slate"}`}
    >
      <ImagePlus size={32} aria-hidden="true" className="pointer-events-none text-muted" />
      <p className="pointer-events-none text-sm font-semibold">Drag photos here, or choose them</p>
      <p className="pointer-events-none text-xs text-muted">JPG, PNG or WebP. Large phone photos are fine.</p>
      <input
        ref={picker}
        id="product-photos"
        type="file"
        multiple
        accept={PHOTO_TYPES.join(",")}
        className="sr-only"
        onChange={(event) => take([...(event.target.files ?? [])])}
        disabled={busy !== null}
      />
      <label htmlFor="product-photos" className={`inline-flex min-h-11 items-center rounded-[5px] bg-navy px-[18px] text-[13px] font-semibold text-white hover:bg-dark ${busy ? "pointer-events-none opacity-50" : ""}`}>
        {busy ?? "Choose photos"}
      </label>
      <div aria-live="polite" className="sr-only">{busy}</div>
    </div>
  );
}

function Photos({ product, reload }: { product: Product; reload: () => void }) {
  const [problem, setProblem] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [alt, setAlt] = useState(product.name);

  const add = async (files: File[], description = alt) => {
    if (files.length === 0) return;
    if (!description.trim()) return setProblem("Describe the photos first, for people who can’t see them.");
    setProblem(null);
    let before = 0;
    let after = 0;
    const failed: string[] = [];
    for (const [index, file] of files.entries()) {
      setProgress(`Compressing and saving ${index + 1} of ${files.length}…`);
      try {
        const result = await uploadPhoto(product.id, description.trim(), await prepare(file));
        before += file.size;
        after += result.stored_bytes;
      } catch (error) {
        failed.push(`${file.name}: ${error instanceof Error ? error.message : "not saved"}`);
      }
    }
    setProgress(null);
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

  // Upload photos that were chosen while the product was being created.
  useEffect(() => {
    const waiting = queued.get(product.id);
    if (!waiting) return;
    queued.delete(product.id);
    queueMicrotask(() => void add(waiting.files, waiting.alt));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per product
  }, [product.id]);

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
      <Dropzone onFiles={(files) => void add(files)} busy={progress} />
      <FormProblem message={problem} />
    </Panel>
  );
}

/** Lets photos be chosen before the product exists; they upload once it is saved. */
interface Chosen { file: File; url: string }

function NewPhotos({ files, onChange }: { files: Chosen[]; onChange: (files: Chosen[]) => void }) {
  const [problem, setProblem] = useState<string | null>(null);
  const add = (chosen: File[]) => {
    const usable = chosen.filter((file) => PHOTO_TYPES.includes(file.type)).slice(0, Math.max(0, 20 - files.length));
    setProblem(usable.length < chosen.length ? "Some files were skipped. Use up to 20 JPG, PNG or WebP photos." : null);
    onChange([...files, ...usable.map((file) => ({ file, url: URL.createObjectURL(file) }))]);
  };
  const remove = (index: number) => {
    URL.revokeObjectURL(files[index].url);
    onChange(files.filter((_, other) => other !== index));
  };
  return (
    <Panel title="2. Photos">
      <p className="text-sm leading-[21px] text-muted">
        Choose photos now. They are compressed and saved when you press “Save and continue” above.
        The first one becomes the main photo.
      </p>
      {files.length > 0 && (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
          {files.map(({ file, url }, index) => (
            <li key={url} className="flex flex-col gap-2 rounded-lg border border-line p-2.5">
              <img src={url} alt="" className="aspect-square w-full rounded-md bg-mist object-contain" />
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs text-muted">{index === 0 ? "Main photo" : `${sizeLabel(file.size)}`}</span>
                <Button variant="text" onClick={() => remove(index)}>
                  <X size={14} aria-hidden="true" /> Remove<span className="sr-only"> {file.name}</span>
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Dropzone onFiles={add} busy={null} />
      <FormProblem message={problem} />
    </Panel>
  );
}

/** Toggleable chips, with a box to add a value that is not in the list. */
function Chips({
  legend,
  choices,
  chosen,
  onChange,
  colours = false,
  addLabel,
}: {
  legend: string;
  choices: string[];
  chosen: string[];
  onChange: (next: string[]) => void;
  colours?: boolean;
  addLabel: string;
}) {
  const [extra, setExtra] = useState("");
  const all = [...choices, ...chosen.filter((value) => !choices.includes(value))];
  const add = () => {
    const value = extra.trim().replace(/\s+/g, " ").slice(0, 40);
    if (value && !chosen.some((item) => item.toLowerCase() === value.toLowerCase())) onChange([...chosen, value]);
    setExtra("");
  };
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-[13px] font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {all.map((value) => {
          const on = chosen.includes(value);
          return (
            <button
              key={value}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? chosen.filter((item) => item !== value) : [...chosen, value])}
              className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-[13px] font-semibold transition-colors ${on ? "border-navy bg-navy text-white" : "border-line bg-white hover:border-navy"}`}
            >
              {colours && <Swatch colour={value} size={14} />}
              {value}
              {on && <Check size={14} aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      <div className="flex max-w-sm gap-2">
        <label className="sr-only" htmlFor={`extra-${legend}`}>{addLabel}</label>
        <input
          id={`extra-${legend}`}
          value={extra}
          maxLength={40}
          placeholder={addLabel}
          onChange={(event) => setExtra(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              add();
            }
          }}
          className="min-h-10 flex-1 rounded-[5px] border border-line px-3 text-sm"
        />
        <Button variant="outline" onClick={add}>Add</Button>
      </div>
    </fieldset>
  );
}

/** Picks sizes and colours, then creates every combination at once. */
function OptionBuilder({ product, reload }: { product: Product; reload: () => void }) {
  const books = product.category === "books";
  const apparel = product.category === "apparel";
  const existingSizes = sortSizes([...new Set(product.variants.map(({ size }) => size).filter((v): v is string => !!v))]);
  const existingColours = [...new Set(product.variants.map(({ colour }) => colour).filter((v): v is string => !!v))];
  const [sizes, setSizes] = useState<string[]>(existingSizes);
  const [colours, setColours] = useState<string[]>(existingColours);
  const [stock, setStock] = useState("10");
  const [change, setChange] = useState("0");
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const combos = (sizes.length ? sizes : [null]).flatMap((size) => (colours.length ? colours : [null]).map((colour) => ({ size, colour })));
  const fresh = combos.filter(({ size, colour }) => !product.variants.some((v) => v.size === size && v.colour === colour));

  const create = async () => {
    const [count, extra] = [Number(stock), Number(change || 0)];
    if (!Number.isInteger(count) || count < 0) return setProblem("Enter the stock for each option as a whole number.");
    if (!Number.isInteger(extra)) return setProblem("Enter the price difference in whole shillings.");
    if (product.price + extra < 1) return setProblem("The price would be below KES 1.");
    setPending(true);
    const { data, error } = await call<number>("add_variants", {
      p_product: product.id, p_sizes: sortSizes(sizes), p_colours: colours, p_stock: count, p_price_change: extra,
    });
    setPending(false);
    setProblem(error);
    if (!error) {
      toast({ tone: "success", title: `${data} ${data === 1 ? "option" : "options"} created`, body: count ? `Each starts with ${count} in stock. You can change any of them below.` : "Add stock below when it arrives." });
      reload();
    }
  };

  return (
    <div className="flex flex-col gap-5 rounded-lg border border-line bg-ivory p-4 sm:p-5">
      <div className="flex flex-col gap-1">
        <h3 className="text-base font-semibold">Choose {books ? "formats" : apparel ? "sizes and colours" : "colours and sizes"}</h3>
        <p className="text-[13px] leading-5 text-muted">
          Every combination becomes its own option with its own stock, so customers can only buy what you have.
          Leave both empty for a single standard version.
        </p>
      </div>
      {books ? (
        <Chips legend="Formats" choices={BOOK_FORMATS} chosen={sizes} onChange={setSizes} addLabel="Another format" />
      ) : apparel ? (
        <>
          <Chips legend="Sizes" choices={APPAREL_SIZES} chosen={sizes} onChange={setSizes} addLabel="Another size, e.g. 4XL or Kids 8" />
          <Chips legend="Colours" choices={Object.keys(COLOURS)} chosen={colours} onChange={setColours} colours addLabel="Another colour, e.g. Teal" />
        </>
      ) : (
        <>
          <Chips legend="Colours" choices={Object.keys(COLOURS)} chosen={colours} onChange={setColours} colours addLabel="Another colour" />
          <Chips legend="Sizes (optional)" choices={ACCESSORY_SIZES} chosen={sizes} onChange={setSizes} addLabel="Another size" />
        </>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Stock for each new option" type="number" min={0} value={stock} onChange={(e) => setStock(e.target.value)} />
        <TextField label="Price difference (KES)" type="number" value={change} onChange={(e) => setChange(e.target.value)} hint={`0 keeps the base price of ${kes(product.price)}. You can change any price in the table afterwards.`} />
      </div>
      <FormProblem message={problem} />
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={create} disabled={pending || fresh.length === 0}>
          {pending ? "Creating…" : fresh.length === 0 ? "All these options exist" : `Create ${fresh.length} ${fresh.length === 1 ? "option" : "options"}`}
        </Button>
        <p className="text-[13px] text-muted" aria-live="polite">
          {sizes.length || 1} × {colours.length || 1} = {combos.length} {combos.length === 1 ? "combination" : "combinations"}
          {combos.length !== fresh.length && `, ${combos.length - fresh.length} already made`}
        </p>
      </div>
    </div>
  );
}

/** One option: change its stock or price in place. */
function OptionRow({ product, variant, reload }: { product: Product; variant: Variant; reload: () => void }) {
  const [stock, setStock] = useState(String(variant.stock));
  const [price, setPrice] = useState(String(product.price + variant.price_change));
  const [pending, setPending] = useState(false);
  const changed = stock !== String(variant.stock) || price !== String(product.price + variant.price_change);

  const save = async () => {
    const [count, cost] = [Number(stock), Number(price)];
    if (!Number.isInteger(count) || count < 0 || !Number.isInteger(cost) || cost < 1) {
      toast({ tone: "error", title: "Use whole numbers", body: "Stock cannot be negative and the price must be at least KES 1." });
      return;
    }
    setPending(true);
    const label = variantLabel(variant) || "Standard";
    let error: string | null = null;
    if (count !== variant.stock) {
      error = (await call("adjust_stock", { p_variant: variant.id, p_change: count - variant.stock, p_reason: "Stock count in product editor" })).error;
    }
    if (!error && cost !== product.price + variant.price_change) {
      const result = await supabase.from("product_variants").update({ price_change: cost - product.price }).eq("id", variant.id);
      error = result.error ? FAILED : null;
    }
    setPending(false);
    toast(error ? { tone: "error", title: `${label} not saved`, body: error } : { tone: "success", title: `${label} saved`, body: `${count} in stock at ${kes(cost)}.` });
    if (!error) reload();
  };

  return (
    <tr className={`border-t border-line ${variant.active ? "" : "bg-mist/60 text-muted"}`}>
      <td className="px-3 py-2">
        <span className="flex items-center gap-2 font-semibold">
          {variant.colour && <Swatch colour={variant.colour} />}
          {variant.colour ?? (variant.size ? "" : "Standard")}
        </span>
      </td>
      <td className="px-3 py-2 font-semibold">{variant.size ?? "—"}</td>
      <td className="px-3 py-2 text-xs text-muted">{variant.sku}</td>
      <td className="px-3 py-2">
        <label className="sr-only" htmlFor={`price-${variant.id}`}>Price of {variantLabel(variant) || "standard option"}</label>
        <input id={`price-${variant.id}`} type="number" min={1} value={price} onChange={(e) => setPrice(e.target.value)} className="min-h-9 w-24 rounded-[5px] border border-line px-2 text-right text-sm" />
      </td>
      <td className="px-3 py-2">
        <label className="sr-only" htmlFor={`stock-${variant.id}`}>Stock of {variantLabel(variant) || "standard option"}</label>
        <input id={`stock-${variant.id}`} type="number" min={0} value={stock} onChange={(e) => setStock(e.target.value)} className={`min-h-9 w-20 rounded-[5px] border px-2 text-right text-sm ${Number(stock) === 0 ? "border-gold bg-soft-gold/40" : "border-line"}`} />
      </td>
      <td className="px-3 py-2">
        <div className="flex flex-wrap items-center gap-3">
          {changed && <Button variant="primary" onClick={save} disabled={pending}>{pending ? "Saving…" : "Save"}</Button>}
          <Button variant="text" onClick={async () => {
            const { error } = await supabase.from("product_variants").update({ active: !variant.active }).eq("id", variant.id);
            toast(error ? { tone: "error", title: "Not changed" } : { tone: "success", title: variant.active ? "Taken off sale" : "Back on sale", body: variantLabel(variant) || undefined });
            reload();
          }}>{variant.active ? "Take off sale" : "Put on sale"}<span className="sr-only"> {variant.sku}</span></Button>
        </div>
      </td>
    </tr>
  );
}

function Variants({ product, reload }: { product: Product; reload: () => void }) {
  const total = product.variants.reduce((sum, { stock }) => sum + stock, 0);
  const empty = product.variants.filter(({ active, stock }) => active && stock === 0).length;
  // Grouped by colour, then smallest size first.
  const sizeOrder = sortSizes([...new Set(product.variants.map(({ size }) => size ?? ""))]);
  const rows = [...product.variants].sort((a, b) =>
    (a.colour ?? "").localeCompare(b.colour ?? "") || sizeOrder.indexOf(a.size ?? "") - sizeOrder.indexOf(b.size ?? ""),
  );
  return (
    <Panel title="3. Sizes, colours and stock">
      <OptionBuilder key={product.variants.length} product={product} reload={reload} />
      {rows.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold">{rows.length} {rows.length === 1 ? "option" : "options"} · {total} in stock</h3>
            {empty > 0 && <Badge tone="gold">{empty} out of stock</Badge>}
          </div>
          <div className="relative overflow-x-auto rounded-lg border border-line">
            <table className="w-full min-w-[640px] text-left text-sm">
              <caption className="sr-only">Options of {product.name}</caption>
              <thead className="bg-ivory text-xs text-muted">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Colour</th>
                  <th className="px-3 py-2.5 font-semibold">{product.category === "books" ? "Format" : "Size"}</th>
                  <th className="px-3 py-2.5 font-semibold">Code (SKU)</th>
                  <th className="px-3 py-2.5 font-semibold">Price (KES)</th>
                  <th className="px-3 py-2.5 font-semibold">In stock</th>
                  <th className="px-3 py-2.5"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((variant) => (
                  <OptionRow key={`${variant.id}:${variant.stock}:${variant.price_change}`} product={product} variant={variant} reload={reload} />
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted">Stock changes are recorded in the stock history. Orders adjust stock on their own.</p>
        </div>
      )}
    </Panel>
  );
}

/** A fresh editor for each product, so photos picked for one never carry over to the next. */
export default function ProductEditor() {
  const { id = "new" } = useParams();
  return <Editor key={id} id={id} />;
}

function Editor({ id }: { id: string }) {
  const navigate = useNavigate();
  usePageMeta("Edit product");
  const product = useLoad(`admin-product:${id}`, async () => ({ data: id === "new" ? null : await productBy("id", id) }));
  const [newPhotos, setNewPhotos] = useState<Chosen[]>([]);
  return (
    <Loaded state={product} what="this product">
      {({ data }) => (
        <>
          <WorkspaceHeading title={data ? data.name : "Add product"} intro={data ? "Add photos and options, then publish." : "Add the details and photos, then save. Sizes, colours and stock come next."} action={<ButtonLink to="/admin/shop/products" variant="outline">All products</ButtonLink>} />
          <Details key={`${data?.id}:${data?.variants.length}`} product={data} photos={newPhotos.map(({ file }) => file)} />
          {!data && <NewPhotos files={newPhotos} onChange={setNewPhotos} />}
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
