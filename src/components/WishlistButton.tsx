import { Heart } from "lucide-react";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useLoad } from "../hooks/useLoad";
import { allRows } from "../lib/records";
import { useSession } from "../lib/session";
import { supabase } from "../lib/supabase";
import { toast } from "../lib/toast";

export function WishlistButton({ productId, name }: { productId: string; name: string }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { session } = useSession();
  const user = session?.user.id ?? "";
  const [busy, setBusy] = useState(false);
  // Every heart on the page shares this one list.
  const list = useLoad(`wish:${user}`, async () =>
    user
      ? (
          await allRows<{ product_id: string }>((from, to) =>
            supabase.from("wishlist").select("product_id").order("product_id").range(from, to),
          )
        ).map(({ product_id }) => product_id)
      : [],
  );
  const saved = list.data?.includes(productId) ?? false;

  const toggle = async () => {
    if (!user) {
      toast({ tone: "info", title: "Sign in to save items", body: "Your wishlist is kept with your account." });
      return navigate(`/login?next=${encodeURIComponent(pathname)}`);
    }
    setBusy(true);
    await (saved
      ? supabase.from("wishlist").delete().eq("product_id", productId)
      : supabase.from("wishlist").insert({ product_id: productId }));
    setBusy(false);
    toast({
      id: `wish-${productId}`,
      tone: "success",
      title: saved ? "Removed from your wishlist" : "Saved to your wishlist",
      body: name,
      action: saved ? undefined : { label: "View wishlist", onClick: () => navigate("/wishlist") },
    });
    list.reload();
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={saved}
      aria-label={`Save ${name} to wishlist`}
      className="flex size-11 items-center justify-center rounded-[5px] hover:bg-mist"
    >
      <Heart size={20} strokeWidth={1.65} aria-hidden="true" className={saved ? "fill-wine text-wine" : ""} />
    </button>
  );
}
