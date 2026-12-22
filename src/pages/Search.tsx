import { Info } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { Card, CardGrid } from "../components/ui/Card";
import { TextField } from "../components/ui/Field";
import { Notice } from "../components/ui/Notice";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { usePageMeta } from "../hooks/usePageMeta";
import { useLoad } from "../hooks/useLoad";
import { useContent } from "../lib/content";
import { allRows } from "../lib/records";
import type { Product } from "../lib/shop";
import { supabase } from "../lib/supabase";
import { displayTitle, plainText } from "../lib/text";
import { toPlainText } from "../lib/richText";

interface Result {
  title: string;
  kind: string;
  to: string;
  body: string;
  /** Extra words that should find this page. */
  terms?: string;
}

const pages: Result[] = [
  { title: "Prayer Centre", kind: "Page", to: "/prayer", body: "Ask for prayer or find support.", terms: "pray declarations testimony guidance" },
  { title: "Professional help", kind: "Page", to: "/professional-help", body: "Confidential counselling from the professional care team.", terms: "counseling counselling marriage grief anxiety youth support therapy" },
  { title: "Request counselling", kind: "Page", to: "/counselling", body: "Ask the care team to contact you.", terms: "counseling appointment care team" },
  { title: "Services and locations", kind: "Page", to: "/locations", body: "Service times and how to find us.", terms: "sunday kesha visit times address" },
  { title: "Contact", kind: "Page", to: "/contact", body: "Call, email or visit.", terms: "phone directions map" },
  { title: "About Grace Arena", kind: "Page", to: "/about", body: "A ministry rooted in prayer.", terms: "beliefs story values" },
  { title: "Apostle David Owusu", kind: "Page", to: "/leadership/apostle-david-owusu", body: "Meet our leader.", terms: "prophet visionary leadership books" },
  { title: "Ministries", kind: "Page", to: "/ministries", body: "Find your place to serve.", terms: "volunteer cell groups school of prophets" },
  { title: "Membership and classes", kind: "Page", to: "/membership", body: "Discipleship and new believers classes.", terms: "member zoom" },
  { title: "GAM Roadmap", kind: "Page", to: "/roadmap", body: "Connect, grow, serve, expand." },
  { title: "GAM Care", kind: "Page", to: "/care", body: "Food drive and outreach.", terms: "donate community" },
  { title: "Sermons", kind: "Page", to: "/sermons", body: "Watch recent messages.", terms: "video live youtube kesha" },
  { title: "2026 Prophetic Declarations", kind: "Page", to: "/prayer#declarations", body: "Speak these over your life in Jesus’ Name.", terms: "declare decree" },
  { title: "Request prayer", kind: "Page", to: "/prayer/request", body: "Send a private prayer request." },
  { title: "Book spiritual guidance", kind: "Page", to: "/spiritual-guidance", body: "Choose an appointment.", terms: "booking counselling meeting" },
  { title: "Testimonies", kind: "Page", to: "/testimonies", body: "Stories shared with permission.", terms: "testimony share" },
  { title: "Plan your visit", kind: "Page", to: "/visit", body: "Tell us you are coming." },
  { title: "Devotionals", kind: "Page", to: "/devotionals", body: "Published readings.", terms: "scripture" },
  { title: "Gallery", kind: "Page", to: "/gallery", body: "Photographs from our gatherings." },
  { title: "Watch live", kind: "Page", to: "/live", body: "Join us online.", terms: "stream youtube" },
  { title: "My account", kind: "Page", to: "/account", body: "Requests, appointments and events.", terms: "sign in login password" },
  { title: "Giving", kind: "Page", to: "/giving", body: "Ways to give.", terms: "tithe offering mpesa paybill paypal donate" },
  { title: "GAM Shop", kind: "Page", to: "/shop", body: "Books, apparel and accessories.", terms: "store" },
];

type Found = Pick<Product, "id" | "slug" | "name" | "author" | "category" | "subcategory" | "description">;
const searchable = () =>
  allRows<Found>((from, to) =>
    supabase.from("products").select("id, slug, name, author, category, subcategory, description").eq("published", true).order("name").order("id").range(from, to),
  );

export default function Search() {
  usePageMeta("Search");
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const events = useContent("events");
  const announcements = useContent("announcements");

  const products = useLoad("product-search", searchable, { keep: true });

  const results: Result[] = [
    ...pages,
    ...events.items.map((item) => ({
      title: displayTitle(item.title),
      kind: "Event",
      to: `/events/${item.id}`,
      body: item.summary ?? "",
    })),
    ...announcements.items.map((item) => ({
      title: displayTitle(item.title),
      kind: "Announcement",
      to: `/announcements#${item.id}`,
      body: item.category ?? "",
      terms: plainText(item.body),
    })),
    ...(products.data ?? []).map((item) => ({
      title: item.name,
      kind: "Shop",
      to: `/shop/product/${item.slug}`,
      body: item.author ?? "",
      terms: `${item.category} ${item.subcategory ?? ""} ${toPlainText(item.description)}`,
    })),
  ];
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = words.length
    ? results.filter(({ title, body, terms }) => {
        const text = `${title} ${body} ${terms ?? ""}`.toLowerCase();
        return words.every((word) => text.includes(word));
      })
    : [];

  return (
    <>
      <PageHeader
        eyebrow="Search Grace Arena"
        title="What are you looking for?"
        intro="Search ministry pages, events, announcements and the shop."
      />
      <Section>
        <TextField
          label="Search"
          type="search"
          placeholder="Try “prayer” or “service times”"
          value={query}
          onChange={(event) =>
            setParams(event.target.value ? { q: event.target.value } : {}, { replace: true })
          }
        />
        <p className="sr-only" role="status">
          {words.length > 0 && `${matches.length} results`}
        </p>
        {words.length > 0 && matches.length === 0 && (
          <Notice icon={Info} title={`Nothing found for “${query}”.`}>
            Try a shorter or different word.
          </Notice>
        )}
        <CardGrid>
          {matches.map(({ title, kind, to, body }) => (
            <Card key={to} title={title} action={{ label: "Open", to }}>
              {[kind, body].filter(Boolean).join(" · ")}
            </Card>
          ))}
        </CardGrid>
      </Section>
    </>
  );
}
