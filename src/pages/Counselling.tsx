import { Info, MapPin, Phone } from "lucide-react";
import { Card, CardGrid } from "../components/ui/Card";
import { Notice } from "../components/ui/Notice";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { usePageMeta } from "../hooks/usePageMeta";
import { CARE_PHONES, telHref } from "../lib/siteContent";

export default function Counselling() {
  usePageMeta("Counselling and professional help", "Reach the Grace Arena professional care team for confidential support.");
  return (
    <>
      <PageHeader
        eyebrow="Care & support"
        title="Reach out to our care team."
        intro="Grace Arena’s professional care team is here for confidential support. Call us, or speak with us after service."
      />
      <Section>
        <CardGrid>
          {CARE_PHONES.map((phone) => (
            <Card
              key={phone}
              icon={Phone}
              title={phone}
              action={{ label: "Call now", to: telHref(phone) }}
            >
              Professional care team
            </Card>
          ))}
          <Card icon={MapPin} title="Information Desk">
            Speak privately with our team after service.
          </Card>
        </CardGrid>
        <Notice icon={Info} title="This is not an emergency service.">
          If you or someone else is in immediate danger, contact local emergency services.
        </Notice>
      </Section>
    </>
  );
}
