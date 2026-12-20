import { Calendar, Heart, User } from "lucide-react";
import { Loaded, Panel, WorkspaceHeading } from "../../components/Workspace";
import { ButtonLink } from "../../components/ui/Button";
import { Card, CardGrid } from "../../components/ui/Card";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { rows, type RequestKind } from "../../lib/records";
import { useCan } from "../../lib/staff";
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
      <WorkspaceHeading title="Overview" intro="Activity in the areas your role covers." />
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
      <div className="flex flex-wrap gap-2">
        {can(["prayer_team"]) && <ButtonLink to="/admin/appointments" variant="outline">Manage appointments</ButtonLink>}
        {can(["store_manager"]) && <ButtonLink to="/admin/shop" variant="outline">Open the shop</ButtonLink>}
        {can(["communications"]) && <ButtonLink to="/admin/communications/new" variant="outline">New campaign</ButtonLink>}
        {can(["finance"]) && <ButtonLink to="/admin/finance" variant="outline">Open finance</ButtonLink>}
        {can(["content_manager"]) && <ButtonLink to="/admin/media/new" variant="outline">Add media</ButtonLink>}
      </div>
    </>
  );
}
