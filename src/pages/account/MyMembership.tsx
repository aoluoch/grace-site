import { Paged } from "../../components/Paged";
import { WorkspaceHeading } from "../../components/Workspace";
import { StatusBadge } from "../../components/ui/Badge";
import { ButtonLink } from "../../components/ui/Button";
import { Table } from "../../components/ui/Table";
import { usePaged } from "../../hooks/usePaged";
import { usePageMeta } from "../../hooks/usePageMeta";
import { myRequests } from "../../lib/account";
import type { RequestRow } from "../../lib/records";
import { shortDate } from "../../lib/events";

export default function MyMembership() {
  usePageMeta("My membership");
  const applications = usePaged<RequestRow>("my-membership", myRequests(["membership"]), { size: 20 });
  return (
    <>
      <WorkspaceHeading
        serif
        title="My membership"
        intro="Follow your membership application."
        action={<ButtonLink to="/membership/apply">Apply for membership</ButtonLink>}
      />
      <Paged list={applications} what="your application">
        {(data) => (
          <Table
            caption="Your membership applications"
            rows={data}
            rowKey={(row) => row.id}
            empty="You have not sent an application yet."
            columns={[
              { label: "Reference", cell: (row) => row.reference },
              { label: "Sent", cell: (row) => shortDate(new Date(row.created_at)) },
              { label: "Status", cell: (row) => <StatusBadge status={row.status} /> },
            ]}
          />
        )}
      </Paged>
    </>
  );
}
