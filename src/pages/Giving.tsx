import { Heart } from "lucide-react";
import { Card, CardGrid } from "../components/ui/Card";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { usePageMeta } from "../hooks/usePageMeta";
import { GIVING, type GivingEntry } from "../lib/siteContent";

const reasons = [
  {
    title: "Tithes & offerings",
    body: "Honouring God with the firstfruits of our increase and sustaining the work and worship of the local church.",
  },
  {
    title: "Seed & partnership",
    body: "Sowing in faith into the vision of the house and partnering with the ministry entrusted to Apostle David Owusu.",
  },
  {
    title: "Missions & outreach",
    body: "Taking the gospel to the unreached and funding GAM Care and outreach that transforms communities.",
  },
];

function Entries({ entries }: { entries: GivingEntry[] }) {
  return (
    <dl className="flex flex-col">
      {entries.map(({ label, value }, index) => (
        <div
          key={`${label}-${index}`}
          className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-t border-line py-2.5"
        >
          <dt>{label}</dt>
          <dd className="font-semibold break-all text-navy">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function Giving() {
  usePageMeta("Giving", "Ways to give to Grace Arena Ministries.");
  return (
    <>
      <PageHeader
        eyebrow="Giving & partnership"
        title="Give with purpose."
        intro="Your generosity supports worship, discipleship and outreach."
      />
      <Section>
        <CardGrid>
          {reasons.map(({ title, body }) => (
            <Card
              key={title}
              icon={Heart}
              title={title}
              action={{ label: "See ways to give", to: "#how-to-give" }}
            >
              {body}
            </Card>
          ))}
        </CardGrid>
      </Section>
      <Section
        id="how-to-give"
        tone="ivory"
        eyebrow="How to give"
        title="Choose the option that suits you."
        intro="Thank you for your generosity."
      >
        <CardGrid>
          <Card title="Kenya, Africa & worldwide">
            <Entries entries={GIVING.sideEntries} />
          </Card>
          {GIVING.blocks.map(({ region, entries }) => (
            <Card key={region} title={region}>
              <Entries entries={entries} />
            </Card>
          ))}
        </CardGrid>
      </Section>
      <Section>
        <figure className="mx-auto max-w-3xl text-center">
          <blockquote className="font-serif text-2xl leading-snug lg:text-[32px]">
            “Each of you should give what you have decided in your heart to give, not
            reluctantly or under compulsion, for God loves a cheerful giver.”
          </blockquote>
          <figcaption className="label-caps mt-4 text-muted">2 Corinthians 9:7</figcaption>
        </figure>
      </Section>
    </>
  );
}
