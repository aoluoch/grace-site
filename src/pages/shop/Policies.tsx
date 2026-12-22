import { Loaded } from "../../components/Workspace";
import { PageHeader } from "../../components/ui/PageHeader";
import { Section } from "../../components/ui/Section";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { kes } from "../../lib/price";
import { storeSettings } from "../../lib/shop";
import { CONTACT } from "../../lib/siteContent";

const prose = "max-w-3xl text-base leading-[26px] whitespace-pre-line text-muted";

/** Used until the store manager writes their own in Store settings. */
const DELIVERY = `We deliver within Kenya, to the address you give at checkout. The delivery cost is shown before you pay.

We prepare your order once your payment is confirmed. We email you when it is on its way, with a tracking number if there is one. If you gave the wrong address, call us as soon as you can.`;

const RETURNS = `If an item is damaged, wrong or missing, call ${CONTACT.phone} within 7 days of delivery and give your order number. We will agree with you how to put it right. Call the same number to ask about any other return.

To cancel an order, call us before it is sent. If you have already paid, we will refund you.

If an item sells out before we receive your payment, we will offer you a replacement or a refund.

Refunds go back to the card or M-Pesa number you paid with. They can take a few days to appear.

This policy does not limit your rights under the Consumer Protection Act, 2012.`;

export default function Policies() {
  usePageMeta("Delivery and returns", "Delivery rates and the returns policy for the GAM Shop.");
  const settings = useLoad("store", storeSettings, { keep: true });
  return (
    <>
      <PageHeader eyebrow="GAM Shop" title="Delivery and returns" intro={`Questions? Call ${CONTACT.phone}.`} />
      <Loaded state={settings} what="the shop policies">
        {(data) => (
          <>
            <Section title="Delivery">
              <ul className="list-disc space-y-1 pl-5 text-base leading-[26px] text-muted">
                <li>Standard delivery: {kes(data.delivery_standard)}</li>
                {data.delivery_express !== null && <li>Express delivery: {kes(data.delivery_express)}</li>}
                {data.free_delivery_over !== null && <li>Free standard delivery for orders of {kes(data.free_delivery_over)} or more</li>}
              </ul>
              <p className={prose}>{data.delivery_policy.trim() || DELIVERY}</p>
            </Section>
            <Section tone="ivory" title="Returns and refunds">
              <p className={prose}>{data.returns_policy.trim() || RETURNS}</p>
            </Section>
          </>
        )}
      </Loaded>
    </>
  );
}
