import { ContentError } from "../components/ContentError";
import { RichText } from "../components/RichText";
import { Card, CardGrid } from "../components/ui/Card";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { usePageMeta } from "../hooks/usePageMeta";
import { useContent } from "../lib/content";
import { CONTACT } from "../lib/siteContent";

export default function Care() {
  usePageMeta("GAM Care", "The compassion arm of Grace Arena Ministries: outreach, food drives and support.");
  const { status, items } = useContent("care");
  const entry = items[0];
  return (
    <>
      <PageHeader
        eyebrow="GAM Care"
        title="Compassion in our community"
        intro="Grace Arena serves beyond the walls of the church through care, outreach and support."
        image={entry?.image}
        imagePending={status === "loading"}
      />
      <Section>
        <CardGrid columns={2}>
          <Card
            title="Food Drive"
            action={{ label: "Get involved", to: `mailto:${CONTACT.email}?subject=GAM%20Care` }}
          >
            Every second Sunday · community donations and support.
          </Card>
          <Card
            title="Professional Help"
            action={{ label: "About professional help", to: "/professional-help" }}
          >
            Confidential support from the professional care team.
          </Card>
        </CardGrid>
      </Section>
      <Section tone="ivory" eyebrow={entry?.summary} title={entry?.title ?? "GAM Care Food Drive"}>
        {status === "loading" && <p className="text-muted">Loading details…</p>}
        {status === "error" && <ContentError what="food drive details" />}
        <RichText document={entry?.description} />
      </Section>
      <Section title="Faith expressed through love">
        <CardGrid>
          <Card title="Feeding the hungry">
            Our monthly food drive provides essential supplies to families and individuals in
            need across the community.
          </Card>
          <Card title="Caring for the vulnerable">
            We reach out to widows, orphans, the elderly and the overlooked, offering practical
            support and the hope of Christ.
          </Card>
          <Card title="Compassion in action">
            GAM Care mobilises members to serve with their time and resources, turning faith
            into tangible love for our neighbours.
          </Card>
        </CardGrid>
      </Section>
    </>
  );
}
