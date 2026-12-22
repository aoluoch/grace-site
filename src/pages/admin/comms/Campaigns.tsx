import { Lock } from "lucide-react";
import { useState } from "react";
import { Loaded, WorkspaceHeading } from "../../../components/Workspace";
import { StatusBadge } from "../../../components/ui/Badge";
import { ButtonLink } from "../../../components/ui/Button";
import { Options, SelectField, TextField } from "../../../components/ui/Field";
import { Notice } from "../../../components/ui/Notice";
import { Table } from "../../../components/ui/Table";
import { useLoad } from "../../../hooks/useLoad";
import { usePageMeta } from "../../../hooks/usePageMeta";
import { eventTime, shortDate } from "../../../lib/events";
import { AUDIENCES, type Campaign } from "../../../lib/messages";
import { allRows } from "../../../lib/records";
import { supabase } from "../../../lib/supabase";

const STATUSES = { draft: "Draft", scheduled: "Scheduled", sending: "Sending", sent: "Sent" };

type Row = Pick<Campaign, "id" | "name" | "audience" | "status" | "send_at" | "sent_at">;

const when = (row: Row) => {
  const at = row.sent_at ?? row.send_at;
  return at ? `${shortDate(new Date(at))}, ${eventTime(new Date(at))}` : "—";
};

export default function Campaigns() {
  usePageMeta("Communications");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const campaigns = useLoad("campaigns", () =>
    allRows<Row>((from, to) => supabase.from("campaigns").select("id, name, audience, status, send_at, sent_at").order("created_at", { ascending: false }).order("id").range(from, to)),
  );
  return (
    <>
      <WorkspaceHeading
        title="Communications"
        intro="Create and send email announcements to people who agreed to receive them."
        action={<ButtonLink to="/admin/communications/new">New campaign</ButtonLink>}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Search campaigns" type="search" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
        <SelectField label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <Options values={STATUSES} />
        </SelectField>
      </div>
      <Loaded state={campaigns} what="campaigns">
        {(data) => (
          <Table
            caption="Campaigns"
            rows={data.filter((row) => row.name.toLowerCase().includes(search.trim().toLowerCase()) && (!status || row.status === status))}
            rowKey={(row) => row.id}
            empty="No campaigns yet."
            columns={[
              { label: "Campaign", cell: (row) => row.name },
              { label: "Audience", cell: (row) => AUDIENCES[row.audience] },
              { label: "When", cell: when },
              { label: "Status", cell: (row) => <StatusBadge status={row.status} /> },
              {
                label: "",
                cell: (row) => (
                  <ButtonLink to={`/admin/communications/${row.id}`} variant="text">
                    {row.status === "draft" ? "Continue" : "View report"}<span className="sr-only">: {row.name}</span>
                  </ButtonLink>
                ),
              },
            ]}
          />
        )}
      </Loaded>
      <Notice icon={Lock} title="Only people who opted in">
        Only people who agreed to receive ministry emails are included, and anyone who unsubscribed is left out. Orders, bookings and prayer requests never sign anyone up.
      </Notice>
    </>
  );
}
