import { Info } from "lucide-react";
import { ContentError } from "../components/ContentError";
import { RichText } from "../components/RichText";
import { Notice } from "../components/ui/Notice";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { usePageMeta } from "../hooks/usePageMeta";
import { type AnnouncementItem, imageUrl, useContent } from "../lib/content";
import { parseDate, shortDate } from "../lib/events";
import { displayTitle } from "../lib/text";

function Announcement({ item }: { item: AnnouncementItem }) {
  const date = parseDate(item.date);
  const title = displayTitle(item.title);
  return (
    <article
      id={item.id}
      className="grid items-start gap-6 rounded-lg border border-line bg-white p-5 md:grid-cols-[1fr_280px] lg:p-6"
    >
      <div className="flex min-w-0 flex-col gap-3">
        <p className="label-caps text-muted">
          {[date && shortDate(date), item.category].filter(Boolean).join(" · ")}
        </p>
        <h2 className="font-serif text-[26px] leading-[1.15]">{title}</h2>
        <RichText document={item.body} />
      </div>
      {item.image && (
        <img
          src={imageUrl(item.image, 600)}
          alt={item.image.alt || `Poster for ${title}`}
          width={item.image.width}
          height={item.image.height}
          loading="lazy"
          className="h-auto w-full rounded-md"
        />
      )}
    </article>
  );
}

export default function Announcements() {
  usePageMeta("Announcements", "Recent updates from Grace Arena Ministries.");
  const { status, items } = useContent("announcements");
  return (
    <>
      <PageHeader
        eyebrow="Ministry updates"
        title="Announcements"
        intro="Find recent gatherings and updates shared by Grace Arena Ministries."
      />
      <Section>
        {status === "loading" && <p className="text-muted">Loading announcements…</p>}
        {status === "error" && <ContentError what="announcements" />}
        {status === "ready" && items.length === 0 && (
          <Notice icon={Info} title="There are no announcements right now." />
        )}
        {items.map((item) => (
          <Announcement key={item.id} item={item} />
        ))}
      </Section>
    </>
  );
}
