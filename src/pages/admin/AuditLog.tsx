import { useState } from "react";
import { Loaded, WorkspaceHeading } from "../../components/Workspace";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { SelectField } from "../../components/ui/Field";
import { Table } from "../../components/ui/Table";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { eventTime, shortDate } from "../../lib/events";
import { rows } from "../../lib/records";
import { supabase } from "../../lib/supabase";

const PAGE = 100;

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
  const [page, setPage] = useState(0);
  const log = useLoad(`audit:${result}:${page}`, async () => {
    let query = supabase
      .from("audit_log")
      .select("id, actor_id, action, resource_type, resource_id, allowed, created_at")
      .order("created_at", { ascending: false })
      .range(page * PAGE, page * PAGE + PAGE);
    if (result) query = query.eq("allowed", result === "allowed");
    const entries = await rows<Entry[]>(query);
    const actors = [...new Set(entries.flatMap(({ actor_id }) => actor_id ?? []))];
    const people = actors.length
      ? await rows<{ id: string; full_name: string }[]>(supabase.from("profiles").select("id, full_name").in("id", actors))
      : [];
    return { entries, names: new Map(people.map(({ id, full_name }) => [id, full_name])) };
  });

  return (
    <>
      <WorkspaceHeading title="Audit log" intro="A permanent history of who opened or changed private records. It cannot be edited." />
      <SelectField label="Result" value={result} onChange={(event) => { setPage(0); setResult(event.target.value); }}>
        <option value="">All results</option>
        <option value="allowed">Allowed</option>
        <option value="denied">Denied</option>
      </SelectField>
      <Loaded state={log} what="the audit log">
        {({ entries, names }) => (
          <>
            <Table
              caption="Audit log"
              rows={entries.slice(0, PAGE)}
              rowKey={(row) => String(row.id)}
              empty="Nothing has been recorded yet."
              columns={[
                { label: "When", cell: (row) => { const date = new Date(row.created_at); return `${shortDate(date)}, ${eventTime(date)}`; } },
                { label: "Who", cell: (row) => (row.actor_id ? names.get(row.actor_id) || "Former account" : "System") },
                { label: "Action", cell: (row) => readable(row.action) },
                { label: "Record", cell: (row) => [readable(row.resource_type), row.resource_id].filter(Boolean).join(" · ") },
                { label: "Result", cell: (row) => <Badge tone={row.allowed ? "mist" : "wine"}>{row.allowed ? "Allowed" : "Denied"}</Badge> },
              ]}
            />
            {(page > 0 || entries.length > PAGE) && (
              <div className="flex items-center gap-3 text-[13px]">
                <Button variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Newer</Button>
                <span>Page {page + 1}</span>
                <Button variant="outline" disabled={entries.length <= PAGE} onClick={() => setPage(page + 1)}>Older</Button>
              </div>
            )}
          </>
        )}
      </Loaded>
    </>
  );
}
