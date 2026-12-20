import { ArrowRight, Info } from "lucide-react";
import { Link } from "react-router-dom";
import { MAX_QUANTITY } from "../../../supabase/functions/pay/validate.ts";
import { ContentError } from "../../components/ContentError";
import { OrderSummary } from "../../components/OrderSummary";
import { ProductImage } from "../../components/ProductImage";
import { Button, ButtonLink } from "../../components/ui/Button";
import { SelectField } from "../../components/ui/Field";
import { Notice } from "../../components/ui/Notice";
import { PageHeader } from "../../components/ui/PageHeader";
import { Section } from "../../components/ui/Section";
import { useCartItems } from "../../hooks/useCartItems";
import { usePageMeta } from "../../hooks/usePageMeta";
import { setQuantity } from "../../lib/cart";
import { kes } from "../../lib/price";
import { variantLabel } from "../../lib/shop";

export default function Cart() {
  usePageMeta("Your cart");
  const { status, items, missing, settings, subtotal, isEmpty } = useCartItems();

  if (isEmpty) {
    return (
      <>
        <PageHeader eyebrow="GAM Shop / Cart" title="Your cart is empty." intro="Browse the catalogue to find your next resource." />
        <Section>
          <div><ButtonLink to="/shop/catalogue">Explore the shop</ButtonLink></div>
        </Section>
      </>
    );
  }
  const blocked = items.some(({ problem }) => problem) || missing.length > 0;
  return (
    <>
      <PageHeader eyebrow="GAM Shop / Cart" title="Your shopping cart." intro="Review your items before checkout." />
      <Section>
        {status === "loading" && <p className="text-muted">Checking prices and stock…</p>}
        {status === "error" && <ContentError what="your cart" />}
        {missing.length > 0 && (
          <Notice icon={Info} title="Something in your cart is no longer sold">
            <button type="button" className="font-semibold text-navy underline underline-offset-4" onClick={() => missing.forEach(({ variant_id }) => setQuantity(variant_id, 0))}>
              Remove it and continue
            </button>
          </Notice>
        )}
        {settings && items.length > 0 && (
          <div className="grid items-start gap-5 lg:grid-cols-[1fr_340px]">
            <ul className="flex flex-col gap-4">
              {items.map(({ variant, product, price, quantity, problem }) => (
                <li key={variant.id} className="grid gap-4 rounded-lg border border-line p-4 sm:grid-cols-[150px_1fr]">
                  <ProductImage image={product.images[0]} category={product.category} className="aspect-square max-w-[150px] rounded-md" />
                  <div className="flex flex-col gap-2">
                    <h2 className="font-serif text-[23px] leading-[26px]">
                      <Link to={`/shop/product/${product.slug}`} className="underline-offset-4 hover:underline">{product.name}</Link>
                    </h2>
                    <p className="text-sm text-muted">{[variantLabel(variant), kes(price)].filter(Boolean).join(" · ")}</p>
                    <div className="max-w-40">
                      <SelectField label="Quantity" value={quantity} error={problem ?? undefined} onChange={(e) => setQuantity(variant.id, Number(e.target.value))}>
                        {Array.from({ length: Math.max(quantity, Math.min(variant.stock, MAX_QUANTITY)) }, (_, index) => (
                          <option key={index}>{index + 1}</option>
                        ))}
                      </SelectField>
                    </div>
                    <div>
                      <Button variant="text" onClick={() => setQuantity(variant.id, 0)}>Remove<span className="sr-only"> {product.name}</span></Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <OrderSummary subtotal={subtotal} method="standard" settings={settings}>
              {blocked ? (
                <p className="text-[13px] text-danger">Please fix the items above before you continue.</p>
              ) : (
                <div><ButtonLink to="/checkout" icon={ArrowRight}>Checkout</ButtonLink></div>
              )}
              <div><ButtonLink to="/shop/catalogue" variant="text">Continue shopping</ButtonLink></div>
            </OrderSummary>
          </div>
        )}
      </Section>
    </>
  );
}
