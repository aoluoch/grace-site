import { Loaded, WorkspaceHeading } from "../../components/Workspace";
import { ContentError } from "../../components/ContentError";
import { Badge } from "../../components/ui/Badge";
import { ButtonLink } from "../../components/ui/Button";
import { Table } from "../../components/ui/Table";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useContent } from "../../lib/content";
import { isPastEventDate, parseDate, shortDate, sortEvents } from "../../lib/events";
import { rows } from "../../lib/records";
import { supabase } from "../../lib/supabase";
import { displayTitle } from "../../lib/text";

export interface EventSettings {
  event_id: string;
  registration_open: boolean;
  capacity: number | null;
  registered: number;
}

export default function AdminEvents() {
  usePageMeta("Events and registrations");
  const events = useContent("events");
  const settings = useLoad("event-settings", () =>
    rows<EventSettings[]>(supabase.from("event_settings").select("event_id, registration_open, capacity, registered")),
  );
  return (
    <>
      <WorkspaceHeading
        title="Events and registrations"
        intro="Manage registration, capacity and attendance. Event details are edited in Contentful."
        action={<ButtonLink to="https://app.contentful.com/" variant="outline">Edit in Contentful</ButtonLink>}
      />
      {events.status === "error" && <ContentError what="events" />}
      <Loaded state={settings} what="registrations">
        {(data) => (
          <Table
            caption="Events"
            rows={sortEvents(events.items)}
            rowKey={(row) => row.id}
            empty={events.status === "loading" ? "Loading events…" : "There are no events in Contentful."}
            columns={[
              { label: "Event", cell: (row) => displayTitle(row.title) },
              { label: "Date", cell: (row) => { const date = parseDate(row.date); return date ? shortDate(date) : "—"; } },
              {
                label: "Places taken",
                cell: (row) => {
                  const found = data.find(({ event_id }) => event_id === row.id);
                  return `${found?.registered ?? 0}${found?.capacity ? ` / ${found.capacity}` : ""}`;
                },
              },
              {
                label: "Registration",
                cell: (row) => {
                  if (isPastEventDate(parseDate(row.date))) return <Badge>Past</Badge>;
                  const open = data.find(({ event_id }) => event_id === row.id)?.registration_open ?? true;
                  return <Badge tone={open ? "green" : "gold"}>{open ? "Open" : "Closed"}</Badge>;
                },
              },
              { label: "", cell: (row) => <ButtonLink to={`/admin/events/${row.id}`} variant="text">Manage<span className="sr-only"> {displayTitle(row.title)}</span></ButtonLink> },
            ]}
          />
        )}
      </Loaded>
    </>
  );
}
