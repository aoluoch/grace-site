import { useState } from "react";
import { Stars } from "../../../components/Reviews";
import { Paged } from "../../../components/Paged";
import { WorkspaceHeading } from "../../../components/Workspace";
import { StatusBadge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { SelectField } from "../../../components/ui/Field";
import { Table } from "../../../components/ui/Table";
import { FormProblem } from "../../../components/Form";
import { usePaged } from "../../../hooks/usePaged";
import { usePageMeta } from "../../../hooks/usePageMeta";
import { call } from "../../../lib/records";
import { supabase } from "../../../lib/supabase";

interface Row {
  id: string;
  display_name: string;
  rating: number;
  body: string | null;
  status: string;
  product: { name: string };
}

export default function AdminReviews() {
  usePageMeta("Reviews");
  const [status, setStatus] = useState("pending");
  const [problem, setProblem] = useState<string | null>(null);
  const reviews = usePaged<Row>(`admin-reviews:${status}`, (from, to) =>
    supabase.from("reviews").select("id, display_name, rating, body, status, product:products(name)").eq("status", status).order("created_at", { ascending: false }).order("id").range(from, to),
  );
  const moderate = async (id: string, next: string) => {
    const { error } = await call("moderate_review", { p_id: id, p_status: next });
    setProblem(error);
    if (!error) reviews.reload();
  };
  return (
    <>
      <WorkspaceHeading title="Reviews" intro="Every review comes from someone who bought the item. Approve fair criticism too, so customers can trust the ratings." />
      <SelectField label="Show" value={status} onChange={(e) => { reviews.go(0); setStatus(e.target.value); }}>
        <option value="pending">Waiting for approval</option>
        <option value="approved">Approved</option>
        <option value="rejected">Hidden</option>
      </SelectField>
      <FormProblem message={problem} />
      <Paged list={reviews} what="reviews">
        {(data) => (
          <Table
            caption="Reviews"
            rows={data}
            rowKey={(row) => row.id}
            empty="Nothing here."
            columns={[
              { label: "Product", cell: (row) => row.product.name },
              { label: "Rating", cell: (row) => <Stars rating={row.rating} /> },
              { label: "Review", cell: (row) => <>{row.body ?? "No comment"} <span className="text-muted">— {row.display_name}</span></> },
              { label: "Status", cell: (row) => (row.status === "pending" ? "Waiting" : <StatusBadge status={row.status} />) },
              {
                label: "",
                cell: (row) => (
                  <span className="flex gap-4">
                    {row.status !== "approved" && <Button variant="text" onClick={() => moderate(row.id, "approved")}>Approve</Button>}
                    {row.status !== "rejected" && <Button variant="text" onClick={() => moderate(row.id, "rejected")}>Hide</Button>}
                  </span>
                ),
              },
            ]}
          />
        )}
      </Paged>
    </>
  );
}
