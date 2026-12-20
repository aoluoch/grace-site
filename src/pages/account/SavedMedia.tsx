import { Loaded, WorkspaceHeading } from "../../components/Workspace";
import { ButtonLink } from "../../components/ui/Button";
import { Table } from "../../components/ui/Table";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { type MediaRow, rows } from "../../lib/records";
import { supabase } from "../../lib/supabase";

type Saved = { media: Pick<MediaRow, "id" | "slug" | "kind" | "title" | "speaker"> | null };

const FORMAT = { video: "Video", audio: "Audio", devotional: "Reading", gallery: "Photo" };

export default function SavedMedia() {
  usePageMeta("Saved media");
  const saved = useLoad("my-saved", async () =>
    (
      await rows<Saved[]>(
        supabase
          .from("saved_media")
          .select("media(id, slug, kind, title, speaker)")
          .order("created_at", { ascending: false }),
      )
      // Items the ministry has since unpublished come back empty.
    ).flatMap(({ media }) => (media ? [media] : [])),
  );
  return (
    <>
      <WorkspaceHeading
        serif
        title="Saved media"
        intro="Return to sermons and readings you saved for later."
        action={<ButtonLink to="/sermons">Browse sermons</ButtonLink>}
      />
      <Loaded state={saved} what="your saved media">
        {(data) => (
          <Table
            caption="Your saved media"
            rows={data}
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
      </Loaded>
    </>
  );
}
