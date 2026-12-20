import { useSyncExternalStore } from "react";
import { type CartLine, MAX_QUANTITY } from "../../supabase/functions/pay/validate.ts";

/**
 * The cart holds only which item and how many. Names and prices are always read
 * from the catalogue, so a cart can never carry an old or altered price.
 */
const KEY = "grace-cart";
const MAX_LINES = 30;
let lines: CartLine[] = read();
const listeners = new Set<() => void>();

function read(): CartLine[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(value)
      ? value
          .filter(
            (line): line is CartLine =>
              typeof line?.variant_id === "string" &&
              Number.isInteger(line.quantity) &&
              line.quantity > 0,
          )
          .slice(0, MAX_LINES)
      : [];
  } catch {
    return [];
  }
}

function write(next: CartLine[]) {
  lines = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private browsing may refuse storage. The cart then lasts for this visit.
  }
  listeners.forEach((notify) => notify());
}

window.addEventListener("storage", (event) => {
  if (event.key !== KEY) return;
  lines = read();
  listeners.forEach((notify) => notify());
});

export const useCart = () =>
  useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    () => lines,
  );

export function addToCart(variant_id: string, quantity: number) {
  const current = lines.find((line) => line.variant_id === variant_id);
  if (current) setQuantity(variant_id, current.quantity + quantity);
  else if (lines.length < MAX_LINES) write([...lines, { variant_id, quantity }]);
}

export function setQuantity(variant_id: string, quantity: number) {
  write(
    quantity < 1
      ? lines.filter((line) => line.variant_id !== variant_id)
      : lines.map((line) =>
          line.variant_id === variant_id
            ? { variant_id, quantity: Math.min(quantity, MAX_QUANTITY) }
            : line,
        ),
  );
}

export const clearCart = () => write([]);
