import { Calendar, Share2 } from "lucide-react";
import { useState } from "react";
import { useParams } from "react-router-dom";
import { ContentError } from "../components/ContentError";
import { RichText } from "../components/RichText";
import { SystemState } from "../components/SystemState";
import { Button, ButtonLink } from "../components/ui/Button";
import { Notice } from "../components/ui/Notice";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { usePageMeta } from "../hooks/usePageMeta";
import { type EventItem, imageUrl, useContent } from "../lib/content";
import { eventTime, isPastEventDate, longDate, parseDate, shortDate } from "../lib/events";
import { displayTitle } from "../lib/text";

function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // The visitor closed the share sheet, or the browser refused.
    }
  };

  return (
    <Button variant="outline" onClick={share} icon={Share2}>
      <span aria-live="polite">{copied ? "Link copied" : "Share this event"}</span>
    </Button>
  );
}

function EventPage({ event }: { event: EventItem }) {
  const title = displayTitle(event.title);
  usePageMeta(title, event.summary);
  const date = parseDate(event.date);
  const past = isPastEventDate(date);
  return (
    <>
      <PageHeader
        eyebrow={`${past ? "Past event" : "Upcoming event"}${date ? ` / ${shortDate(date)}` : ""}`}
        title={title}
        intro={event.summary}
        image={event.image}
      />
      <Section>
        {date && (
          <Notice icon={Calendar} title={longDate(date)}>
            {past ? "This gathering has taken place." : `Starts at ${eventTime(date)}`}
          </Notice>
        )}
        <div className="flex flex-wrap gap-2">
          {!past && (
            <ButtonLink to={`/events/${event.id}/register`}>Register for this event</ButtonLink>
          )}
          <ShareButton title={title} />
          <ButtonLink to="/events" variant="outline">
            Back to events
          </ButtonLink>
        </div>
        <div className="grid items-start gap-8 lg:grid-cols-[1fr_400px] lg:gap-10">
          <RichText document={event.description} />
          {event.image && (
            <img
              src={imageUrl(event.image, 900)}
              alt={event.image.alt || `Poster for ${title}`}
              width={event.image.width}
              height={event.image.height}
              loading="lazy"
              className="h-auto w-full rounded-lg border border-line"
            />
          )}
        </div>
      </Section>
    </>
  );
}

export default function EventDetail() {
  const { eventId } = useParams<{ eventId: string }>();
  const { status, items } = useContent("events");

  if (status === "loading") return <div className="min-h-[60vh] bg-ivory" aria-busy="true" />;
  if (status === "error") {
    return (
      <Section>
        <ContentError what="this event" />
      </Section>
    );
  }
  const event = items.find((item) => item.id === eventId);
  return event ? <EventPage event={event} /> : <SystemState state="notFound" />;
}
