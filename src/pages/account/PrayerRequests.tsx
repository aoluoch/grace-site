import { Lock } from "lucide-react";
import { Paged } from "../../components/Paged";
import { WorkspaceHeading } from "../../components/Workspace";
import { StatusBadge } from "../../components/ui/Badge";
import { ButtonLink } from "../../components/ui/Button";
import { Notice } from "../../components/ui/Notice";
import { Table } from "../../components/ui/Table";
import { usePaged } from "../../hooks/usePaged";
import { usePageMeta } from "../../hooks/usePageMeta";
import { myRequests } from "../../lib/account";
import type { RequestRow } from "../../lib/records";
import { shortDate } from "../../lib/events";
import { KIND_LABEL } from "../../lib/status";

export default function PrayerRequests() {
  usePageMeta("Prayer and care requests");
  const requests = usePaged<RequestRow>("my-prayer", myRequests(["prayer", "counselling", "testimony"]), { size: 20 });
  return (
    <>
      <WorkspaceHeading
        serif
        title="Prayer and care"
        intro="Follow the status of your own requests and testimonies."
        action={<ButtonLink to="/prayer/request">Request prayer</ButtonLink>}
      />
      <Notice icon={Lock} title="Private records">
        Only you and authorized ministry staff can see these. Status shows our progress, not a
        spiritual outcome.
      </Notice>
      <Paged list={requests} what="your requests">
        {(data) => (
          <Table
            caption="Your prayer and care requests"
            rows={data}
            rowKey={(row) => row.id}
            empty="Requests you send while signed in appear here."
            columns={[
              { label: "Reference", cell: (row) => row.reference },
              { label: "Type", cell: (row) => KIND_LABEL[row.kind] },
              { label: "Sent", cell: (row) => shortDate(new Date(row.created_at)) },
              { label: "Status", cell: (row) => <StatusBadge status={row.status} /> },
            ]}
          />
        )}
      </Paged>
    </>
  );
}
