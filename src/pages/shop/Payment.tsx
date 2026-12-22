import { Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FUNDS } from "../../../supabase/functions/pay/validate.ts";
import { SuccessCard } from "../../components/SuccessCard";
import { ButtonLink } from "../../components/ui/Button";
import { Notice } from "../../components/ui/Notice";
import { PageHeader } from "../../components/ui/PageHeader";
import { Section } from "../../components/ui/Section";
import { usePageMeta } from "../../hooks/usePageMeta";
import { clearCart } from "../../lib/cart";
import { paymentStatus, type PaymentView } from "../../lib/pay";
import { kes } from "../../lib/price";
import { useSession } from "../../lib/session";
import { CONTACT } from "../../lib/siteContent";

/** Seconds before each check. Most payments are confirmed by the first few. */
const WAITS = [0, 2, 3, 4, 5, 6, 8, 10];

type Result = PaymentView | "unknown" | "waiting" | "slow";

/** Where Paystack sends people back. Only our server's answer is believed. */
export default function Payment() {
  usePageMeta("Payment");
  const [params] = useSearchParams();
  const reference = params.get("reference") ?? params.get("trxref") ?? "";
  const cancelled = params.get("cancelled") === "1";
  const member = useSession().status === "in";
  const [result, setResult] = useState<Result>("waiting");

  useEffect(() => {
    let active = true;
    const check = async () => {
      for (let turn = 0; active && turn < (cancelled ? 1 : WAITS.length); turn++) {
        if (turn > 0) await new Promise((resolve) => setTimeout(resolve, WAITS[turn] * 1000));
        try {
          const payment = reference ? await paymentStatus(reference, cancelled) : null;
          if (!active) return;
          if (!payment) return setResult("unknown");
          if (payment.status !== "pending" || cancelled) {
            if (payment.status === "paid" && payment.kind === "order") clearCart();
            return setResult(payment);
          }
        } catch {
          // A brief connection problem. The next check may work.
        }
      }
      if (active) setResult("slow");
    };
    void check();
    return () => {
      active = false;
    };
  }, [reference, cancelled]);

  if (typeof result === "object" && result.status === "paid") {
    return result.kind === "order" ? (
      <SuccessCard
        eyebrow="Checkout"
        title="Order confirmed"
        body={`We received ${kes(result.amount)} for ${(result.items ?? []).map(({ name, quantity }) => `${name} × ${quantity}`).join(", ")}. We’ve emailed your order confirmation, and we’ll email again when it’s on its way.`}
        action={member ? { label: "Track order", to: "/account/orders" } : { label: "Continue shopping", to: "/shop" }}
        reference={result.reference}
      />
    ) : (
      <SuccessCard
        eyebrow="Giving"
        title="Thank you for giving."
        body={`We received your gift of ${kes(result.amount)} to ${FUNDS[result.fund as keyof typeof FUNDS]}. We’ve emailed your receipt.`}
        action={member ? { label: "Giving history", to: "/account/giving" } : { label: "Back to giving", to: "/giving" }}
        reference={result.reference}
      />
    );
  }

  const gift = typeof result === "object" ? result.kind === "gift" : reference.startsWith("GFT");
  const back = gift ? { to: "/giving/online", label: "Return to giving" } : { to: "/cart", label: "Return to cart" };
  const view =
    result === "waiting"
      ? { title: "Confirming your payment.", intro: "This usually takes a few seconds. Please keep this page open." }
      : result === "slow"
        ? { title: "Still waiting for confirmation.", intro: "If you paid, we will record it as soon as Paystack confirms it. You do not need to pay again." }
        : result === "unknown"
          ? { title: "We can’t show this payment here.", intro: "It was started on another device or browser. Check your email for our confirmation, or your account." }
          : result.status === "review"
            ? { title: "Your payment needs a quick check.", intro: "We received a payment that does not match the amount due. Our team will look at it and contact you." }
            : result.status === "refunded"
              ? { title: "This payment was refunded.", intro: "The money is returned to the method you paid with." }
              : cancelled
                ? { title: "Payment was cancelled.", intro: "You have not been charged." }
                : { title: "Payment didn’t go through.", intro: "You have not been charged. You can try again when you are ready." };

  return (
    <>
      <PageHeader eyebrow={gift ? "Giving / Payment" : "Checkout / Payment"} title={view.title} intro={view.intro} />
      <Section>
        <div role="status" className="empty:hidden">
          {reference && result !== "waiting" && <Notice icon={Clock} title={`Reference: ${reference}`}>Quote this if you call {CONTACT.phone}.</Notice>}
        </div>
        {result !== "waiting" && (
          <div className="flex flex-wrap gap-2">
            <ButtonLink to={back.to}>{back.label}</ButtonLink>
            <ButtonLink to="/contact" variant="outline">Contact support</ButtonLink>
          </div>
        )}
      </Section>
    </>
  );
}
