import type { ReactNode } from "react";
import { type DeliveryMethod, kes, quote } from "../lib/price";
import type { StoreSettings } from "../lib/shop";

export function OrderSummary({
  subtotal,
  method,
  settings,
  children,
}: {
  subtotal: number;
  method: DeliveryMethod;
  settings: StoreSettings;
  children?: ReactNode;
}) {
  const { delivery, vat, total } = quote(subtotal, method, settings);
  const lines: [string, string][] = [
    ["Subtotal", kes(subtotal)],
    [`${method === "express" ? "Express" : "Standard"} delivery`, delivery === 0 ? "Free" : kes(delivery)],
    [settings.vat_included ? `VAT (${settings.vat_rate}%, included)` : `VAT (${settings.vat_rate}%)`, kes(vat)],
  ];
  return (
    <section className="flex flex-col gap-3 rounded-lg border border-line bg-ivory p-5">
      <h2 className="label-caps text-muted">Order summary</h2>
      <dl className="flex flex-col gap-2.5 text-sm">
        {lines.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-muted">{label}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-4 border-t border-line pt-3 text-base font-semibold">
          <dt>Total</dt>
          <dd>{kes(total)}</dd>
        </div>
      </dl>
      {children}
    </section>
  );
}
