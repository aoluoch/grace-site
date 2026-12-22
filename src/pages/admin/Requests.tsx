import { Lock } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { Paged } from "../../components/Paged";
import { WorkspaceHeading } from "../../components/Workspace";
import { StatusBadge } from "../../components/ui/Badge";
import { ButtonLink } from "../../components/ui/Button";
import { Options, SelectField, TextField } from "../../components/ui/Field";
import { Notice } from "../../components/ui/Notice";
import { Table } from "../../components/ui/Table";
import { usePaged } from "../../hooks/usePaged";
import { useSettled } from "../../hooks/useSettled";
import { usePageMeta } from "../../hooks/usePageMeta";
import { shortDate } from "../../lib/events";
import { REQUEST_COLUMNS, type RequestRow } from "../../lib/records";
import { KIND_LABEL, statusOf } from "../../lib/status";
import { supabase } from "../../lib/supabase";

const STATUSES = ["received", "in_review", "follow_up", "completed", "declined", "published"];
const RANGES = { "7": "Last 7 days", "30": "Last 30 days", "90": "Last 90 days" };

export default function Requests() {
  usePageMeta("Requests");
  const [params, setParams] = useSearchParams();
  const kind = params.get("kind") ?? "";
  const status = params.get("status") ?? "";
  const days = params.get("days") ?? "";
  const reference = params.get("ref") ?? "";

  const typed = useSettled(reference);
  const requests = usePaged<RequestRow>(`requests:${[kind, status, days, typed].join("|")}`, (from, to) => {
    let query = supabase
      .from("requests")
      .select(REQUEST_COLUMNS)
      .neq("kind", "event")
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, to);
    if (kind) query = query.eq("kind", kind);
    if (status) query = query.eq("status", status);
    if (days) query = query.gte("created_at", new Date(Date.now() - Number(days) * 86_400_000).toISOString());
    // References use letters, digits and hyphens, so nothing else is searched.
    if (typed) query = query.ilike("reference", `%${typed.replace(/[^a-z0-9-]/gi, "")}%`);
    return query;
  });

  const set = (name: string, value: string) => {
    setParams(
      (current) => {
        if (value) current.set(name, value);
        else current.delete(name);
        current.delete("page");
        return current;
      },
      { replace: true },
    );
  };

  const kinds = Object.fromEntries(
    Object.entries(KIND_LABEL).filter(([name]) => name !== "event"),
  );
  return (
    <>
      <WorkspaceHeading title="Requests" intro="Prayer, counselling, testimonies, membership and visits that your role covers." />
      <Notice icon={Lock} title="Restricted records">
        Opening a record is logged with your name. Request content never appears in this list.
      </Notice>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <TextField label="Search by reference" type="search" placeholder="PRY-…" value={reference} onChange={(e) => set("ref", e.target.value)} />
        <SelectField label="Type" value={kind} onChange={(e) => set("kind", e.target.value)}>
          <option value="">All types</option>
          <Options values={kinds} />
        </SelectField>
        <SelectField label="Status" value={status} onChange={(e) => set("status", e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((value) => (
            <option key={value} value={value}>{statusOf(value).label}</option>
          ))}
        </SelectField>
        <SelectField label="Date range" value={days} onChange={(e) => set("days", e.target.value)}>
          <option value="">All dates</option>
          <Options values={RANGES} />
        </SelectField>
      </div>
      <Paged list={requests} what="requests">
        {(data) => (
          <>
            <Table
              caption="Requests"
              rows={data}
              rowKey={(row) => row.id}
              empty="No requests match."
              columns={[
                { label: "Reference", cell: (row) => row.reference },
                { label: "Type", cell: (row) => KIND_LABEL[row.kind] },
                { label: "Category", cell: (row) => row.category ?? "—" },
                { label: "Received", cell: (row) => shortDate(new Date(row.created_at)) },
                { label: "Assigned", cell: (row) => (row.assigned_to ? "Yes" : "Unassigned") },
                { label: "Status", cell: (row) => <StatusBadge status={row.status} /> },
                {
                  label: "",
                  cell: (row) => (
                    <ButtonLink to={`/admin/requests/${row.id}`} variant="text">
                      Open<span className="sr-only"> {row.reference}</span>
                    </ButtonLink>
                  ),
                },
              ]}
            />
          </>
        )}
      </Paged>
    </>
  );
}
