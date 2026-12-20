import { Mail, MapPin, Phone } from "lucide-react";
import { Card, CardGrid } from "../components/ui/Card";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { usePageMeta } from "../hooks/usePageMeta";
import { CONTACT, telHref } from "../lib/siteContent";

const directions = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `Grace Arena Ministries, ${CONTACT.address}`,
)}`;

export default function Contact() {
  usePageMeta("Contact", "Call, email or visit Grace Arena Ministries in Nairobi, Kenya.");
  return (
    <>
      <PageHeader
        eyebrow="Get in touch"
        title="We’d love to hear from you."
        intro={`Find us on ${CONTACT.address}.`}
      />
      <Section>
        <CardGrid>
          <Card
            icon={Phone}
            title="Call the ministry"
            action={{ label: "Call now", to: telHref(CONTACT.phone) }}
          >
            {CONTACT.phone}
          </Card>
          <Card
            icon={Mail}
            title="Email"
            action={{ label: "Send an email", to: `mailto:${CONTACT.email}` }}
          >
            <span className="break-all">{CONTACT.email}</span>
          </Card>
          <Card
            icon={MapPin}
            title="Visit in person"
            action={{ label: "Get directions", to: directions }}
          >
            Check service times before you travel.
          </Card>
        </CardGrid>
      </Section>
    </>
  );
}
