import { FUNDS } from "../../../supabase/functions/pay/validate.ts";
import { Loaded, WorkspaceHeading } from "../../components/Workspace";
import { StatusBadge } from "../../components/ui/Badge";
import { ButtonLink } from "../../components/ui/Button";
import { Table } from "../../components/ui/Table";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { shortDate } from "../../lib/events";
import { kes } from "../../lib/price";
import { call } from "../../lib/records";

interface Gift {
  reference: string;
  fund: keyof typeof FUNDS;
  amount: number;
  status: string;
  created_at: string;
}

export default function GivingHistory() {
  usePageMeta("Giving history");
  const gifts = useLoad("my-gifts", async () => {
    const { data, error } = await call<Gift[]>("my_gifts");
    if (error !== null) throw new Error(error);
    return data;
  });
  return (
    <>
      <WorkspaceHeading serif title="Giving history" intro="Gifts you made online while signed in. These are separate from shop orders." action={<ButtonLink to="/giving/online">Give online</ButtonLink>} />
      <Loaded state={gifts} what="your giving history">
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
      </Loaded>
    </>
  );
}
