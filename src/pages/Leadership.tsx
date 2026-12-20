import portrait from "../assets/apostle-david-owusu.jpg";
import { Card } from "../components/ui/Card";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { usePageMeta } from "../hooks/usePageMeta";

export default function Leadership() {
  usePageMeta("Leadership", "Meet the leadership of Grace Arena Ministries.");
  return (
    <>
      <PageHeader
        eyebrow="About / Leadership"
        title="Ministry leadership"
        intro="Meet the people who lead Grace Arena Ministries."
        image={portrait}
        imageAlt="Apostle David Owusu preaching"
      />
      <Section>
        <Card
          title="Apostle David Owusu"
          action={{ label: "Read profile", to: "/leadership/apostle-david-owusu" }}
        >
          Founder of David Owusu Ministries and visionary behind Grace Arena Ministries.
        </Card>
      </Section>
    </>
  );
}
