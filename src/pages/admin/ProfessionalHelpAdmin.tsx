import { Lock } from "lucide-react";
import { useState } from "react";
import { COUNSELLING_TYPES } from "../../../supabase/functions/submit/options.ts";
import { Loaded, WorkspaceHeading } from "../../components/Workspace";
import { StatusBadge } from "../../components/ui/Badge";
import { ButtonLink } from "../../components/ui/Button";
import { Card, CardGrid } from "../../components/ui/Card";
import { Options, SelectField } from "../../components/ui/Field";
import { Notice } from "../../components/ui/Notice";
import { Table } from "../../components/ui/Table";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { shortDate } from "../../lib/events";
import { REQUEST_COLUMNS, type RequestRow, rows } from "../../lib/records";
import { statusOf } from "../../lib/status";
import { supabase } from "../../lib/supabase";

const OPEN = ["received", "in_review", "follow_up"];
const STATUSES = ["received", "in_review", "follow_up", "completed", "declined"];

/** Counselling requests only, for the professional care team. */
export default function ProfessionalHelpAdmin() {
  usePageMeta("Professional help");
  const [status, setStatus] = useState("open");
  const [type, setType] = useState("");
  const requests = useLoad("care-requests", () =>
    rows<RequestRow[]>(
      supabase.from("requests").select(REQUEST_COLUMNS).eq("kind", "counselling").order("created_at", { ascending: false }).limit(500),
    ),
  );
  return (
    <>
      <WorkspaceHeading
        title="Professional help"
        intro="Counselling requests from the website. Contact details and messages open only inside each record."
        action={<ButtonLink to="/admin/appointments" variant="outline">Appointment times</ButtonLink>}
      />
      <Notice icon={Lock} title="Confidential records">
        Opening a request is recorded in the audit log. Requests never appear in search, emails or reports.
      </Notice>
      <Loaded state={requests} what="counselling requests">
        {(data) => {
          const count = (...states: string[]) => data.filter((row) => states.includes(row.status)).length;
          const shown = data.filter(
            (row) => (status === "open" ? OPEN.includes(row.status) : !status || row.status === status) && (!type || row.category === type),
          );
          return (
            <>
              <CardGrid>
                <Card title={`${count("received")} new`}>Waiting for someone to pick them up</Card>
                <Card title={`${count("in_review", "follow_up")} in progress`}>Being arranged or followed up</Card>
                <Card title={`${count("completed")} completed`}>Support given</Card>
              </CardGrid>
              <div className="grid gap-3 sm:grid-cols-2">
                <SelectField label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="open">Open requests</option>
                  <option value="">All</option>
                  {STATUSES.map((value) => <option key={value} value={value}>{statusOf(value).label}</option>)}
                </SelectField>
                <SelectField label="Type of support" value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="">All types</option>
                  <Options values={COUNSELLING_TYPES} />
                </SelectField>
              </div>
              <Table
                caption="Counselling requests"
                rows={shown}
                rowKey={(row) => row.id}
                empty="No requests match."
                columns={[
                  { label: "Reference", cell: (row) => row.reference },
                  { label: "Type", cell: (row) => row.category ?? "—" },
                  { label: "Received", cell: (row) => shortDate(new Date(row.created_at)) },
                  { label: "Assigned", cell: (row) => (row.assigned_to ? "Yes" : "Not yet") },
                  { label: "Status", cell: (row) => <StatusBadge status={row.status} /> },
                  { label: "", cell: (row) => <ButtonLink to={`/admin/requests/${row.id}`} variant="text">Open<span className="sr-only"> {row.reference}</span></ButtonLink> },
                ]}
              />
            </>
          );
        }}
      </Loaded>
    </>
  );
}
