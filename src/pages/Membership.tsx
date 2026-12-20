import { ContentError } from "../components/ContentError";
import { Embed } from "../components/Embed";
import { RichText } from "../components/RichText";
import { ButtonLink } from "../components/ui/Button";
import { Card, CardGrid } from "../components/ui/Card";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { usePageMeta } from "../hooks/usePageMeta";
import { useContent } from "../lib/content";
import { CONTACT, GATHERINGS } from "../lib/siteContent";

export default function Membership() {
  usePageMeta("Membership", "Membership, discipleship and new believers classes at Grace Arena Ministries.");
  const { status, items } = useContent("membership");
  const entry = items[0];
  return (
    <>
      <PageHeader
        eyebrow="Membership"
        title="Grow in grace and purpose."
        intro="Find a community where you can grow, serve and belong."
        image={entry?.image ?? (status === "loading" ? null : "/membership-poster.png")}
        imagePending={status === "loading"}
      />
      <Section>
        <CardGrid>
          <Card
            title="Membership application"
            action={{ label: "Start application", to: "/membership/apply" }}
          >
            Tell us how you would like to connect and choose your preferred location.
          </Card>
          <Card
            title="Membership & discipleship class"
            action={{ label: "See class details", to: "#classes" }}
          >
            {GATHERINGS.discipleship}
          </Card>
          <Card
            title="New Believers Class"
            action={{ label: "See the class", to: "#new-believers" }}
          >
            {GATHERINGS.newBelievers}
          </Card>
        </CardGrid>
      </Section>
      <Section id="classes" tone="ivory" title="Membership & discipleship classes">
        {status === "loading" && <p className="text-muted">Loading class details…</p>}
        {status === "error" && <ContentError what="class details" />}
        <RichText document={entry?.description} />
      </Section>
      <Section id="new-believers" eyebrow="New believers" title="Have you recently given your life to Christ?">
        <div className="grid items-start gap-8 lg:grid-cols-[1fr_340px] lg:gap-10">
          <div className="flex flex-col items-start gap-4 text-base leading-[26px] text-muted">
            <p>
              We’d love to help you grow in faith. Join our New Believers Class every Sunday
              from 12:15 to 1:15 PM EAT at the Youth Church, {CONTACT.address}.
            </p>
            <p>
              It is an opportunity to deepen your relationship with God, connect with fellow
              new believers, and become part of our community.
            </p>
            <ButtonLink to="tel:+254759212577">Call +254 759 212 577</ButtonLink>
          </div>
          <Embed
            src="https://www.tiktok.com/player/v1/7534202091783326982?description=0"
            title="Watch the New Believers Class post"
            provider="TikTok"
            className="h-[560px]"
          />
        </div>
      </Section>
    </>
  );
}
