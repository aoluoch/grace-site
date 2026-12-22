import { Paged } from "../../components/Paged";
import { WorkspaceHeading } from "../../components/Workspace";
import { ButtonLink } from "../../components/ui/Button";
import { Table } from "../../components/ui/Table";
import { usePaged } from "../../hooks/usePaged";
import { usePageMeta } from "../../hooks/usePageMeta";
import type { MediaRow } from "../../lib/records";
import { supabase } from "../../lib/supabase";

type Saved = { media: Pick<MediaRow, "id" | "slug" | "kind" | "title" | "speaker"> | null };

const FORMAT = { video: "Video", audio: "Audio", devotional: "Reading", gallery: "Photo" };

export default function SavedMedia() {
  usePageMeta("Saved media");
  const saved = usePaged<Saved>(
    "my-saved",
    (from, to) =>
      supabase
        .from("saved_media")
        .select("media(id, slug, kind, title, speaker)")
        .order("created_at", { ascending: false })
        .order("media_id")
        .range(from, to),
    { size: 20 },
  );
  return (
    <>
      <WorkspaceHeading
        serif
        title="Saved media"
        intro="Return to sermons and readings you saved for later."
        action={<ButtonLink to="/sermons">Browse sermons</ButtonLink>}
      />
      <Paged list={saved} what="your saved media">
        {(data) => (
          <Table
            caption="Your saved media"
            // Items the ministry has since unpublished come back empty.
            rows={data.flatMap(({ media }) => (media ? [media] : []))}
            rowKey={(row) => row.id}
            empty="You have not saved anything yet."
            columns={[
              { label: "Title", cell: (row) => row.title },
              { label: "Speaker", cell: (row) => row.speaker ?? "—" },
              { label: "Format", cell: (row) => FORMAT[row.kind] },
              {
                label: "",
                cell: (row) => (
                  <ButtonLink to={`/${row.kind === "devotional" ? "devotionals" : "sermons"}/${row.slug}`} variant="text">
                    Open<span className="sr-only"> {row.title}</span>
                  </ButtonLink>
                ),
              },
            ]}
          />
        )}
      </Paged>
    </>
  );
}
