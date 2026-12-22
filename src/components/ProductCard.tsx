import { ArrowRight } from "lucide-react";
import { kes } from "../lib/price";
import { CATEGORIES, inStock, priceRange, type ProductSummary, sortSizes } from "../lib/shop";
import { Swatch } from "./Swatch";
import { ProductImage } from "./ProductImage";
import { ShowMore } from "./ShowMore";
import { Badge } from "./ui/Badge";
import { ButtonLink } from "./ui/Button";
import { WishlistButton } from "./WishlistButton";

/** Colours as swatches and the size range, so shoppers see the choice at a glance. */
function Options({ product }: { product: ProductSummary }) {
  const live = product.variants.filter(({ active }) => active);
  const colours = [...new Set(live.map(({ colour }) => colour).filter((value): value is string => !!value))];
  const sizes = sortSizes([...new Set(live.map(({ size }) => size).filter((value): value is string => !!value))]);
  if (!colours.length && sizes.length < 2) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
      {colours.length > 0 && (
        <span className="flex items-center gap-1" aria-label={`Colours: ${colours.join(", ")}`}>
          {colours.slice(0, 6).map((colour) => <Swatch key={colour} colour={colour} size={14} />)}
          {colours.length > 6 && <span>+{colours.length - 6}</span>}
        </span>
      )}
      {sizes.length > 1 && <span>{product.category === "books" ? `${sizes.length} formats` : `${sizes[0]}–${sizes.at(-1)}`}</span>}
    </div>
  );
}

export function ProductCard({ product }: { product: ProductSummary }) {
  const { from, varies } = priceRange(product);
  return (
    <article className="flex flex-col overflow-hidden rounded-lg border border-line bg-white">
      <ProductImage image={product.images[0]} category={product.category} />
      <div className="flex flex-1 flex-col gap-1.5 p-[18px]">
        <p className="label-caps text-muted">{CATEGORIES[product.category]}{product.subcategory && ` · ${product.subcategory}`}</p>
        <h3 className="font-serif text-[23px] leading-[26px]">{product.name}</h3>
        <p className="text-[15px] font-semibold">
          {varies && "From "}
          {kes(from)}
        </p>
        {product.author && <p className="text-[13px] text-muted">{product.author}</p>}
        <Options product={product} />
        {!inStock(product) && (
          <div>
            <Badge>Out of stock</Badge>
          </div>
        )}
        <div className="mt-auto flex items-center justify-between pt-1">
          <ButtonLink to={`/shop/product/${product.slug}`} variant="text" icon={ArrowRight}>
            View product<span className="sr-only">: {product.name}</span>
          </ButtonLink>
          <WishlistButton productId={product.id} name={product.name} />
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: ProductSummary[] }) {
  return (
    <ShowMore items={products}>
      {(shown) => (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </ShowMore>
  );
}
