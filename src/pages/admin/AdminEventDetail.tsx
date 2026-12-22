import { type FormEvent, useState } from "react";
import { useParams } from "react-router-dom";
import { FormProblem } from "../../components/Form";
import { Loaded, Panel, WorkspaceHeading } from "../../components/Workspace";
import { StatusBadge } from "../../components/ui/Badge";
import { Button, ButtonLink } from "../../components/ui/Button";
import { Checkbox, TextField } from "../../components/ui/Field";
import { Table } from "../../components/ui/Table";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useContent } from "../../lib/content";
import { longDate, parseDate } from "../../lib/events";
import { allRows, call, rows } from "../../lib/records";
import { readForm } from "../../lib/submit";
import { supabase } from "../../lib/supabase";
import { displayTitle } from "../../lib/text";
import type { EventSettings } from "./AdminEvents";

interface Attendee {
  id: string;
  reference: string;
  name: string | null;
  email: string | null;
  party_size: number;
  status: string;
}

export default function AdminEventDetail() {
  const { eventId = "" } = useParams();
  usePageMeta("Event registrations");
  const event = useContent("events").items.find(({ id }) => id === eventId);
  const date = parseDate(event?.date);
  const [problem, setProblem] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const state = useLoad(`admin-event:${eventId}`, async () => {
    const [settings, attendees] = await Promise.all([
      rows<EventSettings | null>(
        supabase.from("event_settings").select("event_id, registration_open, capacity, registered").eq("event_id", eventId).maybeSingle(),
      ),
      allRows<Attendee>((from, to) =>
        supabase.rpc("list_attendees", { p_event_id: eventId }).order("created_at", { ascending: false }).order("id").range(from, to),
      ),
    ]);
    return { settings, attendees };
  });

  const save = async (form: FormEvent<HTMLFormElement>, settings: EventSettings | null) => {
    form.preventDefault();
    const values = readForm(form.currentTarget);
    const capacity = values.capacity === "" ? null : Number(values.capacity);
    if (capacity !== null && (!Number.isInteger(capacity) || capacity < 1)) return setProblem("Enter a whole number, or leave it empty for no limit.");
    const change = { registration_open: values.open === true, capacity };
    const { error } = settings
      ? await supabase.from("event_settings").update(change).eq("event_id", eventId)
      : await supabase.from("event_settings").insert({ event_id: eventId, ...change });
    setProblem(error ? "We couldn’t save that. Please try again." : null);
    if (!error) state.reload();
  };

  const mark = async (id: string, status: string) => {
    const { error } = await call("update_request", { p_id: id, p_status: status, p_note: null, p_assign_to_me: false });
    setProblem(error);
    if (!error) state.reload();
  };

  return (
    <>
      <WorkspaceHeading
        title={event ? displayTitle(event.title) : "Event"}
        intro={date ? longDate(date) : "Registrations and attendance"}
        action={<ButtonLink to="/admin/events" variant="outline">All events</ButtonLink>}
      />
      <FormProblem message={problem} />
      <Loaded state={state} what="registrations">
        {({ settings, attendees }) => {
          const found = attendees.filter((row) =>
            `${row.name} ${row.email} ${row.reference}`.toLowerCase().includes(search.trim().toLowerCase()),
          );
          return (
            <>
              <Panel title="Registration settings">
                <form onSubmit={(form) => save(form, settings)} className="flex flex-col gap-4">
                  <TextField label="Places available" name="capacity" type="number" min={1} defaultValue={settings?.capacity ?? ""} hint={`Leave empty for no limit. ${settings?.registered ?? 0} taken so far.`} />
                  <Checkbox label="Accept registrations" name="open" defaultChecked={settings?.registration_open ?? true} />
                  <div><Button type="submit">Save settings</Button></div>
                </form>
              </Panel>
              <TextField label="Find an attendee" type="search" placeholder="Name, email or reference" value={search} onChange={(change) => setSearch(change.target.value)} />
              <Table
                caption="Attendees"
                rows={found}
                rowKey={(row) => row.id}
                empty="No registrations to show."
                columns={[
                  { label: "Reference", cell: (row) => row.reference },
                  { label: "Name", cell: (row) => row.name ?? "—" },
                  { label: "Email", cell: (row) => row.email ?? "—" },
                  { label: "Places", cell: (row) => row.party_size },
                  { label: "Status", cell: (row) => <StatusBadge status={row.status} /> },
                  {
                    label: "",
                    cell: (row) =>
                      row.status === "confirmed" ? (
                        <Button variant="text" onClick={() => mark(row.id, "attended")}>Check in<span className="sr-only"> {row.name}</span></Button>
                      ) : row.status === "attended" ? (
                        <Button variant="text" onClick={() => mark(row.id, "confirmed")}>Undo check-in</Button>
                      ) : null,
                  },
                ]}
              />
            </>
          );
        }}
      </Loaded>
    </>
  );
}
