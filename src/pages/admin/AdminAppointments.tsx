import { type FormEvent, useState } from "react";
import { ConfirmButton } from "../../components/ConfirmButton";
import { FormProblem } from "../../components/Form";
import { Loaded, Panel, WorkspaceHeading } from "../../components/Workspace";
import { Badge, StatusBadge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Options, SelectField, TextField } from "../../components/ui/Field";
import { Table } from "../../components/ui/Table";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { eventTime, shortDate } from "../../lib/events";
import { type AppointmentRow, call, allRows, rows, SLOT_COLUMNS, type SlotRow } from "../../lib/records";
import { MODE_LABEL } from "../../lib/status";
import { readForm } from "../../lib/submit";
import { supabase } from "../../lib/supabase";

const when = (value: string) => {
  const date = new Date(value);
  return `${shortDate(date)}, ${eventTime(date)}`;
};

function AddSlots({ types, onAdded }: { types: { id: string; name: string }[]; onAdded: () => void }) {
  const [problem, setProblem] = useState<string | null>(null);

  const add = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = readForm(form);
    // Times are always the ministry's own, whatever the computer is set to.
    const first = new Date(`${values.date}T${values.time}:00+03:00`);
    const minutes = Number(values.minutes);
    const count = Number(values.count);
    if (Number.isNaN(first.getTime())) return setProblem("Choose a date and time.");
    if (first.getTime() < Date.now()) return setProblem("Choose a time in the future.");
    const slots = Array.from({ length: count }, (_, index) => {
      const start = first.getTime() + index * minutes * 60_000;
      return {
        type_id: values.type,
        mode: values.mode,
        capacity: Number(values.capacity),
        starts_at: new Date(start).toISOString(),
        ends_at: new Date(start + minutes * 60_000).toISOString(),
      };
    });
    const { error } = await supabase.from("appointment_slots").insert(slots);
    setProblem(
      error
        ? error.code === "23505"
          ? "One of those times already exists."
          : "We couldn’t add those times. Please try again."
        : null,
    );
    if (!error) {
      form.reset();
      onAdded();
    }
  };

  return (
    <Panel title="Add available times">
      <form onSubmit={add} className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SelectField label="Type" name="type"><Options values={Object.fromEntries(types.map(({ id, name }) => [id, name]))} /></SelectField>
          <SelectField label="Where" name="mode"><Options values={MODE_LABEL} /></SelectField>
          <TextField label="Date" name="date" type="date" required />
          <TextField label="First start time (EAT)" name="time" type="time" required />
          <SelectField label="Length" name="minutes" defaultValue="30"><Options values={{ "20": "20 minutes", "30": "30 minutes", "45": "45 minutes", "60": "1 hour" }} /></SelectField>
          <TextField label="Back-to-back times" name="count" type="number" min={1} max={24} defaultValue={1} required />
          <TextField label="People per time" name="capacity" type="number" min={1} max={50} defaultValue={1} required />
        </div>
        <FormProblem message={problem} />
        <div><Button type="submit">Add times</Button></div>
      </form>
    </Panel>
  );
}

function BookingDetails({ id }: { id: string }) {
  const [details, setDetails] = useState<Record<string, string | null> | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const open = async () => {
    const { data, error } = await call<Record<string, string | null> | null>("open_appointment", { p_id: id });
    if (data) setDetails(data);
    else setProblem(error ?? "Your role cannot open this.");
  };
  if (problem) return <span className="text-danger">{problem}</span>;
  if (!details) return <Button variant="text" onClick={open}>Show details</Button>;
  return (
    <span className="flex flex-col gap-0.5 py-2">
      <span className="font-semibold">{details.name}</span>
      <span>{details.phone} · {details.email}</span>
      <span>Prefers {details.contact}</span>
      {details.topic && <span className="whitespace-pre-line text-muted">{details.topic}</span>}
    </span>
  );
}

export default function AdminAppointments() {
  usePageMeta("Appointments");
  const state = useLoad("admin-appointments", async () => {
    const since = new Date(Date.now() - 86_400_000).toISOString();
    const [types, slots, bookings] = await Promise.all([
      rows<{ id: string; name: string }[]>(supabase.from("appointment_types").select("id, name").eq("active", true).order("name", { ascending: false })),
      allRows<SlotRow>((from, to) => supabase.from("appointment_slots").select(SLOT_COLUMNS).gte("starts_at", since).order("starts_at").order("id").range(from, to)),
      allRows<AppointmentRow>((from, to) =>
        supabase
          .from("appointments")
          .select("id, reference, status, slot:appointment_slots!inner(id, starts_at, mode, type:appointment_types(name))")
          .gte("slot.starts_at", new Date(Date.now() - 14 * 86_400_000).toISOString())
          .order("created_at", { ascending: false })
          .order("id")
          .range(from, to),
      ),
    ]);
    bookings.sort((a, b) => a.slot.starts_at.localeCompare(b.slot.starts_at));
    return { types, slots, bookings };
  });

  const setStatus = async (id: string, status: string) => {
    const { error } = await call("set_appointment_status", { p_id: id, p_status: status });
    if (!error) state.reload();
    return error;
  };

  return (
    <>
      <WorkspaceHeading title="Appointments" intro="Publish available times and manage bookings." />
      <Loaded state={state} what="appointments">
        {({ types, slots, bookings }) => (
          <>
            <AddSlots types={types} onAdded={state.reload} />
            <h2 className="text-lg font-semibold">Bookings</h2>
            <Table
              caption="Bookings"
              rows={bookings}
              rowKey={(row) => row.id}
              empty="There are no bookings yet."
              columns={[
                { label: "Reference", cell: (row) => row.reference },
                { label: "When", cell: (row) => when(row.slot.starts_at) },
                { label: "Type", cell: (row) => `${row.slot.type.name} · ${MODE_LABEL[row.slot.mode]}` },
                { label: "Details", cell: (row) => <BookingDetails id={row.id} /> },
                { label: "Status", cell: (row) => <StatusBadge status={row.status} /> },
                {
                  label: "",
                  cell: (row) =>
                    row.status === "confirmed" && (
                      <span className="flex flex-wrap gap-x-4">
                        <ConfirmButton label="Completed" title="Mark as completed?" confirmLabel="Mark completed" onConfirm={() => setStatus(row.id, "completed")}>
                          {row.reference} took place.
                        </ConfirmButton>
                        <ConfirmButton label="Missed" title="Mark as missed?" confirmLabel="Mark missed" onConfirm={() => setStatus(row.id, "missed")}>
                          The member did not attend {row.reference}.
                        </ConfirmButton>
                        <ConfirmButton label="Cancel" title="Cancel this booking?" confirmLabel="Cancel booking" onConfirm={() => setStatus(row.id, "cancelled")}>
                          The member will see in their account that the ministry cancelled it. Please also contact them.
                        </ConfirmButton>
                      </span>
                    ),
                },
              ]}
            />
            <h2 className="text-lg font-semibold">Available times</h2>
            <Table
              caption="Available times"
              rows={slots}
              rowKey={(row) => row.id}
              empty="No times have been added yet."
              columns={[
                { label: "When", cell: (row) => when(row.starts_at) },
                { label: "Type", cell: (row) => `${row.type.name} · ${MODE_LABEL[row.mode]}` },
                { label: "Booked", cell: (row) => `${row.booked} / ${row.capacity}` },
                {
                  label: "Status",
                  cell: (row) =>
                    row.status === "closed" ? <Badge>Closed</Badge> : row.booked >= row.capacity ? <Badge tone="gold">Full</Badge> : <Badge tone="green">Available</Badge>,
                },
                {
                  label: "",
                  cell: (row) => (
                    <Button
                      variant="text"
                      onClick={async () => {
                        await supabase.from("appointment_slots").update({ status: row.status === "open" ? "closed" : "open" }).eq("id", row.id);
                        state.reload();
                      }}
                    >
                      {row.status === "open" ? "Close" : "Reopen"}
                      <span className="sr-only"> {when(row.starts_at)}</span>
                    </Button>
                  ),
                },
              ]}
            />
          </>
        )}
      </Loaded>
    </>
  );
}
