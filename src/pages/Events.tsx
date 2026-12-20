import { Calendar } from "lucide-react";
import { useState } from "react";
import { ContentError } from "../components/ContentError";
import { EventCard, EventCardSkeletons } from "../components/EventCard";
import { SelectField, TextField } from "../components/ui/Field";
import { Notice } from "../components/ui/Notice";
import { CardGrid } from "../components/ui/Card";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { usePageMeta } from "../hooks/usePageMeta";
import { useContent } from "../lib/content";
import { isPastEventDate, parseDate, sortEvents } from "../lib/events";

type Range = "all" | "upcoming" | "past";

export default function Events() {
  usePageMeta("Events", "Upcoming and past gatherings at Grace Arena Ministries.");
  const { status, items } = useContent("events");
  const [query, setQuery] = useState("");
  const [range, setRange] = useState<Range>("all");

  const search = query.trim().toLowerCase();
  const events = sortEvents(items).filter((event) => {
    const past = isPastEventDate(parseDate(event.date));
    return (
      (range === "all" || (range === "past") === past) &&
      `${event.title} ${event.summary}`.toLowerCase().includes(search)
    );
  });

  return (
    <>
      <PageHeader
        eyebrow="Events"
        title="Gather with Grace Arena."
        intro="Discover upcoming gatherings and revisit past events."
      />
      <Section>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            label="Search events"
            type="search"
            placeholder="Search by name"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <SelectField
            label="Date range"
            value={range}
            onChange={(event) => setRange(event.target.value as Range)}
          >
            <option value="all">All events</option>
            <option value="upcoming">Upcoming</option>
            <option value="past">Past</option>
          </SelectField>
        </div>
        {status === "error" && <ContentError what="events" />}
        {status === "ready" && events.length === 0 && (
          <Notice icon={Calendar} title="No events match.">
            Try a different name or date range.
          </Notice>
        )}
        <CardGrid>
          {status === "loading" ? (
            <EventCardSkeletons />
          ) : (
            events.map((event) => <EventCard key={event.id} event={event} />)
          )}
        </CardGrid>
      </Section>
    </>
  );
}
