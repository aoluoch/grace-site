import type { LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { Link } from "react-router-dom";

type Variant = "primary" | "gold" | "outline" | "outline-light" | "white" | "text";

const base =
  "inline-flex min-h-11 items-center gap-2 rounded-[5px] py-3 text-[13px] leading-[19px] font-semibold transition-colors disabled:opacity-40";

const variants: Record<Variant, string> = {
  primary: "bg-navy px-[18px] text-white hover:bg-dark",
  gold: "bg-gold px-[18px] text-navy hover:bg-soft-gold",
  outline: "border border-line px-[18px] text-navy hover:border-navy",
  "outline-light": "border border-pale px-[18px] text-white hover:bg-white/10",
  white: "bg-white px-[18px] text-navy hover:bg-mist",
  text: "text-navy underline-offset-4 hover:underline",
};

interface Look {
  variant?: Variant;
  icon?: LucideIcon;
  children: ReactNode;
}

const content = (children: ReactNode, Icon?: LucideIcon) => (
  <>
    {children}
    {Icon && <Icon size={16} strokeWidth={1.65} absoluteStrokeWidth aria-hidden="true" />}
  </>
);

/** A link styled as a button. Handles in-site, external, email and phone links. */
export function ButtonLink({
  to,
  variant = "primary",
  icon,
  children,
}: Look & { to: string }) {
  const className = `${base} ${variants[variant]}`;
  if (to.startsWith("/") || to.startsWith("#")) {
    return (
      <Link to={to} className={className}>
        {content(children, icon)}
      </Link>
    );
  }
  const external = to.startsWith("http");
  return (
    <a
      href={to}
      className={className}
      {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
    >
      {content(children, icon)}
      {external && <span className="sr-only"> (opens in a new tab)</span>}
    </a>
  );
}

export function Button({
  variant = "primary",
  icon,
  children,
  type = "button",
  ...props
}: Look & Omit<ComponentProps<"button">, "className">) {
  return (
    <button type={type} className={`${base} ${variants[variant]}`} {...props}>
      {content(children, icon)}
    </button>
  );
}
