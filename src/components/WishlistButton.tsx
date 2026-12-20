import { Heart } from "lucide-react";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useLoad } from "../hooks/useLoad";
import { rows } from "../lib/records";
import { useSession } from "../lib/session";
import { supabase } from "../lib/supabase";

export function WishlistButton({ productId, name }: { productId: string; name: string }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { session } = useSession();
  const user = session?.user.id ?? "";
  const [busy, setBusy] = useState(false);
  const saved = useLoad(`wish:${user}:${productId}`, async () =>
    user
      ? (await rows<unknown[]>(supabase.from("wishlist").select("product_id").eq("product_id", productId))).length > 0
      : false,
  );

  const toggle = async () => {
    if (!user) return navigate(`/login?next=${encodeURIComponent(pathname)}`);
    setBusy(true);
    await (saved.data
      ? supabase.from("wishlist").delete().eq("product_id", productId)
      : supabase.from("wishlist").insert({ product_id: productId }));
    setBusy(false);
    saved.reload();
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={saved.data ?? false}
      aria-label={`Save ${name} to wishlist`}
      className="flex size-11 items-center justify-center rounded-[5px] hover:bg-mist"
    >
      <Heart size={20} strokeWidth={1.65} aria-hidden="true" className={saved.data ? "fill-wine text-wine" : ""} />
    </button>
  );
}
