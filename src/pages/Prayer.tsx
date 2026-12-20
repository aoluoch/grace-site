import { Book, Calendar, Heart, Lock, User } from "lucide-react";
import portrait from "../assets/apostle-david-owusu.jpg";
import { ContentError } from "../components/ContentError";
import { Embed } from "../components/Embed";
import { RichText } from "../components/RichText";
import { Card, CardGrid } from "../components/ui/Card";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { usePageMeta } from "../hooks/usePageMeta";
import { useContent } from "../lib/content";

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
        intro="Let us pray with you. Share privately or find the right support for your next step."
        image={portrait}
        imageAlt="Apostle David Owusu preaching"
      />
      <Section>
        <CardGrid>
          <Card icon={Heart} title="Request prayer" action={{ label: "Start a request", to: "/prayer/request" }}>
            Share what’s on your heart privately with the prayer team.
          </Card>
          <Card icon={Calendar} title="Spiritual guidance" action={{ label: "Find an appointment", to: "/spiritual-guidance" }}>
            Book a personal appointment from available dates.
          </Card>
          <Card icon={User} title="Counselling" action={{ label: "Explore counselling", to: "/counselling" }}>
            Tell us what support you are looking for and how to reach you.
          </Card>
        </CardGrid>
        <CardGrid columns={2}>
          <Card icon={Book} title="Share a testimony" action={{ label: "Share your story", to: "/testimonies/share" }}>
            Submit a written testimony for review, or read the stories others have shared.
          </Card>
          <Card icon={Lock} title="Private tracking" action={{ label: "Open my account", to: "/account/prayer" }}>
            See your own requests and appointment updates.
          </Card>
        </CardGrid>
      </Section>
      <Declarations />
    </>
  );
}
