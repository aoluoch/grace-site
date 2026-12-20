import { type DeclarationItem, useContent } from "../lib/content";
import { ContentError } from "./ContentError";
import { Embed } from "./Embed";
import { RichText } from "./RichText";
import { Section } from "./ui/Section";

function Column({ items, start }: { items: DeclarationItem[]; start: number }) {
  return (
    <ol start={start} className="flex flex-col gap-4">
      {items.map((item) => (
        <li key={item.id} className="flex items-start gap-4 rounded-lg border border-line bg-white p-5">
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-navy font-serif text-base text-white"
          >
            {item.number}
          </span>
          <RichText document={item.description} />
        </li>
      ))}
    </ol>
  );
}

function ColumnSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className="h-[120px] animate-pulse rounded-lg bg-mist" />
      ))}
    </div>
  );
}

/** The year's declarations, numbered down each side of the ministry's reel. */
export function Declarations() {
  const { status, items } = useContent("declarations");
  const half = Math.ceil(items.length / 2);
  const loading = status === "loading";
  return (
    <Section
      id="declarations"
      tone="ivory"
      eyebrow="Speak the Word"
      title="2026 Prophetic Declarations"
      intro="Speak these over your life in Jesus’ Name."
    >
      {status === "error" && <ContentError what="the declarations" />}
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_340px_1fr] lg:gap-6">
        {loading ? <ColumnSkeleton /> : <Column items={items.slice(0, half)} start={1} />}
        {/* On phones the reel follows the declarations, so the numbers run on. */}
        <div className="order-last overflow-hidden rounded-lg lg:sticky lg:top-24 lg:order-none">
          <Embed
            src="https://www.instagram.com/reel/DLTAiXvtv1G/embed"
            title="Watch the declaration reel"
            provider="Instagram"
            className="h-[600px]"
          />
        </div>
        {loading ? <ColumnSkeleton /> : <Column items={items.slice(half)} start={half + 1} />}
      </div>
    </Section>
  );
}
