import { Book, Calendar, Heart, Lock, User } from "lucide-react";
import portrait from "../assets/apostle-david-owusu.jpg";
import { Declarations } from "../components/Declarations";
import { Card, CardGrid } from "../components/ui/Card";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { usePageMeta } from "../hooks/usePageMeta";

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
          <Card icon={User} title="Professional help" action={{ label: "About professional help", to: "/professional-help" }}>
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
