import { Check } from "lucide-react";
import { useEffect, useRef } from "react";
import { ButtonLink } from "./ui/Button";
import { Badge } from "./ui/Badge";

export interface SuccessContent {
  eyebrow: string;
  title: string;
  body: string;
  action: { label: string; to: string };
}

export function SuccessCard({
  eyebrow,
  title,
  body,
  action,
  reference,
}: SuccessContent & { reference?: string | null }) {
  const heading = useRef<HTMLHeadingElement>(null);
  // Moves screen readers and the view to the confirmation.
  useEffect(() => {
    heading.current?.focus();
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  return (
    <section className="bg-ivory">
      <div className="container-page py-10 lg:py-[46px]">
        <div className="flex flex-col items-start gap-3.5 rounded-lg border border-line bg-white p-6 lg:p-7">
          <Check size={24} className="text-success" aria-hidden="true" />
          <p className="label-caps text-muted">{eyebrow}</p>
          <h1
            ref={heading}
            tabIndex={-1}
            className="font-serif text-[34px] leading-[1.12] tracking-display outline-none lg:text-[45px]"
          >
            {title}
          </h1>
          <p className="text-base leading-[23px] text-muted">{body}</p>
          {reference && <Badge tone="gold">Your reference: {reference}</Badge>}
          <div className="flex flex-wrap gap-2">
            <ButtonLink to={action.to}>{action.label}</ButtonLink>
            <ButtonLink to="/" variant="outline">
              Back to home
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
