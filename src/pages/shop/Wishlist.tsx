import { Heart } from "lucide-react";
import { Navigate } from "react-router-dom";
import { ContentError } from "../../components/ContentError";
import { ProductGrid } from "../../components/ProductCard";
import { ButtonLink } from "../../components/ui/Button";
import { Notice } from "../../components/ui/Notice";
import { PageHeader } from "../../components/ui/PageHeader";
import { Section } from "../../components/ui/Section";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { allRows } from "../../lib/records";
import { useSession } from "../../lib/session";
import { type ProductSummary, SUMMARY_COLUMNS, tidy } from "../../lib/shop";
import { supabase } from "../../lib/supabase";

export default function Wishlist() {
  usePageMeta("Your wishlist");
  const { status, session } = useSession();
  const saved = useLoad(`wishlist:${session?.user.id ?? ""}`, async () =>
    session
      ? (
          await allRows<{ product: ProductSummary | null }>((from, to) =>
            supabase.from("wishlist").select(`product:products(${SUMMARY_COLUMNS})`).order("created_at", { ascending: false }).order("product_id").range(from, to),
          )
        ).flatMap(({ product }) => (product?.published ? [tidy(product)] : []))
      : [],
  );
  if (status === "out") return <Navigate to="/login?next=/wishlist" replace />;
  return (
    <>
      <PageHeader eyebrow="GAM Shop / Saved items" title="Your wishlist." intro="Saved products show today’s price and availability." />
      <Section>
        {(status === "loading" || saved.status === "loading") && <p className="text-muted">Loading your wishlist…</p>}
        {saved.status === "error" && <ContentError what="your wishlist" />}
        {session && saved.data?.length === 0 && (
          <Notice icon={Heart} title="Nothing saved yet">Select the heart on a product to keep it here.</Notice>
        )}
        <ProductGrid products={saved.data ?? []} />
        <div className="flex flex-wrap gap-2">
          <ButtonLink to="/cart">View cart</ButtonLink>
          <ButtonLink to="/shop/catalogue" variant="outline">Continue shopping</ButtonLink>
        </div>
      </Section>
    </>
  );
}
