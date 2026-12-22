import { CircleAlert, Lock } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useParams } from "react-router-dom";
import { FormProblem } from "../../../components/Form";
import { Loaded, Panel, WorkspaceHeading } from "../../../components/Workspace";
import { StatusBadge } from "../../../components/ui/Badge";
import { Button, ButtonLink } from "../../../components/ui/Button";
import { Checkbox, SelectField, TextArea, TextField } from "../../../components/ui/Field";
import { Notice } from "../../../components/ui/Notice";
import { useLoad } from "../../../hooks/useLoad";
import { usePageMeta } from "../../../hooks/usePageMeta";
import { eventTime, shortDate } from "../../../lib/events";
import type { OrderRow } from "../../../lib/orders";
import { kes } from "../../../lib/price";
import { call } from "../../../lib/records";
import { statusOf } from "../../../lib/status";
import { readForm } from "../../../lib/submit";
import { toast } from "../../../lib/toast";

interface OrderData {
  order: OrderRow;
  details: Record<string, string | null>;
  items: { id: string; name: string; variant: string | null; sku: string; unit_price: number; quantity: number }[];
  notes: { note: string; author: string; created_at: string }[];
}

const ATTENTION: Record<string, string> = {
  paid: "This was paid after its stock hold ended, and some items had sold out. Restock or contact the customer.",
  review: "The amount paid does not match the order. Check it in Paystack before sending anything.",
  cancelled: "This was paid after you cancelled it. Nothing was taken from stock. Refund it in Paystack.",
  refunded: "This payment was refunded in Paystack. If the items came back, adjust the stock.",
};

function Update({ data, reload }: { data: OrderData; reload: () => void }) {
  const { order } = data;
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const choices = order.payment_status === "paid" ? ["processing", "shipped", "delivered", "cancelled"] : ["cancelled"];
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = readForm(form);
    setPending(true);
    const { error } = await call("update_order", {
      p_id: order.id, p_status: values.status || null, p_tracking: values.tracking, p_note: values.note, p_resolved: values.resolved === true,
    });
    setPending(false);
    setProblem(error);
    if (!error) {
      form.reset();
      reload();
      toast({ tone: "success", title: "Order updated", body: "The customer is told when the delivery status changes." });
    }
  };
  return (
    <Panel title="Update">
      <form key={order.status} onSubmit={save} className="flex flex-col gap-4">
        {order.status !== "cancelled" && (
          <SelectField label="Delivery status" name="status" defaultValue={choices.includes(order.status) ? order.status : ""} hint="The customer is told when this changes. Cancelling does not refund: do that in Paystack.">
            {!choices.includes(order.status) && <option value="">No change</option>}
            {choices.map((value) => <option key={value} value={value}>{statusOf(value).label}</option>)}
          </SelectField>
        )}
        <TextField label="Tracking" name="tracking" maxLength={200} defaultValue={order.tracking ?? ""} placeholder="Courier and number" />
        <TextArea label="Staff note" name="note" maxLength={2000} />
        {order.needs_attention && <Checkbox label="This has been sorted out" name="resolved" />}
        <FormProblem message={problem} />
        <div><Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save update"}</Button></div>
      </form>
    </Panel>
  );
}

export default function AdminOrder() {
  const { id = "" } = useParams();
  usePageMeta("Order");
  const state = useLoad(`admin-order:${id}`, async () => {
    const { data, error } = await call<OrderData | null>("open_order", { p_id: id });
    if (error !== null) throw new Error(error);
    return { record: data };
  });
  return (
    <Loaded state={state} what="this order">
      {({ record }) => {
        if (!record) {
          return (
            <>
              <WorkspaceHeading title="Access denied" intro="This order does not exist, or your role cannot open it. The attempt was logged." />
              <div><ButtonLink to="/admin/shop/orders">Back to orders</ButtonLink></div>
            </>
          );
        }
        const { order, details, items, notes } = record;
        return (
          <>
            <WorkspaceHeading title={`Order ${order.number}`} intro={`${shortDate(new Date(order.created_at))}, ${eventTime(new Date(order.created_at))} · ${kes(order.total)}`} action={<StatusBadge status={order.payment_status} />} />
            {order.needs_attention && <Notice icon={CircleAlert} title="Please check this order">{ATTENTION[order.status === "cancelled" && order.payment_status === "paid" ? "cancelled" : order.payment_status]}</Notice>}
            <div className="grid items-start gap-4 xl:grid-cols-[1fr_320px]">
              <div className="flex flex-col gap-4">
                <Panel title="Items">
                  <ul className="flex flex-col gap-2 text-sm">
                    {items.map((item) => (
                      <li key={item.id} className="flex justify-between gap-4">
                        <span>{[item.name, item.variant].filter(Boolean).join(" · ")} × {item.quantity} <span className="text-muted">({item.sku})</span></span>
                        <span className="font-semibold whitespace-nowrap">{kes(item.unit_price * item.quantity)}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="border-t border-line pt-3 text-sm text-muted">
                    {order.delivery_method === "express" ? "Express" : "Standard"} delivery {kes(order.delivery)} · VAT {kes(order.vat)} {order.vat_included ? "included" : "added"}
                  </p>
                </Panel>
                <Panel title="Deliver to">
                  <p className="text-sm leading-[22px]">
                    <span className="font-semibold">{details.name}</span><br />{details.phone} · {details.email}<br />{details.address}, {details.city}, {details.county}
                    {details.notes && <><br /><span className="text-muted">{details.notes}</span></>}
                  </p>
                </Panel>
                <Panel title="Notes">
                  {notes.length === 0 && <p className="text-sm text-muted">No notes yet.</p>}
                  {notes.map((note) => (
                    <div key={note.created_at} className="text-sm">
                      <p className="whitespace-pre-line">{note.note}</p>
                      <p className="text-xs text-muted">{note.author} · {shortDate(new Date(note.created_at))}</p>
                    </div>
                  ))}
                </Panel>
              </div>
              <div className="flex flex-col gap-4">
                <Notice icon={Lock} title="Payment is confirmed by Paystack">Staff cannot mark an order as paid. Opening this order was logged.</Notice>
                <Update data={record} reload={state.reload} />
              </div>
            </div>
          </>
        );
      }}
    </Loaded>
  );
}
