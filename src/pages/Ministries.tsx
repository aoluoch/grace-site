import { ContentError } from "../components/ContentError";
import { RichText } from "../components/RichText";
import { Card, CardGrid } from "../components/ui/Card";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { usePageMeta } from "../hooks/usePageMeta";
import { useContent } from "../lib/content";
import { CONTACT } from "../lib/siteContent";
import { displayTitle } from "../lib/text";

/** Programmes the ministry publishes in Contentful. */
function Programmes() {
  const { status, items } = useContent("hero");
  // The welcome entry introduces the whole ministry and is not a programme.
  const programmes = items.filter((item) => item.titleTwo);
  return (
    <Section tone="ivory" eyebrow="Happening now" title="Current programmes">
      {status === "loading" && <p className="text-muted">Loading programmes…</p>}
      {status === "error" && <ContentError what="current programmes" />}
      <CardGrid columns={2}>
        {programmes.map((item) => (
          <Card key={item.id} title={displayTitle(item.titleOne)}>
            <RichText document={item.description} />
          </Card>
        ))}
      </CardGrid>
    </Section>
  );
}

export default function Ministries() {
  usePageMeta("Ministries", "Explore the ministry roadmap, community groups and opportunities to serve.");
  const { status, items } = useContent("care");
  return (
    <>
      <PageHeader
        eyebrow="Connect / Grow / Serve / Expand"
        title="Find your place at Grace Arena."
        intro="Explore the ministry roadmap, community groups and opportunities to serve."
        image={items[0]?.image}
        imagePending={status === "loading"}
      />
      <Section>
        <CardGrid>
          <Card title="GAM Care" action={{ label: "Explore GAM Care", to: "/care" }}>
            Outreach and practical compassion. The Food Drive is held every second Sunday.
          </Card>
          <Card
            title="Membership & discipleship"
            action={{ label: "Explore membership", to: "/membership" }}
          >
            Grow through the ministry’s membership classes.
          </Card>
          <Card
            title="Cell groups and volunteers"
            action={{
              label: "Express interest",
              to: `mailto:${CONTACT.email}?subject=Cell%20groups%20and%20volunteering`,
            }}
          >
            Find ways to serve or connect with a group.
          </Card>
          <Card title="The GAM Roadmap" action={{ label: "See the roadmap", to: "/roadmap" }}>
            Connect, grow, serve and expand: the four movements of our discipleship journey.
          </Card>
          <Card
            title="Professional help"
            action={{ label: "Reach the care team", to: "/counselling" }}
          >
            Confidential support from the professional care team.
          </Card>
        </CardGrid>
      </Section>
      <Programmes />
    </>
  );
}
