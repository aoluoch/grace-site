import { Info } from "lucide-react";
import { ContentError } from "../../components/ContentError";
import { ProductGrid } from "../../components/ProductCard";
import { ButtonLink } from "../../components/ui/Button";
import { Card, CardGrid } from "../../components/ui/Card";
import { Notice } from "../../components/ui/Notice";
import { PageHeader } from "../../components/ui/PageHeader";
import { Section } from "../../components/ui/Section";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { kes } from "../../lib/price";
import { publishedProducts, storeSettings } from "../../lib/shop";
import { CONTACT } from "../../lib/siteContent";

export default function Shop() {
  usePageMeta("GAM Shop", "Christian books, ministry apparel and faith-inspired accessories from Grace Arena.");
  const products = useLoad("products", publishedProducts, { keep: true });
  const settings = useLoad("store", storeSettings, { keep: true });
  const featured = (products.data ?? []).slice(0, 6);
  return (
    <>
      <PageHeader
        eyebrow="Grace Arena Ministries / Shop"
        title="Resources for faith and everyday life."
        intro="Discover Christian books, ministry apparel and faith-inspired accessories."
      />
      <Section>
        <div className="flex flex-wrap gap-2">
          <ButtonLink to="/shop/catalogue">Browse catalogue</ButtonLink>
          <ButtonLink to="/wishlist" variant="outline">Wishlist</ButtonLink>
        </div>
        {products.status === "loading" && <p className="text-muted">Loading the shop…</p>}
        {products.status === "error" && <ContentError what="the shop" />}
        {products.data?.length === 0 && (
          <Notice icon={Info} title="Our new shop opens soon">
            To ask about a book or item now, call {CONTACT.phone}.
          </Notice>
        )}
        {featured.length > 0 && (
          <>
            <h2 className="font-serif text-[32px] leading-[1.12] tracking-display lg:text-[42px]">Discover the collection.</h2>
            <ProductGrid products={featured} />
          </>
        )}
      </Section>
      <Section tone="ivory">
        <CardGrid>
          <Card title="Delivery in Kenya" action={{ label: "Delivery and returns", to: "/shop/policies" }}>
            {settings.data
              ? `Standard delivery is ${kes(settings.data.delivery_standard)}${
                  settings.data.free_delivery_over ? `, and free for orders of ${kes(settings.data.free_delivery_over)} or more` : ""
                }.`
              : "See rates at checkout."}
          </Card>
          <Card title="Payment with Paystack">
            Pay securely on Paystack’s own page. We never see your card or M-Pesa PIN.
          </Card>
          <Card title="Shop support" action={{ label: "Contact support", to: "/contact" }}>
            Contact the ministry for help with your order.
          </Card>
        </CardGrid>
      </Section>
    </>
  );
}
