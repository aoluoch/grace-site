import { FormattedText } from "../../components/FormattedText";
import { toPlainText } from "../../lib/richText";
import { Check, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { MAX_QUANTITY } from "../../../supabase/functions/pay/validate.ts";
import { ContentError } from "../../components/ContentError";
import { ProductGrid } from "../../components/ProductCard";
import { ProductImage } from "../../components/ProductImage";
import { Reviews } from "../../components/Reviews";
import { SystemState } from "../../components/SystemState";
import { Badge } from "../../components/ui/Badge";
import { Button, ButtonLink } from "../../components/ui/Button";
import { SelectField } from "../../components/ui/Field";
import { Notice } from "../../components/ui/Notice";
import { Section } from "../../components/ui/Section";
import { WishlistButton } from "../../components/WishlistButton";
import { useLiveStock } from "../../hooks/useLiveStock";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { addToCart } from "../../lib/cart";
import { kes } from "../../lib/price";
import { CATEGORIES, firstChoice, imageSrc, type Product, productBy, publishedProducts, sortSizes, withStock } from "../../lib/shop";
import { Swatch } from "../../components/Swatch";
import { toast } from "../../lib/toast";

const unique = (values: (string | null)[]) => [...new Set(values.filter((value) => value !== null))];

function Buy({ product }: { product: Product }) {
  const navigate = useNavigate();
  const variants = product.variants.filter(({ active }) => active);
  const colours = unique(variants.map(({ colour }) => colour));
  const sizes = sortSizes(unique(variants.map(({ size }) => size)));
  const first = firstChoice(variants);
  const [colour, setColour] = useState(first?.colour ?? null);
  const [size, setSize] = useState(first?.size ?? null);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const variant = variants.find((item) => item.colour === colour && item.size === size);
  const limit = Math.min(variant?.stock ?? 0, MAX_QUANTITY);
  const amount = Math.min(quantity, Math.max(limit, 1));
  const change = (update: () => void) => {
    update();
    setQuantity(1);
    setAdded(false);
  };

  const add = (then: "stay" | "cart") => {
    if (!variant) return;
    addToCart(variant.id, amount);
    if (then === "cart") navigate("/cart");
    else {
      setAdded(true);
      toast({
        id: "cart",
        tone: "success",
        title: "Added to your cart",
        body: `${product.name}${variant.size || variant.colour ? ` (${[variant.colour, variant.size].filter(Boolean).join(" / ")})` : ""} × ${amount}`,
        action: { label: "View cart", onClick: () => navigate("/cart") },
      });
    }
  };

  return (
    <div className="flex flex-col items-start gap-4">
      <p className="text-2xl font-semibold">{kes(product.price + (variant?.price_change ?? 0))}</p>
      {limit > 0 ? (
        <Badge tone={variant && variant.stock <= variant.low_stock_at ? "gold" : "green"}>
          {variant && variant.stock <= variant.low_stock_at ? `Only ${variant.stock} left` : "In stock"}
        </Badge>
      ) : (
        <Badge>{variant ? "Out of stock" : "Not made in this combination"}</Badge>
      )}
      {colours.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-[13px] font-semibold">
            Colour: <span className="font-normal text-muted">{colour}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {colours.map((value) => {
              const available = variants.some((item) => item.colour === value && item.stock > 0);
              return (
                <label
                  key={value}
                  title={value}
                  className={`flex min-h-11 items-center gap-2 rounded-full border-2 py-1 pr-3.5 pl-1.5 text-[13px] font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold ${
                    colour === value ? "border-navy" : "border-line hover:border-muted"
                  } ${available ? "" : "opacity-50"}`}
                >
                  <input
                    type="radio"
                    name="colour"
                    className="sr-only"
                    checked={colour === value}
                    onChange={() =>
                      change(() => {
                        setColour(value);
                        // Keeps the chosen size if it exists in the new colour; otherwise picks one in stock.
                        if (!variants.some((item) => item.colour === value && item.size === size && item.stock > 0)) {
                          const next = firstChoice(variants.filter((item) => item.colour === value && item.stock > 0));
                          if (next) setSize(next.size);
                        }
                      })
                    }
                  />
                  <Swatch colour={value} size={26} />
                  {value}
                  {!available && <span className="sr-only"> (out of stock)</span>}
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
      {sizes.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-[13px] font-semibold">{product.category === "books" ? "Format" : "Size"}</legend>
          <div className="flex flex-wrap gap-2">
            {sizes.map((value) => {
              const option = variants.find((item) => item.colour === colour && item.size === value);
              const available = (option?.stock ?? 0) > 0;
              return (
                <label
                  key={value}
                  className={`flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-[5px] border px-3.5 text-[13px] font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold ${
                    size === value ? "border-navy bg-navy text-white" : "border-line"
                  } ${available ? "" : "line-through opacity-50"}`}
                >
                  <input type="radio" name="size" className="sr-only" checked={size === value} onChange={() => change(() => setSize(value))} />
                  {value}
                  {!available && <span className="sr-only">{option ? " (out of stock)" : ` (not available in ${colour ?? "this option"})`}</span>}
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
      {limit > 0 && (
        <>
          <div className="w-full max-w-40">
            <SelectField label="Quantity" value={amount} onChange={(e) => setQuantity(Number(e.target.value))}>
              {Array.from({ length: limit }, (_, index) => <option key={index}>{index + 1}</option>)}
            </SelectField>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => add("stay")} icon={ShoppingBag}>Add to cart</Button>
            <Button onClick={() => add("cart")} variant="gold">Buy now</Button>
          </div>
        </>
      )}
      <div aria-live="polite" className="w-full empty:hidden">
        {added && (
          <Notice icon={Check} title="Added to your cart">
            <Link to="/cart" className="font-semibold text-navy underline underline-offset-4">View cart</Link>
          </Notice>
        )}
      </div>
    </div>
  );
}

function Detail({ product }: { product: Product }) {
  usePageMeta(product.name, toPlainText(product.description).slice(0, 155));
  const [selected, setSelected] = useState(0);
  const products = useLoad("products", publishedProducts, { keep: true });
  const related = (products.data ?? [])
    .filter(({ id }) => id !== product.id)
    .sort((a, b) => Number(b.category === product.category) - Number(a.category === product.category))
    .slice(0, 3);
  const image = product.images[selected];
  return (
    <>
      <section className="bg-ivory">
        <div className="container-page flex flex-col gap-6 py-8 lg:py-10">
          <nav aria-label="Breadcrumb" className="text-[13px] text-muted">
            <Link to="/shop" className="font-semibold text-navy underline-offset-4 hover:underline">GAM Shop</Link>
            {" / "}
            <Link to={`/shop/catalogue?category=${product.category}`} className="underline-offset-4 hover:underline">{CATEGORIES[product.category]}</Link>
            {product.subcategory && <>{" / "}<span>{product.subcategory}</span></>}
          </nav>
          <div className="grid items-start gap-7 lg:grid-cols-2 lg:gap-10">
            <div className="flex flex-col gap-3">
              <ProductImage image={image} category={product.category} className="aspect-square rounded-lg" />
              {product.images.length > 1 && (
                <ul className="flex flex-wrap gap-2">
                  {product.images.map((item, index) => (
                    <li key={item.id}>
                      <button type="button" onClick={() => setSelected(index)} aria-label={`Show photo ${index + 1}`} aria-pressed={index === selected} className={`size-16 overflow-hidden rounded-md border-2 ${index === selected ? "border-navy" : "border-line"}`}>
                        <img src={imageSrc(item.path)} alt="" className="size-full bg-white object-contain" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {image && <div><ButtonLink to={imageSrc(image.path)} variant="text">Open full-size photo</ButtonLink></div>}
            </div>
            <div className="flex flex-col gap-4">
              <div className="flex items-start justify-between gap-4">
                <h1 className="font-serif text-[34px] leading-[1.12] tracking-display lg:text-[42px]">{product.name}</h1>
                <WishlistButton productId={product.id} name={product.name} />
              </div>
              {product.author && <p className="text-base text-muted">{product.author}</p>}
              <Buy product={product} />
              {product.description && (
                <FormattedText text={product.description} className="border-t border-line pt-4 text-base leading-[26px] text-muted" />
              )}
              <div><ButtonLink to="/shop/policies" variant="text">Delivery and returns</ButtonLink></div>
            </div>
          </div>
        </div>
      </section>
      {related.length > 0 && (
        <Section eyebrow="Continue exploring" title="Related resources.">
          <ProductGrid products={related} />
        </Section>
      )}
      <Reviews productId={product.id} />
    </>
  );
}

export default function ProductPage() {
  const { slug = "" } = useParams();
  const { status, data, reload, update } = useLoad(`product:${slug}`, () => productBy("slug", slug), { keep: true });
  // What is left updates while the page is open, such as when someone else buys the last one.
  useLiveStock((row) => update((product) => product && withStock(product, row)), reload, data ? [data.id] : null);
  if (status === "loading") return <div className="min-h-[60vh] bg-ivory" aria-busy="true" />;
  if (status === "error") return <Section><ContentError what="this product" /></Section>;
  return data ? <Detail key={data.id} product={data} /> : <SystemState state="notFound" />;
}
