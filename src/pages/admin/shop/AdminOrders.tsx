import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Loaded, WorkspaceHeading } from "../../../components/Workspace";
import { Badge, StatusBadge } from "../../../components/ui/Badge";
import { Button, ButtonLink } from "../../../components/ui/Button";
import { Checkbox, SelectField, TextField } from "../../../components/ui/Field";
import { Table } from "../../../components/ui/Table";
import { useLoad } from "../../../hooks/useLoad";
import { usePageMeta } from "../../../hooks/usePageMeta";
import { shortDate } from "../../../lib/events";
import { ORDER_COLUMNS, type OrderRow } from "../../../lib/orders";
import { kes } from "../../../lib/price";
import { rows } from "../../../lib/records";
import { statusOf } from "../../../lib/status";
import { supabase } from "../../../lib/supabase";

const PAGE = 50;

export default function AdminOrders() {
  usePageMeta("Orders");
  const [params, setParams] = useSearchParams();
  const [page, setPage] = useState(0);
  const status = params.get("status") ?? "";
  const payment = params.get("payment") ?? "paid";
  const number = params.get("number") ?? "";
  const attention = params.get("attention") === "1";
  const set = (name: string, value: string) => {
    setPage(0);
    setParams((current) => { if (value) current.set(name, value); else current.delete(name); return current; }, { replace: true });
  };
  const orders = useLoad(`admin-orders:${[status, payment, number, attention, page].join("|")}`, () => {
    let query = supabase.from("orders").select(ORDER_COLUMNS).order("created_at", { ascending: false }).range(page * PAGE, page * PAGE + PAGE);
    if (attention) query = query.eq("needs_attention", true);
    else if (payment !== "all") query = query.eq("payment_status", payment);
    if (status) query = query.eq("status", status);
    if (number) query = query.ilike("number", `%${number.replace(/[^a-z0-9-]/gi, "")}%`);
    return rows<OrderRow[]>(query);
  });
  return (
    <>
      <WorkspaceHeading title="Orders" intro="Payment and delivery are separate. Only Paystack’s confirmation can mark an order as paid." />
      <div className="grid gap-3 sm:grid-cols-3">
        <TextField label="Order number" type="search" placeholder="GAM-…" value={number} onChange={(e) => set("number", e.target.value)} />
        <SelectField label="Payment" value={payment} disabled={attention} onChange={(e) => set("payment", e.target.value)}>
          {["paid", "pending", "review", "refunded", "failed", "expired"].map((value) => <option key={value} value={value}>{statusOf(value).label}</option>)}
          <option value="all">All</option>
        </SelectField>
        <SelectField label="Delivery" value={status} onChange={(e) => set("status", e.target.value)}>
          <option value="">All</option>
          {["processing", "shipped", "delivered", "cancelled"].map((value) => <option key={value} value={value}>{statusOf(value).label}</option>)}
        </SelectField>
      </div>
      <Checkbox label="Only show orders that need checking" checked={attention} onChange={(e) => set("attention", e.target.checked ? "1" : "")} />
      <Loaded state={orders} what="orders">
        {(data) => (
          <>
            <Table
              caption="Orders"
              rows={data.slice(0, PAGE)}
              rowKey={(row) => row.id}
              empty="No orders match."
              columns={[
                { label: "Order", cell: (row) => <>{row.number}{row.needs_attention && <> <Badge tone="wine">Check</Badge></>}</> },
                { label: "Date", cell: (row) => shortDate(new Date(row.created_at)) },
                { label: "Total", cell: (row) => kes(row.total) },
                { label: "Payment", cell: (row) => <StatusBadge status={row.payment_status} /> },
                { label: "Delivery", cell: (row) => (row.status === "pending" ? "—" : <StatusBadge status={row.status} />) },
                { label: "", cell: (row) => <ButtonLink to={`/admin/shop/orders/${row.id}`} variant="text">Open<span className="sr-only"> {row.number}</span></ButtonLink> },
              ]}
            />
            {(page > 0 || data.length > PAGE) && (
              <div className="flex items-center gap-3 text-[13px]">
                <Button variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Newer</Button>
                <span>Page {page + 1}</span>
                <Button variant="outline" disabled={data.length <= PAGE} onClick={() => setPage(page + 1)}>Older</Button>
              </div>
            )}
          </>
        )}
      </Loaded>
    </>
  );
}
