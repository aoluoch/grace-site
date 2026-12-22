import { Paged } from "../../components/Paged";
import { WorkspaceHeading } from "../../components/Workspace";
import { Badge } from "../../components/ui/Badge";
import { Button, ButtonLink } from "../../components/ui/Button";
import { Table } from "../../components/ui/Table";
import { usePaged } from "../../hooks/usePaged";
import { usePageMeta } from "../../hooks/usePageMeta";
import { shortDate } from "../../lib/events";
import { supabase } from "../../lib/supabase";

interface NotificationRow {
  id: number;
  area: string;
  title: string;
  link: string;
  read_at: string | null;
  created_at: string;
}

export default function Notifications() {
  usePageMeta("Notifications");
  const notifications = usePaged<NotificationRow>(
    "my-notifications",
    (from, to) =>
      supabase
        .from("notifications")
        .select("id, area, title, link, read_at, created_at")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(from, to),
    { size: 20 },
  );
  const markAll = async () => {
    await supabase.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
    notifications.reload();
  };
  return (
    <>
      <WorkspaceHeading
        serif
        title="Notifications"
        intro="Follow updates across your account. Private details are never shown here."
        action={
          notifications.data?.some((row) => !row.read_at) && (
            <Button variant="outline" onClick={markAll}>Mark all as read</Button>
          )
        }
      />
      <Paged list={notifications} what="your notifications">
        {(data) => (
          <Table
            caption="Your notifications"
            rows={data}
            rowKey={(row) => String(row.id)}
            empty="You have no notifications."
            columns={[
              { label: "Update", cell: (row) => row.title },
              { label: "Area", cell: (row) => row.area },
              { label: "Date", cell: (row) => shortDate(new Date(row.created_at)) },
              { label: "Status", cell: (row) => <Badge tone={row.read_at ? "mist" : "gold"}>{row.read_at ? "Read" : "Unread"}</Badge> },
              { label: "", cell: (row) => <ButtonLink to={row.link} variant="text">Open</ButtonLink> },
            ]}
          />
        )}
      </Paged>
    </>
  );
}
