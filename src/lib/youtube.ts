/** The 11-character video ID from any usual YouTube link, or null. */
export function youtubeId(link: string): string | null {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m)\./, "");
  const path = url.pathname.split("/").filter(Boolean);
  const id =
    host === "youtu.be"
      ? path[0]
      : host === "youtube.com" || host === "youtube-nocookie.com"
        ? (url.searchParams.get("v") ??
          (["live", "embed", "shorts"].includes(path[0]) ? path[1] : undefined))
        : undefined;
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
}
