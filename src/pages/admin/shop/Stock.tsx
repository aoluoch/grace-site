import { type FormEvent, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FormProblem } from "../../../components/Form";
import { Loaded, Panel, WorkspaceHeading } from "../../../components/Workspace";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { Checkbox, TextField } from "../../../components/ui/Field";
import { Table } from "../../../components/ui/Table";
import { useLoad } from "../../../hooks/useLoad";
import { usePageMeta } from "../../../hooks/usePageMeta";
import { eventTime, shortDate } from "../../../lib/events";
import { allRows, call, rows } from "../../../lib/records";
import { type Variant, variantLabel } from "../../../lib/shop";
import { readForm } from "../../../lib/submit";
import { supabase } from "../../../lib/supabase";
import { toast } from "../../../lib/toast";

type Row = Variant & { product: { name: string } };
interface Movement {
  id: number;
  change: number;
  reason: string;
  created_at: string;
}
const title = (row: Row) => [row.product.name, variantLabel(row)].filter(Boolean).join(" / ");

function Adjust({ row, onDone, onClose }: { row: Row; onDone: () => void; onClose: () => void }) {
  const [problem, setProblem] = useState<string | null>(null);
  const history = useLoad(`moves:${row.id}:${row.stock}`, () =>
    rows<Movement[]>(supabase.from("stock_movements").select("id, change, reason, created_at").eq("variant_id", row.id).order("created_at", { ascending: false }).limit(10)),
  );
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = readForm(form);
    const change = Number(values.change);
    if (!Number.isInteger(change) || change === 0) return setProblem("Enter a whole number, such as 10 or -2.");
    if (!String(values.reason).trim()) return setProblem("Say why, so the history makes sense later.");
    const { error } = await call("adjust_stock", { p_variant: row.id, p_change: change, p_reason: values.reason });
    setProblem(error);
    if (!error) {
      form.reset();
      onDone();
      toast({ tone: "success", title: "Stock updated", body: `${title(row)}: ${change > 0 ? "+" : ""}${change}` });
    }
  };
  return (
    <Panel title={`Adjust stock: ${title(row)} (${row.stock} now)`}>
      <form onSubmit={save} className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Change" name="change" type="number" step={1} placeholder="10 or -2" hint="Add or take away. Orders are counted for you." />
          <TextField label="Reason" name="reason" maxLength={120} placeholder="New delivery" />
        </div>
        <FormProblem message={problem} />
        <div className="flex gap-2">
          <Button type="submit">Save change</Button>
          <Button variant="outline" onClick={onClose}>Close</Button>
        </div>
      </form>
      {history.data && history.data.length > 0 && (
        <ul className="flex flex-col gap-1 border-t border-line pt-3 text-[13px] text-muted">
          {history.data.map((move) => (
            <li key={move.id}>
              <span className="font-semibold text-navy">{move.change > 0 ? `+${move.change}` : move.change}</span> · {move.reason} · {shortDate(new Date(move.created_at))}, {eventTime(new Date(move.created_at))}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export default function Stock() {
  usePageMeta("Stock");
  const [params] = useSearchParams();
  const [search, setSearch] = useState("");
  const [low, setLow] = useState(params.get("low") === "1");
  const [editing, setEditing] = useState<string | null>(null);
  const stock = useLoad("admin-stock", () =>
    allRows<Row>((from, to) => supabase.from("product_variants").select("id, sku, size, colour, price_change, stock, low_stock_at, active, product:products(name)").order("stock").order("id").range(from, to)),
  );
  return (
    <>
      <WorkspaceHeading title="Stock" intro="Every change is recorded with its reason." />
      <Loaded state={stock} what="stock">
        {(data) => {
          const row = data.find(({ id }) => id === editing);
          return (
            <>
              {row && <Adjust key={row.id} row={row} onDone={stock.reload} onClose={() => setEditing(null)} />}
              <TextField label="Search" type="search" placeholder="Product or SKU" value={search} onChange={(e) => setSearch(e.target.value)} />
              <Checkbox label="Only show low stock" checked={low} onChange={(e) => setLow(e.target.checked)} />
              <Table
                caption="Stock"
                rows={data.filter((item) => `${title(item)} ${item.sku}`.toLowerCase().includes(search.trim().toLowerCase()) && (!low || item.stock <= item.low_stock_at))}
                rowKey={(item) => item.id}
                empty="Nothing to show."
                columns={[
                  { label: "Product / option", cell: title },
                  { label: "SKU", cell: (item) => item.sku },
                  { label: "In stock", cell: (item) => item.stock },
                  { label: "Status", cell: (item) => <Badge tone={item.stock === 0 ? "wine" : item.stock <= item.low_stock_at ? "gold" : "green"}>{item.stock === 0 ? "Out of stock" : item.stock <= item.low_stock_at ? "Low stock" : "Available"}</Badge> },
                  { label: "", cell: (item) => <Button variant="text" onClick={() => { setEditing(item.id); window.scrollTo({ top: 0 }); }}>Adjust<span className="sr-only"> {title(item)}</span></Button> },
                ]}
              />
            </>
          );
        }}
      </Loaded>
    </>
  );
}
