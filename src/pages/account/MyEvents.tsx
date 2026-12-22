import { useState } from "react";
import { ConfirmButton } from "../../components/ConfirmButton";
import { Paged } from "../../components/Paged";
import { WorkspaceHeading } from "../../components/Workspace";
import { StatusBadge } from "../../components/ui/Badge";
import { ButtonLink } from "../../components/ui/Button";
import { Table } from "../../components/ui/Table";
import { usePaged } from "../../hooks/usePaged";
import { usePageMeta } from "../../hooks/usePageMeta";
import { myRequests } from "../../lib/account";
import type { RequestRow } from "../../lib/records";
import { parseDate, shortDate } from "../../lib/events";
import { call } from "../../lib/records";
import { displayTitle } from "../../lib/text";

export default function MyEvents() {
  usePageMeta("My events");
  const registrations = usePaged<RequestRow>("my-events", myRequests(["event"]), { size: 20 });
  const [openedAt] = useState(() => Date.now());
  return (
    <>
      <WorkspaceHeading
        serif
        title="My events"
        intro="Review your registrations and see upcoming gatherings."
        action={<ButtonLink to="/events">Browse events</ButtonLink>}
      />
      <Paged list={registrations} what="your registrations">
        {(data) => (
          <Table
            caption="Your event registrations"
            rows={data}
            rowKey={(row) => row.id}
            empty="You have not registered for an event yet."
            columns={[
              {
                label: "Event",
                cell: (row) => (
                  <ButtonLink to={`/events/${row.event_id}`} variant="text">{displayTitle(row.event_title ?? "")}</ButtonLink>
                ),
              },
              { label: "Date", cell: (row) => { const date = parseDate(row.event_date ?? ""); return date ? shortDate(date) : "—"; } },
              { label: "Places", cell: (row) => row.party_size },
              { label: "Reference", cell: (row) => row.reference },
              { label: "Status", cell: (row) => <StatusBadge status={row.status} /> },
              {
                label: "",
                cell: (row) =>
                  row.status === "confirmed" &&
                  (parseDate(row.event_date ?? "")?.getTime() ?? 0) > openedAt && (
                    <ConfirmButton
                      label="Cancel"
                      title="Cancel this registration?"
                      confirmLabel="Cancel registration"
                      onConfirm={async () => {
                        const { error } = await call("cancel_registration", { p_id: row.id });
                        if (!error) registrations.reload();
                        return error;
                      }}
                    >
                      This gives up all {row.party_size} of your reserved places.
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
