import { Lock } from "lucide-react";
import { useState } from "react";
import { ConfirmButton } from "../../components/ConfirmButton";
import { Paged } from "../../components/Paged";
import { WorkspaceHeading } from "../../components/Workspace";
import { StatusBadge } from "../../components/ui/Badge";
import { ButtonLink } from "../../components/ui/Button";
import { Notice } from "../../components/ui/Notice";
import { Table } from "../../components/ui/Table";
import { usePaged } from "../../hooks/usePaged";
import { usePageMeta } from "../../hooks/usePageMeta";
import { myAppointments } from "../../lib/account";
import type { AppointmentRow } from "../../lib/records";
import { eventTime, shortDate } from "../../lib/events";
import { call } from "../../lib/records";
import { MODE_LABEL } from "../../lib/status";

export default function Appointments() {
  usePageMeta("My appointments");
  const appointments = usePaged<AppointmentRow>("my-appointments", myAppointments, { size: 20 });
  const [openedAt] = useState(() => Date.now());
  return (
    <>
      <WorkspaceHeading
        serif
        title="My appointments"
        intro="Manage your bookings. You can cancel until the appointment starts."
        action={<ButtonLink to="/spiritual-guidance">Find a time</ButtonLink>}
      />
      <Notice icon={Lock} title="Booking privacy">
        What you asked to discuss is never shown here or in notifications.
      </Notice>
      <Paged list={appointments} what="your appointments">
        {(data) => (
          <Table
            caption="Your appointments"
            rows={data}
            rowKey={(row) => row.id}
            empty="You have no appointments yet."
            columns={[
              { label: "Reference", cell: (row) => row.reference },
              {
                label: "Appointment",
                cell: ({ slot }) => {
                  const start = new Date(slot.starts_at);
                  return `${slot.type.name} · ${shortDate(start)}, ${eventTime(start)} · ${MODE_LABEL[slot.mode]}`;
                },
              },
              { label: "Status", cell: (row) => <StatusBadge status={row.status} /> },
              {
                label: "",
                cell: (row) =>
                  row.status === "confirmed" &&
                  new Date(row.slot.starts_at).getTime() > openedAt && (
                    <ConfirmButton
                      label="Cancel appointment"
                      title="Cancel this appointment?"
                      confirmLabel="Cancel appointment"
                      onConfirm={async () => {
                        const { error } = await call("cancel_appointment", { p_id: row.id });
                        if (!error) appointments.reload();
                        return error;
                      }}
                    >
                      This releases your time for someone else. If you need another appointment, you
                      can choose a new time.
                    </ConfirmButton>
                  ),
              },
            ]}
          />
        )}
      </Paged>
    </>
  );
}
