import portrait from "../assets/apostle-david-owusu.jpg";
import { ContentError } from "../components/ContentError";
import { Embed } from "../components/Embed";
import { RichText } from "../components/RichText";
import { Card, CardGrid } from "../components/ui/Card";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { usePageMeta } from "../hooks/usePageMeta";
import { useContent } from "../lib/content";
import { youtubeEmbed } from "../lib/siteContent";

export default function ApostleDavid() {
  usePageMeta("Apostle David Owusu", "Founder of David Owusu Ministries and visionary behind Grace Arena Ministries.");
  const { status, items } = useContent("visionary");
  return (
    <>
      <PageHeader
        eyebrow="Ministry leadership"
        title="Meet Apostle David Owusu"
        intro="Founder of David Owusu Ministries and visionary behind Grace Arena Ministries."
        image={portrait}
        imageAlt="Apostle David Owusu preaching"
      />
      <Section>
        <CardGrid>
          <Card title="Leadership & ministry" action={{ label: "Watch a message", to: "/sermons" }}>
            Apostle David serves as President of the Grace Apostolic Network.
          </Card>
          <Card title="Books by Apostle David" action={{ label: "See the shop", to: "/shop" }}>
            The Prayer Mantle, Making Prophetic Decrees in Prayer, and more.
          </Card>
          <Card title="Grace Arena Kenya" action={{ label: "Visit the ministry", to: "/locations" }}>
            Find a place to connect, grow and serve.
          </Card>
        </CardGrid>
      </Section>
      <Section tone="ivory" title="His story">
        <div className="grid items-start gap-8 lg:grid-cols-[1fr_420px] lg:gap-10">
          {status === "loading" && <p className="text-muted">Loading profile…</p>}
          {status === "error" && <ContentError what="this profile" />}
          {status === "ready" && <RichText document={items[0]?.description} />}
          <Embed
            src={youtubeEmbed("X2pllMejoBw")}
            title="Official launch of Grace Arena Ministries"
            provider="YouTube"
          />
        </div>
      </Section>
    </>
  );
}
