import { Book, Calendar, Heart, User } from "lucide-react";
import portrait from "../assets/apostle-david-owusu.jpg";
import { ContentError } from "../components/ContentError";
import { Embed } from "../components/Embed";
import { RichText } from "../components/RichText";
import { Card, CardGrid } from "../components/ui/Card";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { usePageMeta } from "../hooks/usePageMeta";
import { useContent } from "../lib/content";
import { CONTACT, telHref } from "../lib/siteContent";

function Declarations() {
  const { status, items } = useContent("declarations");
  return (
    <Section tone="ivory" eyebrow="Speak the Word" title="Declarations">
      {status === "loading" && <p className="text-muted">Loading declarations…</p>}
      {status === "error" && <ContentError what="the declarations" />}
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_380px] lg:gap-10">
        <ol className="flex flex-col">
          {items.map((item) => (
            <li key={item.id} className="flex gap-4 border-t border-line py-4">
              <span className="font-serif text-xl text-muted">{item.number}</span>
              <RichText document={item.description} />
            </li>
          ))}
        </ol>
        <Embed
          src="https://www.instagram.com/reel/DLTAiXvtv1G/embed"
          title="Watch the declaration reel"
          provider="Instagram"
          className="h-[620px]"
        />
      </div>
    </Section>
  );
}

export default function Prayer() {
  usePageMeta("Prayer Centre", "Ask for prayer, spiritual guidance or counselling from Grace Arena Ministries.");
  return (
    <>
      <PageHeader
        eyebrow="Prayer & spiritual care"
        title="You are not alone."
        intro="Let us pray with you. Call or write to us and find the right support for your next step."
        image={portrait}
        imageAlt="Apostle David Owusu preaching"
      />
      <Section>
        <CardGrid columns={2}>
          <Card
            icon={Heart}
            title="Request prayer"
            action={{ label: `Call ${CONTACT.phone}`, to: telHref(CONTACT.phone) }}
          >
            Tell the prayer team how they can pray with you.
          </Card>
          <div id="guidance" className="grid">
            <Card
              icon={Calendar}
              title="Spiritual guidance"
              action={{
                label: "Ask for an appointment",
                to: `mailto:${CONTACT.email}?subject=Spiritual%20guidance%20appointment`,
              }}
            >
              Arrange a personal appointment with the ministry.
            </Card>
          </div>
          <Card
            icon={User}
            title="Counselling"
            action={{ label: "Explore counselling", to: "/counselling" }}
          >
            Reach the professional care team for confidential support.
          </Card>
          <div id="testimony" className="grid">
            <Card
              icon={Book}
              title="Share a testimony"
              action={{
                label: "Share your story",
                to: `mailto:${CONTACT.email}?subject=My%20testimony`,
              }}
            >
              Tell us what God has done. Nothing is published without your permission.
            </Card>
          </div>
        </CardGrid>
      </Section>
      <Declarations />
    </>
  );
}
