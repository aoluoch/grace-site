import { Card, CardGrid } from "../components/ui/Card";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { usePageMeta } from "../hooks/usePageMeta";

const stages = [
  {
    title: "Connect",
    tagline: "With God through worship, prayer and fellowship.",
    action: { label: "Plan a visit", to: "/locations" },
    body: "Everything at Grace Arena Ministries begins with connection. We help every person encounter the living God through heartfelt worship, fervent prayer and authentic fellowship. Whether you are new to faith or returning home, our Sunday services, prayer altars and small groups are doorways into a genuine relationship with God and a loving church family.",
    points: [
      "Weekly worship services and prayer meetings",
      "New Believers Classes to establish your foundation",
      "Small groups and fellowship for real community",
    ],
  },
  {
    title: "Grow",
    tagline: "In the knowledge of God’s Word.",
    action: { label: "Explore classes", to: "/membership" },
    body: "We are committed to raising mature, Spirit-filled believers who are rooted in Scripture. Through sound teaching, discipleship and the School of Prophets, we equip you to know God’s Word, discern His voice and walk in spiritual maturity. Growth is not accidental — it is the fruit of consistent feeding on the Word and surrender to the Holy Spirit.",
    points: [
      "Expository teaching and discipleship pathways",
      "School of Prophets and leadership development",
      "Membership classes that deepen your walk",
    ],
  },
  {
    title: "Serve",
    tagline: "With our lives, families and resources.",
    action: { label: "Explore ministries", to: "/ministries" },
    body: "Every believer is called and gifted to serve. At Grace Arena Ministries we help you discover your purpose and deploy your gifts — in the house of God, in your family and in the community. Through GAM Care and our outreach initiatives, service becomes a lifestyle of love that reflects the heart of Christ to a hurting world.",
    points: [
      "Ministry teams and volunteer opportunities",
      "GAM Care community and compassion outreach",
      "Stewardship of time, talent and resources",
    ],
  },
  {
    title: "Expand",
    tagline: "To the unreached in the nations of the world.",
    action: { label: "Giving and partnership", to: "/giving" },
    body: "The vision of Grace Arena Ministries reaches far beyond our walls. We are a sending church, carrying the gospel to the unreached and partnering with ministries across the nations. Through missions, media and the affiliated works of David Owusu Ministries, we labour to see the knowledge of God’s glory cover the earth.",
    points: [
      "Local and global missions and outreach",
      "Media and online ministry to the nations",
      "Church planting and ministry partnerships",
    ],
  },
];

export default function Roadmap() {
  usePageMeta("GAM Roadmap", "Connect, grow, serve and expand: the Grace Arena discipleship journey.");
  return (
    <>
      <PageHeader
        eyebrow="Ministry roadmap"
        title="Connect. Grow. Serve. Expand."
        intro="A pathway from worship and fellowship to serving and reaching others."
      />
      <Section>
        <CardGrid columns={2}>
          {stages.map(({ title, tagline, action }) => (
            <Card key={title} title={title} action={action}>
              {tagline}
            </Card>
          ))}
        </CardGrid>
      </Section>
      <Section tone="ivory" title="The four movements">
        <ol className="flex flex-col">
          {stages.map(({ title, body, points }, index) => (
            <li
              key={title}
              className="grid gap-4 border-t border-line py-8 lg:grid-cols-[220px_1fr_300px] lg:gap-10"
            >
              <h3 className="font-serif text-[26px] leading-tight">
                <span className="text-muted">0{index + 1}</span> {title}
              </h3>
              <p className="text-base leading-[26px] text-muted">{body}</p>
              <ul className="list-disc space-y-1 pl-5 text-sm leading-5 text-navy">
                {points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </Section>
    </>
  );
}
