import { ArrowRight } from "lucide-react";
import { kes } from "../lib/price";
import { CATEGORIES, inStock, priceRange, type Product } from "../lib/shop";
import { ProductImage } from "./ProductImage";
import { Badge } from "./ui/Badge";
import { ButtonLink } from "./ui/Button";
import { WishlistButton } from "./WishlistButton";

export function ProductCard({ product }: { product: Product }) {
  const { from, varies } = priceRange(product);
  return (
    <article className="flex flex-col overflow-hidden rounded-lg border border-line bg-white">
      <ProductImage image={product.images[0]} category={product.category} />
      <div className="flex flex-1 flex-col gap-1.5 p-[18px]">
        <p className="label-caps text-muted">{CATEGORIES[product.category]}</p>
        <h3 className="font-serif text-[23px] leading-[26px]">{product.name}</h3>
        <p className="text-[15px] font-semibold">
          {varies && "From "}
          {kes(from)}
        </p>
        {product.author && <p className="text-[13px] text-muted">{product.author}</p>}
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

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
