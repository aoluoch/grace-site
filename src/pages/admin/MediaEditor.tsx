import { type FormEvent, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ConfirmButton } from "../../components/ConfirmButton";
import { FormProblem } from "../../components/Form";
import { Loaded, Panel, WorkspaceHeading } from "../../components/Workspace";
import { Button, ButtonLink } from "../../components/ui/Button";
import { Checkbox, Options, SelectField, TextArea, TextField } from "../../components/ui/Field";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { MEDIA_COLUMNS } from "../../lib/media";
import { type MediaRow, mediaUrl, rows } from "../../lib/records";
import { readForm } from "../../lib/submit";
import { supabase } from "../../lib/supabase";
import { youtubeId } from "../../lib/youtube";
import { MEDIA_KIND } from "./mediaKinds";

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const slugify = (title: string) =>
  title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90) || "media";

function Editor({ item }: { item: MediaRow | null }) {
  const navigate = useNavigate();
  const [kind, setKind] = useState<MediaRow["kind"]>(item?.kind ?? "video");
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = readForm(form);
    const text = (name: string) => String(values[name] ?? "").trim() || null;
    const file = new FormData(form).get("image");
    const upload = file instanceof File && file.size > 0 ? file : null;
    const title = text("title");
    const publish = values.published === true;
    const video = kind === "video" && text("video") ? youtubeId(String(text("video"))) : null;

    if (!title) return setProblem("Add a title.");
    if (kind === "video" && text("video") && !video) return setProblem("That doesn’t look like a YouTube link.");
    if (text("audio_url") && !String(text("audio_url")).startsWith("https://")) return setProblem("The audio link must start with https://");
    if (upload && !EXTENSIONS[upload.type]) return setProblem("Use a JPG, PNG or WebP image.");
    if (upload && upload.size > 5 * 1024 * 1024) return setProblem("Use an image smaller than 5 MB.");
    if (publish) {
      const missing =
        (kind === "video" && !video && "Add a YouTube link before publishing.") ||
        (kind === "audio" && !text("audio_url") && "Add an audio link before publishing.") ||
        (kind === "devotional" && !text("body") && "Add the reading before publishing.") ||
        (kind === "gallery" && !upload && !item?.image_path && "Add a photo before publishing.") ||
        (kind === "gallery" && !text("image_alt") && "Describe the photo before publishing, for people who can’t see it.");
      if (missing) return setProblem(missing);
    }

    setPending(true);
    setProblem(null);
    let imagePath = item?.image_path ?? null;
    if (upload) {
      // A random name, so uploads never overwrite each other.
      const path = `gallery/${crypto.randomUUID()}.${EXTENSIONS[upload.type]}`;
      const { error } = await supabase.storage.from("media").upload(path, upload, { contentType: upload.type, cacheControl: "31536000" });
      if (error) {
        setPending(false);
        return setProblem("The photo did not upload. Please try again.");
      }
      imagePath = path;
    }

    const row = {
      kind,
      title,
      speaker: text("speaker"),
      topic: text("topic"),
      scripture: text("scripture"),
      description: text("description"),
      body: text("body"),
      video_id: video,
      audio_url: text("audio_url"),
      image_path: imagePath,
      image_alt: text("image_alt"),
      published: publish,
    };
    const { error } = item
      ? await supabase.from("media").update(row).eq("id", item.id)
      : await supabase.from("media").insert({ ...row, slug: `${slugify(title)}-${crypto.randomUUID().slice(0, 6)}` });
    setPending(false);
    if (error) return setProblem("We couldn’t save that. Please check the details and try again.");
    navigate("/admin/media");
  };

  const remove = async () => {
    if (!item) return null;
    const { error } = await supabase.from("media").delete().eq("id", item.id);
    if (error) return "We couldn’t delete that. Please try again.";
    if (item.image_path) await supabase.storage.from("media").remove([item.image_path]);
    navigate("/admin/media");
    return null;
  };

  return (
    <>
      <WorkspaceHeading title={item ? "Edit media" : "Add media"} intro="Drafts are visible to content managers only." />
      <Panel>
        <form onSubmit={save} className="flex flex-col gap-4">
          <SelectField label="Format" value={kind} onChange={(event) => setKind(event.target.value as MediaRow["kind"])}>
            <Options values={MEDIA_KIND} />
          </SelectField>
          <TextField label="Title" name="title" maxLength={160} defaultValue={item?.title} />
          {kind !== "gallery" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label={kind === "devotional" ? "Author" : "Speaker"} name="speaker" maxLength={120} defaultValue={item?.speaker ?? ""} />
              <TextField label="Topic" name="topic" maxLength={80} defaultValue={item?.topic ?? ""} />
            </div>
          )}
          {kind === "video" && (
            <TextField label="YouTube link" name="video" placeholder="https://www.youtube.com/watch?v=…" defaultValue={item?.video_id ? `https://youtu.be/${item.video_id}` : ""} />
          )}
          {kind === "audio" && (
            <TextField label="Audio link" name="audio_url" type="url" maxLength={500} placeholder="https://…" defaultValue={item?.audio_url ?? ""} hint="Opens in a new tab for listeners." />
          )}
          {(kind === "video" || kind === "audio") && (
            <TextArea label="Description" name="description" maxLength={1000} defaultValue={item?.description ?? ""} />
          )}
          {kind === "devotional" && (
            <>
              <TextField label="Scripture" name="scripture" maxLength={120} placeholder="Psalm 23:1–6" defaultValue={item?.scripture ?? ""} />
              <TextArea label="Reading" name="body" rows={14} maxLength={20000} defaultValue={item?.body ?? ""} />
            </>
          )}
          {kind === "gallery" && (
            <>
              {item?.image_path && <img src={mediaUrl(item.image_path)} alt={item.image_alt ?? ""} className="max-h-60 w-fit rounded-md" />}
              <TextField label={item?.image_path ? "Replace photo" : "Photo"} name="image" type="file" accept="image/jpeg,image/png,image/webp" hint="JPG, PNG or WebP, up to 5 MB. Only use photos of people who agreed." />
              <TextField label="Describe the photo" name="image_alt" maxLength={200} defaultValue={item?.image_alt ?? ""} hint="Read aloud to people who can’t see it." />
            </>
          )}
          <Checkbox label="Published on the website" name="published" defaultChecked={item?.published} />
          <FormProblem message={problem} />
          <div className="flex flex-wrap items-center gap-4">
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
            <ButtonLink to="/admin/media" variant="outline">Cancel</ButtonLink>
            {item && (
              <ConfirmButton label="Delete" title={`Delete “${item.title}”?`} confirmLabel="Delete for good" onConfirm={remove}>
                This cannot be undone. To hide it instead, untick “Published on the website”.
              </ConfirmButton>
            )}
          </div>
        </form>
      </Panel>
    </>
  );
}

export default function MediaEditor() {
  const { id = "new" } = useParams();
  usePageMeta("Edit media");
  const item = useLoad(`media-edit:${id}`, async () => ({
    row: id === "new" ? null : await rows<MediaRow>(supabase.from("media").select(MEDIA_COLUMNS).eq("id", id).single()),
  }));
  return (
    <Loaded state={item} what="this item">
      {({ row }) => <Editor key={id} item={row} />}
    </Loaded>
  );
}
