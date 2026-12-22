import { Info } from "lucide-react";
import { Paged } from "../../components/Paged";
import { WorkspaceHeading } from "../../components/Workspace";
import { StatusBadge } from "../../components/ui/Badge";
import { ButtonLink } from "../../components/ui/Button";
import { Notice } from "../../components/ui/Notice";
import { usePaged } from "../../hooks/usePaged";
import { usePageMeta } from "../../hooks/usePageMeta";
import { shortDate } from "../../lib/events";
import { type OrderRow, ORDER_COLUMNS } from "../../lib/orders";
import { kes } from "../../lib/price";
import { useSession } from "../../lib/session";
import { supabase } from "../../lib/supabase";

const STEPS = ["processing", "shipped", "delivered"];
const STEP_LABEL = ["Preparing your parcel", "On its way", "Delivered"];

function Progress({ order }: { order: OrderRow }) {
  const reached = STEPS.indexOf(order.status);
  return (
    <ol className="grid gap-2 sm:grid-cols-3">
      {STEPS.map((step, index) => (
        <li key={step} aria-current={index === reached ? "step" : undefined} className={`rounded-md border px-3 py-2.5 text-[13px] ${index <= reached ? "border-navy font-semibold" : "border-line text-muted"}`}>
          {index + 1}. {STEP_LABEL[index]}
          {index < reached && <span className="sr-only"> (done)</span>}
        </li>
      ))}
    </ol>
  );
}

export default function Orders() {
  usePageMeta("My orders");
  const { session } = useSession();
  const user = session?.user.id ?? "";
  const orders = usePaged<OrderRow>(
    `orders:${user}`,
    (from, to) =>
      supabase
        .from("orders")
        .select(`${ORDER_COLUMNS}, items:order_items(id, name, variant, quantity, unit_price)`)
        .eq("user_id", user)
        .in("payment_status", ["paid", "review", "refunded", "pending"])
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, to),
    { size: 10 },
  );
  return (
    <>
      <WorkspaceHeading serif title="My orders" intro="Follow your orders. Payment and delivery update separately." action={<ButtonLink to="/shop">Visit the shop</ButtonLink>} />
      <Paged list={orders} what="your orders">
        {(data) =>
          data.length === 0 && orders.page === 0 ? (
            <Notice icon={Info} title="No orders yet">Orders you place while signed in appear here.</Notice>
          ) : (
            data.map((order) => (
              <article key={order.id} className="flex flex-col gap-4 rounded-lg border border-line bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-semibold">{order.number}</h2>
                    <p className="text-[13px] text-muted">{shortDate(new Date(order.created_at))} · {kes(order.total)}</p>
                  </div>
                  <div className="flex gap-2">
                    <StatusBadge status={order.payment_status} />
                    {order.status === "cancelled" && <StatusBadge status="cancelled" />}
                  </div>
                </div>
                <ul className="text-sm leading-[22px] text-muted">
                  {order.items?.map((item) => (
                    <li key={item.id}>{[item.name, item.variant].filter(Boolean).join(" · ")} × {item.quantity}</li>
                  ))}
                </ul>
                {order.payment_status === "paid" && order.status !== "cancelled" && <Progress order={order} />}
                {order.tracking && <p className="text-sm">Tracking: <span className="font-semibold">{order.tracking}</span></p>}
              </article>
            ))
          )
        }
      </Paged>
    </>
  );
}
