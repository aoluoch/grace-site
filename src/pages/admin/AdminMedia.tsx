import { Loaded, WorkspaceHeading } from "../../components/Workspace";
import { Badge } from "../../components/ui/Badge";
import { ButtonLink } from "../../components/ui/Button";
import { Table } from "../../components/ui/Table";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { MEDIA_SUMMARY_COLUMNS, type MediaSummary } from "../../lib/media";
import { allRows } from "../../lib/records";
import { MEDIA_KIND } from "./mediaKinds";
import { supabase } from "../../lib/supabase";

export default function AdminMedia() {
  usePageMeta("Media library");
  const media = useLoad("admin-media", () =>
    allRows<MediaSummary>((from, to) => supabase.from("media").select(MEDIA_SUMMARY_COLUMNS).order("created_at", { ascending: false }).order("id").range(from, to)),
  );
  return (
    <>
      <WorkspaceHeading
        title="Media library"
        intro="Manage sermons, audio, devotionals and gallery photographs."
        action={<ButtonLink to="/admin/media/new">Add media</ButtonLink>}
      />
      <Loaded state={media} what="the media library">
        {(data) => (
          <Table
            caption="Media"
            rows={data}
            rowKey={(row) => row.id}
            empty="Nothing has been added yet."
            columns={[
              { label: "Title", cell: (row) => row.title },
              { label: "Format", cell: (row) => MEDIA_KIND[row.kind] },
              { label: "Status", cell: (row) => <Badge tone={row.published ? "green" : "gold"}>{row.published ? "Published" : "Draft"}</Badge> },
              { label: "", cell: (row) => <ButtonLink to={`/admin/media/${row.id}`} variant="text">Edit<span className="sr-only"> {row.title}</span></ButtonLink> },
            ]}
          />
        )}
      </Loaded>
    </>
  );
}
