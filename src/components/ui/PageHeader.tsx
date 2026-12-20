import type { ReactNode } from "react";
import { type ContentImage, imageUrl } from "../../lib/content";

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  intro?: ReactNode;
  /** With an image the header is navy; without one it is ivory. */
  image?: string | ContentImage | null;
  imageAlt?: string;
}

export function PageHeader({ eyebrow, title, intro, image, imageAlt = "" }: PageHeaderProps) {
  const dark = Boolean(image);
  const source = typeof image === "string" ? image : image ? imageUrl(image, 800) : null;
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
        {source && (
          <img
            src={source}
            alt={imageAlt}
            width={400}
            height={225}
            className="h-[225px] w-full shrink-0 object-cover md:w-[300px] lg:w-[400px]"
          />
        )}
      </div>
    </header>
  );
}
