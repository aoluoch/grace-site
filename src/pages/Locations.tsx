import { Book, Calendar, MapPin } from "lucide-react";
import { Card, CardGrid } from "../components/ui/Card";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { usePageMeta } from "../hooks/usePageMeta";
import { useContent } from "../lib/content";
import { CONTACT, GATHERINGS } from "../lib/siteContent";

export default function Locations() {
  usePageMeta("Services and locations", "Service times and directions for Grace Arena Ministries, Bungoma Road, Nairobi.");
  const { items } = useContent("hero");
  const kesha = items.find((item) => item.titleOne?.includes("Kesha"));
  return (
    <>
      <PageHeader
        eyebrow="Plan your visit"
        title="Worship with us in Nairobi."
        intro={`Grace Arena Ministries · ${CONTACT.address}.`}
        image={kesha?.image}
      />
      <Section>
        <CardGrid columns={2}>
          <Card
            icon={Calendar}
            title="Sunday services"
            action={{ label: "See announcements", to: "/announcements" }}
          >
            {GATHERINGS.sunday}
          </Card>
          <Card
            icon={Calendar}
            title="Weekly Kesha"
            action={{ label: "See events", to: "/events" }}
          >
            {GATHERINGS.kesha}
          </Card>
          <Card
            icon={Book}
            title="New Believers Class"
            action={{ label: "Discover the class", to: "/membership#new-believers" }}
          >
            {GATHERINGS.newBelievers}
          </Card>
          <Card
            icon={MapPin}
            title="Contact the ministry"
            action={{ label: "Contact and directions", to: "/contact" }}
          >
            {CONTACT.phone} · {CONTACT.email}
          </Card>
        </CardGrid>
      </Section>
    </>
  );
}
