import { Play } from "lucide-react";
import { useState } from "react";

/**
 * Third-party media that loads only after the visitor asks for it, so YouTube,
 * Instagram and TikTok receive nothing from a page view.
 */
export function Embed({
  src,
  title,
  provider,
  className = "aspect-video",
}: {
  src: string;
  title: string;
  provider: "YouTube" | "Instagram" | "TikTok";
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  if (open) {
    return (
      <iframe
        src={src}
        title={title}
        className={`w-full border-0 bg-dark ${className}`}
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className={`group flex w-full flex-col items-center justify-center gap-3 bg-mist p-6 text-navy ${className}`}
    >
      <span className="flex size-14 items-center justify-center rounded-full bg-navy text-white transition-colors group-hover:bg-wine">
        <Play size={22} aria-hidden="true" />
      </span>
      <span className="text-center text-sm font-semibold">{title}</span>
      <span className="text-xs text-muted">Select to load from {provider}</span>
    </button>
  );
}
