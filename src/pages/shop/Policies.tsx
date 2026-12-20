import { Loaded } from "../../components/Workspace";
import { PageHeader } from "../../components/ui/PageHeader";
import { Section } from "../../components/ui/Section";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { kes } from "../../lib/price";
import { storeSettings } from "../../lib/shop";
import { CONTACT } from "../../lib/siteContent";

const prose = "max-w-3xl text-base leading-[26px] whitespace-pre-line text-muted";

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
              {data.delivery_policy && <p className={prose}>{data.delivery_policy}</p>}
            </Section>
            <Section tone="ivory" title="Returns">
              <p className={prose}>{data.returns_policy || `To ask about a return, call ${CONTACT.phone} with your order number.`}</p>
            </Section>
          </>
        )}
      </Loaded>
    </>
  );
}
