import { Book, Heart, MapPin } from "lucide-react";
import portrait from "../assets/apostle-david-owusu.jpg";
import { Card, CardGrid } from "../components/ui/Card";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { usePageMeta } from "../hooks/usePageMeta";
import { CONTACT } from "../lib/siteContent";

export default function About() {
  usePageMeta("About us", "Grace Arena is a Bible-centered, Christ-honoring, Spirit-empowered ministry in Nairobi, Kenya.");
  return (
    <>
      <PageHeader
        eyebrow="About Grace Arena"
        title="A ministry rooted in prayer."
        intro="A Bible-centered, Christ-honoring, Spirit-empowered ministry."
        image={portrait}
        imageAlt="Apostle David Owusu preaching"
      />
      <Section>
        <CardGrid>
          <Card
            icon={Book}
            title="Our story"
            action={{ label: "Meet our leader", to: "/leadership/apostle-david-owusu" }}
          >
            Grace Arena is led by Apostle David Owusu. Our mission is to raise a people of
            prayer, purpose, and power.
          </Card>
          <Card
            icon={Heart}
            title="Our beliefs"
            action={{ label: "Explore ministries", to: "/ministries" }}
          >
            We are connected by love, the Word, prayer, service, excellence and
            discipleship.
          </Card>
          <Card
            icon={MapPin}
            title="Visit in Nairobi"
            action={{ label: "See service information", to: "/locations" }}
          >
            {CONTACT.address}.
          </Card>
        </CardGrid>
      </Section>
    </>
  );
}
