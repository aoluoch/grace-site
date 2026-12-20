export const kes = (amount: number) => `KES ${amount.toLocaleString("en-KE")}`;

export interface PricingSettings {
  delivery_standard: number;
  delivery_express: number | null;
  free_delivery_over: number | null;
  vat_rate: number;
  vat_included: boolean;
}

export type DeliveryMethod = "standard" | "express";

/**
 * Shows the customer what the server will charge. The server works this out
 * again from its own records, and its answer is the one that counts.
 */
export function quote(subtotal: number, method: DeliveryMethod, settings: PricingSettings) {
  const free = settings.free_delivery_over !== null && subtotal >= settings.free_delivery_over;
  const delivery =
    method === "express" && settings.delivery_express !== null
      ? settings.delivery_express
      : free
        ? 0
        : settings.delivery_standard;
  const rate = Number(settings.vat_rate);
  const vat = settings.vat_included
    ? Math.round((subtotal * rate) / (100 + rate))
    : Math.round((subtotal * rate) / 100);
  return { delivery, vat, total: subtotal + delivery + (settings.vat_included ? 0 : vat) };
}
