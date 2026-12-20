import { Calendar, Heart, Lock } from "lucide-react";
import { Loaded, Panel, WorkspaceHeading } from "../../components/Workspace";
import { ButtonLink } from "../../components/ui/Button";
import { Card, CardGrid } from "../../components/ui/Card";
import { Table } from "../../components/ui/Table";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { myAppointments, myRequests } from "../../lib/account";
import { useContent } from "../../lib/content";
import { isPastEventDate, longDate, parseDate, sortEvents } from "../../lib/events";
import { rows } from "../../lib/records";
import { useSession } from "../../lib/session";
import { supabase } from "../../lib/supabase";
import { displayTitle } from "../../lib/text";

const count = (number: number, one: string, many: string) =>
  number === 0 ? "None" : `${number} ${number === 1 ? one : many}`;

export default function Overview() {
  usePageMeta("My account");
  const { session } = useSession();
  const events = useContent("events");
  const next = sortEvents(events.items).find((event) => !isPastEventDate(parseDate(event.date)));
  const nextDate = parseDate(next?.date);
  const activity = useLoad("account-activity", async () => {
    const [membership, registrations, appointments, saved] = await Promise.all([
      myRequests(["membership"]),
      myRequests(["event"]),
      myAppointments(),
      rows<unknown[]>(supabase.from("saved_media").select("media_id")),
    ]);
    const now = Date.now();
    const upcoming = appointments.filter(
      ({ status, slot }) => status === "confirmed" && new Date(slot.starts_at).getTime() > now,
    );
    return [
      { area: "Appointments", status: count(upcoming.length, "upcoming", "upcoming"), to: "/account/appointments", label: "Manage appointments" },
      { area: "Event registrations", status: count(registrations.filter(({ status }) => status === "confirmed").length, "registration", "registrations"), to: "/account/events", label: "View events" },
      { area: "Membership", status: count(membership.length, "application", "applications"), to: "/account/membership", label: "Track application" },
      { area: "Saved media", status: count(saved.length, "item", "items"), to: "/account/saved", label: "View saved media" },
    ];
  });
  const name = String(session?.user.user_metadata.full_name ?? "").split(" ")[0];

  return (
    <>
      <WorkspaceHeading
        serif
        title="My Grace Arena"
        intro="A private place to manage your activity across the ministry."
        action={<ButtonLink to="/account/profile" variant="outline">View profile</ButtonLink>}
      />
      <section className="flex flex-col gap-2 rounded-lg bg-navy p-6 text-white">
        <p className="label-caps text-gold">Your ministry account</p>
        <p className="font-serif text-[32px] leading-tight">Welcome{name && `, ${name}`}.</p>
        <p className="text-sm text-pale">Find upcoming gatherings, your private requests and your appointments in one place.</p>
      </section>
      <CardGrid>
        <Card icon={Calendar} title="Next gathering" action={{ label: "Browse events", to: "/events" }}>
          {next && nextDate ? `${displayTitle(next.title)} · ${longDate(nextDate)}` : "New events will appear here."}
        </Card>
        <Card icon={Lock} title="Prayer updates" action={{ label: "View requests", to: "/account/prayer" }}>
          Updates are private, so details are not shown on this overview.
        </Card>
        <Card icon={Heart} title="Need someone to talk to?" action={{ label: "Book a time", to: "/spiritual-guidance" }}>
          Book spiritual guidance with the ministry.
        </Card>
      </CardGrid>
      <Panel title="Your activity">
        <Loaded state={activity} what="your activity">
          {(data) => (
            <Table
              caption="Your activity"
              rows={data}
              rowKey={(row) => row.area}
              empty=""
              columns={[
                { label: "Area", cell: (row) => row.area },
                { label: "Status", cell: (row) => row.status },
                { label: "", cell: (row) => <ButtonLink to={row.to} variant="text">{row.label}</ButtonLink> },
              ]}
            />
          )}
        </Loaded>
      </Panel>
    </>
  );
}
