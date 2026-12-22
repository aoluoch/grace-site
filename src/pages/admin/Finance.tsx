import { Lock } from "lucide-react";
import { type FormEvent, useState } from "react";
import { FUNDS } from "../../../supabase/functions/pay/validate.ts";
import { FormProblem } from "../../components/Form";
import { Paged } from "../../components/Paged";
import { Loaded, Panel, WorkspaceHeading } from "../../components/Workspace";
import { Badge, StatusBadge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card, CardGrid } from "../../components/ui/Card";
import { Options, SelectField, TextField } from "../../components/ui/Field";
import { Notice } from "../../components/ui/Notice";
import { Table } from "../../components/ui/Table";
import { useLoad } from "../../hooks/useLoad";
import { usePaged } from "../../hooks/usePaged";
import { usePageMeta } from "../../hooks/usePageMeta";
import { download, toCsv } from "../../lib/csv";
import { shortDate } from "../../lib/events";
import { kes } from "../../lib/price";
import { allRows, rows } from "../../lib/records";
import { readForm } from "../../lib/submit";
import { supabase } from "../../lib/supabase";

interface PaymentRow {
  reference: string;
  order_id: string | null;
  amount: number;
  status: string;
  channel: string | null;
  test_mode: boolean | null;
  paid_at: string | null;
}

/** Test payments are never part of the two amounts. */
interface Totals {
  gifts: number;
  orders: number;
  review: number;
  tests: number;
}

interface ExportRow {
  paid_at: string;
  reference: string;
  description: string;
  name: string | null;
  email: string | null;
  amount: number;
  vat: number | null;
  delivery: number | null;
  channel: string | null;
  status: string;
  test_mode: boolean;
}

const KINDS = { gifts: "Gifts", orders: "Shop orders" };
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi" }).format(new Date());

export default function Finance() {
  usePageMeta("Finance");
  const [problem, setProblem] = useState<string | null>(null);
  const month = `${today().slice(0, 7)}-01`;
  const since = `${month}T00:00:00+03:00`;
  const totals = useLoad("finance", () => rows<Totals>(supabase.rpc("finance_summary", { p_from: since })));
  const payments = usePaged<PaymentRow>(`payments:${month}`, (from, to) =>
    supabase
      .from("payments")
      .select("reference, order_id, amount, status, channel, test_mode, paid_at")
      .in("status", ["paid", "review", "refunded"])
      .gte("paid_at", since)
      .order("paid_at", { ascending: false })
      .order("reference")
      .range(from, to),
  );

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { kind, from, to } = readForm(event.currentTarget);
    if (!from || !to || from > to) return setProblem("Choose a start date that comes before the end date.");
    let data: ExportRow[];
    try {
      data = await allRows<ExportRow>((first, last) =>
        supabase
          .rpc("finance_export", { p_kind: kind, p_from: from, p_to: to })
          .order("paid_at", { ascending: false })
          .order("reference")
          .range(first, last),
      );
    } catch {
      return setProblem("We couldn’t prepare that file. Please try again.");
    }
    if (data.length === 0) return setProblem("There is nothing to export for those dates.");
    setProblem(null);
    download(
      `grace-arena-${String(kind)}-${String(from)}-to-${String(to)}.csv`,
      toCsv(
        ["Paid at", "Reference", "For", "Name", "Email", "Amount (KES)", "VAT (KES)", "Delivery (KES)", "Method", "Status", "Test"],
        data.map((row) => [row.paid_at, row.reference, FUNDS[row.description as keyof typeof FUNDS] ?? row.description, row.name, row.email, row.amount, row.vat, row.delivery, row.channel, row.status, row.test_mode ? "Yes" : "No"]),
      ),
    );
  };

  return (
    <>
      <WorkspaceHeading title="Finance and giving" intro="Giving is kept separate from shop sales. Amounts come only from payments Paystack confirmed." />
      <Loaded state={totals} what="the totals">
        {(data) => (
            <>
              <CardGrid>
                <Card title={kes(data.gifts)}>Gifts received this month</Card>
                <Card title={kes(data.orders)}>Shop sales this month, with VAT and delivery</Card>
                <Card title={String(data.review)}>Payments that need checking in Paystack</Card>
              </CardGrid>
              {data.tests > 0 && <Notice icon={Lock} title="Test payments are not counted">They are listed below and marked “Test”.</Notice>}
              <Panel title="Export">
                <form onSubmit={save} className="flex flex-col gap-4">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <SelectField label="Records" name="kind"><Options values={KINDS} /></SelectField>
                    <TextField label="From" name="from" type="date" defaultValue={month} />
                    <TextField label="To" name="to" type="date" defaultValue={today()} />
                  </div>
                  <FormProblem message={problem} />
                  <div><Button type="submit">Download spreadsheet</Button></div>
                </form>
                <p className="text-[13px] text-muted">Exports contain names and emails, so each one is logged. Keep the file safe.</p>
              </Panel>
            </>
        )}
      </Loaded>
      <Paged list={payments} what="payments">
        {(data) => (
              <Table
                caption="Payments this month"
                rows={data}
                rowKey={(row) => row.reference}
                empty="No payments this month."
                columns={[
                  { label: "Date", cell: (row) => (row.paid_at ? shortDate(new Date(row.paid_at)) : "—") },
                  { label: "Reference", cell: (row) => <>{row.reference}{row.test_mode && <> <Badge tone="gold">Test</Badge></>}</> },
                  { label: "For", cell: (row) => (row.order_id ? "Shop order" : "Gift") },
                  { label: "Amount", cell: (row) => kes(row.amount) },
                  { label: "Method", cell: (row) => row.channel?.replace(/_/g, " ") ?? "—" },
                  { label: "Status", cell: (row) => <StatusBadge status={row.status} /> },
                ]}
              />
        )}
      </Paged>
    </>
  );
}
