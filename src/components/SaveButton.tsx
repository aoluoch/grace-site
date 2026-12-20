import { Heart } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLoad } from "../hooks/useLoad";
import { rows } from "../lib/records";
import { useSession } from "../lib/session";
import { supabase } from "../lib/supabase";
import { Button } from "./ui/Button";

export function SaveButton({ mediaId, path }: { mediaId: string; path: string }) {
  const navigate = useNavigate();
  const { session } = useSession();
  const [busy, setBusy] = useState(false);
  const user = session?.user.id ?? "";
  const saved = useLoad(`saved:${user}:${mediaId}`, async () =>
    user
      ? (await rows<unknown[]>(
          supabase.from("saved_media").select("media_id").eq("media_id", mediaId),
        )).length > 0
      : false,
  );

  const toggle = async () => {
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(path)}`);
      return;
    }
    setBusy(true);
    await (saved.data
      ? supabase.from("saved_media").delete().eq("media_id", mediaId)
      : supabase.from("saved_media").insert({ media_id: mediaId }));
    setBusy(false);
    saved.reload();
  };

  return (
    <Button variant="outline" icon={Heart} onClick={toggle} disabled={busy} aria-pressed={saved.data ?? false}>
      {saved.data ? "Saved" : "Save"}
    </Button>
  );
}
