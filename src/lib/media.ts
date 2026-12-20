import { type MediaRow, rows } from "./records";
import { supabase } from "./supabase";

export const MEDIA_COLUMNS =
  "id, slug, kind, title, speaker, topic, scripture, description, body, video_id, audio_url, image_path, image_alt, published, published_at, created_at";

export const publishedMedia = (kinds: MediaRow["kind"][]) =>
  rows<MediaRow[]>(
    supabase
      .from("media")
      .select(MEDIA_COLUMNS)
      .eq("published", true)
      .in("kind", kinds)
      .order("published_at", { ascending: false })
      .limit(200),
  );

export const mediaBySlug = (slug: string) =>
  rows<MediaRow | null>(
    supabase.from("media").select(MEDIA_COLUMNS).eq("slug", slug).eq("published", true).maybeSingle(),
  );
