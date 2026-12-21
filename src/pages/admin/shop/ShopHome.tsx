import { Info } from "lucide-react";
import { Loaded, WorkspaceHeading } from "../../../components/Workspace";
import { ButtonLink } from "../../../components/ui/Button";
import { Card, CardGrid } from "../../../components/ui/Card";
import { Notice } from "../../../components/ui/Notice";
import { useLoad } from "../../../hooks/useLoad";
import { usePageMeta } from "../../../hooks/usePageMeta";
import { rows } from "../../../lib/records";
import { storeSettings } from "../../../lib/shop";
import { supabase } from "../../../lib/supabase";

export default function ShopHome() {
  usePageMeta("GAM Shop");
  const shop = useLoad("admin-shop", async () => {
    const [orders, variants, reviews, settings] = await Promise.all([
      rows<{ status: string; needs_attention: boolean }[]>(supabase.from("orders").select("status, needs_attention").eq("payment_status", "paid").in("status", ["processing"]).limit(2000)),
      rows<{ stock: number; low_stock_at: number }[]>(supabase.from("product_variants").select("stock, low_stock_at").eq("active", true).limit(5000)),
      rows<unknown[]>(supabase.from("reviews").select("id").eq("status", "pending").limit(500)),
      storeSettings(),
    ]);
    const flagged = await rows<unknown[]>(supabase.from("orders").select("id").eq("needs_attention", true).limit(500));
    return {
      toSend: orders.length,
      flagged: flagged.length,
      low: variants.filter(({ stock, low_stock_at }) => stock <= low_stock_at).length,
      reviews: reviews.length,
      open: settings.shop_open,
    };
  });
  return (
    <>
      <WorkspaceHeading title="GAM Shop" intro="Manage the catalogue, orders, stock and reviews." action={<ButtonLink to="/admin/shop/products/new">Add product</ButtonLink>} />
      <div className="flex flex-wrap gap-2">
        {[["Products", "products"], ["Categories", "categories"], ["Stock", "stock"], ["Orders", "orders"], ["Reviews", "reviews"], ["Import products", "import"], ["Store settings", "settings"]].map(([label, to]) => (
          <ButtonLink key={to} to={`/admin/shop/${to}`} variant="outline">{label}</ButtonLink>
        ))}
      </div>
      <Loaded state={shop} what="the shop">
        {(data) => (
          <>
            {!data.open && (
              <Notice icon={Info} title="The shop is closed to orders">Customers can browse, but cannot check out. Open it in Store settings when you are ready.</Notice>
            )}
            <CardGrid>
              <Card title={`${data.toSend} to send`} action={{ label: "Open orders", to: "/admin/shop/orders?status=processing" }}>Paid orders that are waiting to be sent</Card>
              <Card title={`${data.flagged} need checking`} action={{ label: "Check orders", to: "/admin/shop/orders?attention=1" }}>Paid late, refunded, or paid the wrong amount</Card>
              <Card title={`${data.low} low on stock`} action={{ label: "View stock", to: "/admin/shop/stock?low=1" }}>Items at or below their warning level</Card>
              <Card title={`${data.reviews} new reviews`} action={{ label: "Review them", to: "/admin/shop/reviews" }}>Waiting for approval</Card>
            </CardGrid>
          </>
        )}
      </Loaded>
    </>
  );
}
