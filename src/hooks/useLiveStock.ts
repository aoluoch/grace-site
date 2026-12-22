import { useEffect, useRef } from "react";
import type { Variant } from "../lib/shop";
import { supabase } from "../lib/supabase";

/** How long a hidden page stays connected. */
const HIDDEN_MS = 60_000;

/**
 * Keeps stock on an open page up to date. A change arrives with its new values,
 * so `onStock` can show it without loading anything: with many shoppers, one
 * order must not make every open page load the catalogue again.
 * `onListChange` is for options added or removed, which do need a refresh.
 *
 * `productIds` limits it to those products. Pass null to stay disconnected.
 * Realtime applies the same read rules as the shop, so visitors only hear
 * about published products.
 */
export function useLiveStock(
  onStock: (row: Variant) => void,
  onListChange: () => void,
  productIds?: string[] | null,
) {
  const latest = useRef({ onStock, onListChange });
  useEffect(() => {
    latest.current = { onStock, onListChange };
  });
  const scope = productIds === null ? null : [...new Set(productIds)].sort().join(",");

  useEffect(() => {
    if (scope === null) return;
    let refresh: ReturnType<typeof setTimeout> | undefined;
    let leave: ReturnType<typeof setTimeout> | undefined;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    const connect = () => {
      channel = supabase
        .channel(`stock:${crypto.randomUUID()}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "product_variants",
            ...(scope ? { filter: `product_id=in.(${scope})` } : {}),
          },
          (change) => {
            if (change.eventType === "UPDATE") return latest.current.onStock(change.new as Variant);
            // Spread out, so every open page does not ask at the same moment.
            clearTimeout(refresh);
            refresh = setTimeout(() => latest.current.onListChange(), 1000 + Math.random() * 4000);
          },
        )
        .subscribe();
    };
    const disconnect = () => {
      if (channel) void supabase.removeChannel(channel);
      channel = null;
    };
    // Forgotten tabs would otherwise hold a connection all day.
    const visibility = () => {
      clearTimeout(leave);
      if (document.hidden) leave = setTimeout(disconnect, HIDDEN_MS);
      else if (!channel) {
        connect();
        latest.current.onListChange();
      }
    };

    connect();
    document.addEventListener("visibilitychange", visibility);
    return () => {
      clearTimeout(refresh);
      clearTimeout(leave);
      document.removeEventListener("visibilitychange", visibility);
      disconnect();
    };
  }, [scope]);
}
