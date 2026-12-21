import { useEffect, useRef } from "react";
import { supabase } from "../lib/supabase";

/**
 * Calls `onChange` soon after any product option's stock changes, so open
 * pages show what is really left. Pass a product id to hear only about it.
 * Realtime applies the same read rules as the shop, so visitors only hear
 * about published products.
 */
export function useLiveStock(onChange: () => void, productId?: string | null) {
  const latest = useRef(onChange);
  useEffect(() => {
    latest.current = onChange;
  });

  useEffect(() => {
    if (productId === null) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Several quick changes, such as a whole order, cause one refresh.
    const changed = () => {
      clearTimeout(timer);
      timer = setTimeout(() => latest.current(), 400);
    };
    const channel = supabase
      .channel(`stock:${productId ?? "all"}:${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "product_variants",
          ...(productId ? { filter: `product_id=eq.${productId}` } : {}),
        },
        changed,
      )
      .subscribe();
    return () => {
      clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [productId]);
}
