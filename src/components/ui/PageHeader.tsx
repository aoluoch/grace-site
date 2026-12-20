import type { ReactNode } from "react";
import { type ContentImage, imageUrl } from "../../lib/content";

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  intro?: ReactNode;
  /** With an image the header is navy; without one it is ivory. */
  image?: string | ContentImage | null;
  imageAlt?: string;
  /** Holds the image's place while it is on its way, so the page stays still. */
  imagePending?: boolean;
}

// Most posters and portraits are close to 4:5. Images are never cropped.
const frame = "w-full max-w-[400px] shrink-0 self-start md:w-[300px] lg:w-[360px]";

export function PageHeader({
  eyebrow,
  title,
  intro,
  image,
  imageAlt = "",
  imagePending = false,
}: PageHeaderProps) {
  const dark = Boolean(image) || imagePending;
  const size = image && typeof image === "object" ? image : null;
  const source = typeof image === "string" ? image : size && imageUrl(size, 800);
  // "auto" gives way to the file's own shape once it has loaded.
  const ratio = size?.width && size.height ? `${size.width} / ${size.height}` : "auto 968 / 1280";
  return (
    <header className={dark ? "bg-navy text-white" : "bg-ivory"}>
      <div className="container-page flex flex-col gap-6 py-10 md:flex-row lg:py-[46px]">
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <p className={`label-caps ${dark ? "text-gold" : "text-muted"}`}>{eyebrow}</p>
          <h1 className="font-serif text-[36px] leading-[1.12] tracking-display text-balance lg:text-[52px]">
            {title}
          </h1>
          {intro && (
            <div className={`text-base leading-[23px] ${dark ? "text-pale" : "text-muted"}`}>
              {intro}
            </div>
          )}
        </div>
        {source ? (
          <img
            src={source}
            alt={imageAlt}
            style={{ aspectRatio: ratio }}
            className={`${frame} h-auto bg-white/5 object-contain`}
          />
        ) : (
          imagePending && <div className={`${frame} aspect-[4/5] bg-white/5`} aria-hidden="true" />
        )}
      </div>
    </header>
  );
}
