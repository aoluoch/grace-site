import { FUNDS } from "../../../supabase/functions/pay/validate.ts";
import { Paged } from "../../components/Paged";
import { WorkspaceHeading } from "../../components/Workspace";
import { StatusBadge } from "../../components/ui/Badge";
import { ButtonLink } from "../../components/ui/Button";
import { Table } from "../../components/ui/Table";
import { usePaged } from "../../hooks/usePaged";
import { usePageMeta } from "../../hooks/usePageMeta";
import { shortDate } from "../../lib/events";
import { kes } from "../../lib/price";
import { supabase } from "../../lib/supabase";

interface Gift {
  reference: string;
  fund: keyof typeof FUNDS;
  amount: number;
  status: string;
  created_at: string;
}

export default function GivingHistory() {
  usePageMeta("Giving history");
  const gifts = usePaged<Gift>(
    "my-gifts",
    (from, to) => supabase.rpc("my_gifts").order("created_at", { ascending: false }).order("reference").range(from, to),
    { size: 20 },
  );
  return (
    <>
      <WorkspaceHeading serif title="Giving history" intro="Gifts you made online while signed in. These are separate from shop orders." action={<ButtonLink to="/giving/online">Give online</ButtonLink>} />
      <Paged list={gifts} what="your giving history">
        {(data) => (
          <Table
            caption="Your gifts"
            rows={data}
            rowKey={(row) => row.reference}
            empty="You have not given online yet."
            columns={[
              { label: "Reference", cell: (row) => row.reference },
              { label: "Category", cell: (row) => FUNDS[row.fund] },
              { label: "Date", cell: (row) => shortDate(new Date(row.created_at)) },
              { label: "Amount", cell: (row) => kes(row.amount) },
              { label: "Status", cell: (row) => <StatusBadge status={row.status} /> },
            ]}
          />
        )}
      </Paged>
    </>
  );
}
