import {
  ArrowRight, Calendar, CalendarClock, Film, type LucideIcon, Heart, Inbox, Mail, Package, ShieldCheck, ShoppingCart, User, Wallet,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Loaded, Panel, WorkspaceHeading } from "../../components/Workspace";
import { Card, CardGrid } from "../../components/ui/Card";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { rows, type RequestKind } from "../../lib/records";
import { type Role, useCan } from "../../lib/staff";
import { supabase } from "../../lib/supabase";

const DAYS = 7;
const dayOf = (date: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi" }).format(date);

/** New requests per day. Each bar carries its number, so nothing relies on colour. */
function Activity({ dates, now }: { dates: string[]; now: number }) {
  const days = Array.from({ length: DAYS }, (_, index) => {
    const date = new Date(now - (DAYS - 1 - index) * 86_400_000);
    return {
      key: dayOf(date),
      label: new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "Africa/Nairobi" }).format(date),
    };
  }).map((day) => ({ ...day, count: dates.filter((date) => dayOf(new Date(date)) === day.key).length }));
  const most = Math.max(1, ...days.map(({ count }) => count));
  return (
    <ul className="flex h-44 items-end gap-3">
      {days.map(({ key, label, count }) => (
        <li key={key} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5 text-xs">
          <span className="font-semibold">{count}</span>
          <span className="w-full max-w-14 rounded-t-[3px] bg-navy" style={{ height: `${(count / most) * 70}%`, minHeight: 2 }} />
          <span className="text-muted">{label}</span>
        </li>
      ))}
    </ul>
  );
}

/** The most common jobs, each one click away. Roles: null for everyone, [] for super admins only. */
const QUICK: { label: string; note: string; to: string; icon: LucideIcon; roles: Role[] }[] = [
  { label: "Open requests", note: "Prayer, counselling, testimonies, visits", to: "/admin/requests", icon: Inbox, roles: ["prayer_team", "content_manager"] },
  { label: "Publish appointment times", note: "Spiritual guidance bookings", to: "/admin/appointments", icon: CalendarClock, roles: ["prayer_team"] },
  { label: "Add a product", note: "Details, photos, sizes and colours", to: "/admin/shop/products/new", icon: Package, roles: ["store_manager"] },
  { label: "Orders to send", note: "Paid orders waiting for delivery", to: "/admin/shop/orders?status=processing", icon: ShoppingCart, roles: ["store_manager"] },
  { label: "Add media", note: "Sermons, devotionals, gallery photos", to: "/admin/media/new", icon: Film, roles: ["content_manager"] },
  { label: "Write an email", note: "To people who agreed to receive it", to: "/admin/communications/new", icon: Mail, roles: ["communications"] },
  { label: "Giving and payments", note: "Gifts, orders and refunds", to: "/admin/finance", icon: Wallet, roles: ["finance"] },
  { label: "Staff roles", note: "Who can do what", to: "/admin/roles", icon: ShieldCheck, roles: [] },
];

function QuickLinks() {
  const can = useCan();
  const shown = QUICK.filter(({ roles }) => can(roles));
  if (!shown.length) return null;
  return (
    <nav aria-label="Quick actions">
      <h2 className="label-caps mb-2 text-muted">Quick actions</h2>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {shown.map(({ label, note, to, icon: Icon }) => (
          <li key={to}>
            <Link to={to} className="group flex h-full items-center gap-3 rounded-lg border border-line bg-white p-4 hover:border-navy">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-mist"><Icon size={19} aria-hidden="true" /></span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm font-bold">{label}</span>
                <span className="text-xs leading-[17px] text-muted">{note}</span>
              </span>
              <ArrowRight size={16} aria-hidden="true" className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default function AdminOverview() {
  usePageMeta("Administration");
  const can = useCan();
  const overview = useLoad("admin-overview", async () => {
    const now = Date.now();
    const since = new Date(now - DAYS * 86_400_000).toISOString();
    const [recent, waiting] = await Promise.all([
      rows<{ created_at: string }[]>(
        supabase.from("requests").select("created_at").gte("created_at", since).limit(5000),
      ),
      rows<{ kind: RequestKind }[]>(
        supabase.from("requests").select("kind").in("status", ["received", "follow_up"]).limit(5000),
      ),
    ]);
    return { now, recent: recent.map(({ created_at }) => created_at), waiting };
  });

  return (
    <>
      <WorkspaceHeading title="Overview" intro="Start here. The menu on the left lists every area your role covers." />
      <QuickLinks />
      <Loaded state={overview} what="the overview">
        {({ now, recent, waiting }) => {
          const total = (...kinds: RequestKind[]) =>
            waiting.filter(({ kind }) => kinds.includes(kind)).length;
          return (
            <>
              <CardGrid>
                {can(["prayer_team"]) && (
                  <Card icon={Heart} title={`${total("prayer", "counselling")} waiting`} action={{ label: "Open requests", to: "/admin/requests" }}>
                    Prayer and counselling requests that need attention
                  </Card>
                )}
                {can(["prayer_team", "content_manager"]) && (
                  <Card icon={User} title={`${total("testimony")} to review`} action={{ label: "Review testimonies", to: "/admin/requests?kind=testimony" }}>
                    Testimonies waiting for moderation
                  </Card>
                )}
                {can(["content_manager"]) && (
                  <Card icon={Calendar} title={`${total("membership", "visit")} waiting`} action={{ label: "Open requests", to: "/admin/requests" }}>
                    Membership applications and planned visits
                  </Card>
                )}
              </CardGrid>
              <Panel title="New requests, last 7 days">
                <Activity dates={recent} now={now} />
              </Panel>
            </>
          );
        }}
      </Loaded>
    </>
  );
}
