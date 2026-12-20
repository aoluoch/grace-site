import { WorkspaceHeading } from "../../components/Workspace";
import { ButtonLink } from "../../components/ui/Button";
import { Table } from "../../components/ui/Table";
import { usePageMeta } from "../../hooks/usePageMeta";

const CONTENT = [
  { name: "Events", type: "GamEvents", page: "/events" },
  { name: "Announcements", type: "Announcement", page: "/announcements" },
  { name: "Current programmes", type: "GamHero", page: "/ministries" },
  { name: "Apostle David’s story", type: "Visionary", page: "/leadership/apostle-david-owusu" },
  { name: "Declarations", type: "Declarations", page: "/prayer" },
  { name: "GAM Care", type: "GAMcare", page: "/care" },
  { name: "Membership classes", type: "Membership", page: "/membership" },
];

export default function AdminContent() {
  usePageMeta("Ministry CMS");
  return (
    <>
      <WorkspaceHeading
        title="Ministry CMS"
        intro="Public pages are edited in Contentful. Changes appear on the website within about ten minutes."
        action={<ButtonLink to="https://app.contentful.com/">Open Contentful</ButtonLink>}
      />
      <Table
        caption="Content managed in Contentful"
        rows={CONTENT}
        rowKey={(row) => row.type}
        empty=""
        columns={[
          { label: "Content", cell: (row) => row.name },
          { label: "Content type in Contentful", cell: (row) => row.type },
          { label: "", cell: (row) => <ButtonLink to={row.page} variant="text">View page</ButtonLink> },
        ]}
      />
    </>
  );
}
