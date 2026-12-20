import type { ReactNode } from "react";

type Tone = "white" | "ivory" | "navy" | "wine";

const tones: Record<Tone, string> = {
  white: "bg-white",
  ivory: "bg-ivory",
  navy: "bg-navy text-white",
  wine: "bg-wine text-white",
};

interface SectionProps {
  id?: string;
  tone?: Tone;
  eyebrow?: string;
  title?: ReactNode;
  intro?: string;
  children?: ReactNode;
}

/** A full-width band with an optional label, heading and introduction. */
export function Section({
  id,
  tone = "white",
  eyebrow,
  title,
  intro,
  children,
}: SectionProps) {
  const dark = tone === "navy" || tone === "wine";
  return (
    <section id={id} className={tones[tone]}>
      <div className="container-page flex flex-col gap-6 py-10 lg:py-14">
        {eyebrow && (
          <p className={`label-caps ${dark ? "text-gold" : "text-muted"}`}>{eyebrow}</p>
        )}
        {title && (
          <h2 className="font-serif text-[32px] leading-[1.12] tracking-display lg:text-[42px]">
            {title}
          </h2>
        )}
        {intro && (
          <p className={`text-base leading-[23px] ${dark ? "text-pale" : "text-muted"}`}>
            {intro}
          </p>
        )}
        {children}
      </div>
    </section>
  );
}
