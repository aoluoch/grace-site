import { Calendar } from "lucide-react";
import { useParams } from "react-router-dom";
import { MAX_EXTRA_ATTENDEES } from "../../../supabase/functions/submit/options.ts";
import { ContentError } from "../../components/ContentError";
import { FormPage } from "../../components/Form";
import { SystemState } from "../../components/SystemState";
import { ButtonLink } from "../../components/ui/Button";
import { Checkbox, SelectField, TextField } from "../../components/ui/Field";
import { Notice } from "../../components/ui/Notice";
import { PageHeader } from "../../components/ui/PageHeader";
import { Section } from "../../components/ui/Section";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useContent } from "../../lib/content";
import { eventTime, isPastEventDate, longDate, parseDate } from "../../lib/events";
import { rows } from "../../lib/records";
import { supabase } from "../../lib/supabase";
import { displayTitle } from "../../lib/text";

interface Settings {
  registration_open: boolean;
  capacity: number | null;
  registered: number;
}

export default function EventRegistration() {
  const { eventId = "" } = useParams();
  usePageMeta("Event registration");
  const { status, items } = useContent("events");
  const settings = useLoad(`event:${eventId}`, () =>
    rows<Settings | null>(
      supabase
        .from("event_settings")
        .select("registration_open, capacity, registered")
        .eq("event_id", eventId)
        .maybeSingle(),
    ),
  );

  if (status === "loading" || settings.status === "loading") {
    return <div className="min-h-[60vh] bg-ivory" aria-busy="true" />;
  }
  if (status === "error" || settings.status === "error") {
    return (
      <Section>
        <ContentError what="this event" />
      </Section>
    );
  }
  const event = items.find((item) => item.id === eventId);
  if (!event) return <SystemState state="notFound" />;

  const date = parseDate(event.date);
  const title = displayTitle(event.title);
  const left =
    settings.data?.capacity == null ? null : settings.data.capacity - settings.data.registered;
  const closed = isPastEventDate(date) || settings.data?.registration_open === false;

  if (closed || (left !== null && left <= 0)) {
    return (
      <>
        <PageHeader
          eyebrow="Events / Status"
          title={closed ? "Registration is closed." : "This event is fully booked"}
          intro={
            closed
              ? `${title} is no longer accepting registrations.`
              : `${title} cannot accept more registrations at the moment.`
          }
        />
        <Section>
          <div>
            <ButtonLink to="/events">Explore upcoming events</ButtonLink>
          </div>
        </Section>
      </>
    );
  }

  const choices = Math.min(MAX_EXTRA_ATTENDEES, left === null ? MAX_EXTRA_ATTENDEES : left - 1);
  return (
    <FormPage
      form="event"
      extra={{ event_id: event.id }}
      eyebrow={title}
      title="Event registration"
      intro="Tell us who is coming. Registration is free."
      submitLabel="Confirm registration"
      aside={
        date && (
          <Notice icon={Calendar} title={longDate(date)}>
            Starts at {eventTime(date)}
            {left !== null && left <= 20 && ` · ${left} places left`}
          </Notice>
        )
      }
      success={{
        eyebrow: "Events",
        title: "Registration confirmed",
        body: `Your place at ${title} is reserved. Please bring your reference.`,
        action: { label: "Open my events", to: "/account/events" },
      }}
    >
      {(field, member) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Full name" autoComplete="name" placeholder="Name of attendee" defaultValue={member?.name} {...field("name")} />
            <TextField label="Email" type="email" autoComplete="email" placeholder="name@example.com" defaultValue={member?.email} {...field("email")} />
          </div>
          <SelectField label="Additional attendees" defaultValue="0" {...field("extra_attendees")}>
            {Array.from({ length: choices + 1 }, (_, count) => (
              <option key={count} value={count}>{count === 0 ? "None" : count}</option>
            ))}
          </SelectField>
          <Checkbox label="I agree to be contacted about this event." {...field("consent")} />
        </>
      )}
    </FormPage>
  );
}
