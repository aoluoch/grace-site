import { useState } from "react";
import { Paged } from "../../components/Paged";
import { WorkspaceHeading } from "../../components/Workspace";
import { Badge } from "../../components/ui/Badge";
import { SelectField } from "../../components/ui/Field";
import { Table } from "../../components/ui/Table";
import { useLoad } from "../../hooks/useLoad";
import { usePaged } from "../../hooks/usePaged";
import { usePageMeta } from "../../hooks/usePageMeta";
import { eventTime, shortDate } from "../../lib/events";
import { rows } from "../../lib/records";
import { supabase } from "../../lib/supabase";

interface Entry {
  id: number;
  actor_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  allowed: boolean;
  created_at: string;
}

const readable = (action: string) => {
  const text = action.replace(/[_.]/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export default function AuditLog() {
  usePageMeta("Audit log");
  const [result, setResult] = useState("");
  const log = usePaged<Entry>(`audit:${result}`, (from, to) => {
    let query = supabase
      .from("audit_log")
      .select("id, actor_id, action, resource_type, resource_id, allowed, created_at")
      .order("id", { ascending: false })
      .range(from, to);
    if (result) query = query.eq("allowed", result === "allowed");
    return query;
  });
  const actors = [...new Set((log.data ?? []).flatMap(({ actor_id }) => actor_id ?? []))].sort();
  const people = useLoad(`audit-names:${actors.join(",")}`, async () =>
    actors.length
      ? rows<{ id: string; full_name: string }[]>(supabase.from("profiles").select("id, full_name").in("id", actors))
      : [],
  );
  const names = new Map(people.data?.map(({ id, full_name }) => [id, full_name]));

  return (
    <>
      <WorkspaceHeading title="Audit log" intro="A permanent history of who opened or changed private records. It cannot be edited." />
      <SelectField label="Result" value={result} onChange={(event) => { log.go(0); setResult(event.target.value); }}>
        <option value="">All results</option>
        <option value="allowed">Allowed</option>
        <option value="denied">Denied</option>
      </SelectField>
      <Paged list={log} what="the audit log">
        {(entries) => (
          <>
            <Table
              caption="Audit log"
              rows={entries}
              rowKey={(row) => String(row.id)}
              empty="Nothing has been recorded yet."
              columns={[
                { label: "When", cell: (row) => { const date = new Date(row.created_at); return `${shortDate(date)}, ${eventTime(date)}`; } },
                { label: "Who", cell: (row) => (row.actor_id ? names.get(row.actor_id) || (people.data ? "Former account" : "…") : "System") },
                { label: "Action", cell: (row) => readable(row.action) },
                { label: "Record", cell: (row) => [readable(row.resource_type), row.resource_id].filter(Boolean).join(" · ") },
                { label: "Result", cell: (row) => <Badge tone={row.allowed ? "mist" : "wine"}>{row.allowed ? "Allowed" : "Denied"}</Badge> },
              ]}
            />
          </>
        )}
      </Paged>
    </>
  );
}
