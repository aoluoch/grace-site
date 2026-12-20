import { Heart } from "lucide-react";
import { Card, CardGrid } from "../components/ui/Card";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { useLoad } from "../hooks/useLoad";
import { usePageMeta } from "../hooks/usePageMeta";
import { storeSettings } from "../lib/shop";
import { GIVING, type GivingEntry } from "../lib/siteContent";

const reasons = [
  {
    fund: "tithes_offerings",
    title: "Tithes & offerings",
    body: "Honouring God with the firstfruits of our increase and sustaining the work and worship of the local church.",
  },
  {
    fund: "seed_partnership",
    title: "Seed & partnership",
    body: "Sowing in faith into the vision of the house and partnering with the ministry entrusted to Apostle David Owusu.",
  },
  {
    fund: "missions_outreach",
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
  const online = useLoad("store", storeSettings, { keep: true }).data?.giving_open ?? false;
  return (
    <>
      <PageHeader
        eyebrow="Giving & partnership"
        title="Give with purpose."
        intro="Your generosity supports worship, discipleship and outreach."
      />
      <Section>
        <CardGrid>
          {reasons.map(({ fund, title, body }) => (
            <Card
              key={title}
              icon={Heart}
              title={title}
              action={
                online
                  ? { label: "Choose amount", to: `/giving/online?fund=${fund}` }
                  : { label: "See ways to give", to: "#how-to-give" }
              }
            >
              {body}
            </Card>
          ))}
        </CardGrid>
      </Section>
      <Section
        id="how-to-give"
        tone="ivory"
        eyebrow={online ? "Other ways to give" : "How to give"}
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
