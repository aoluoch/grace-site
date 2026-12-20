import { ArrowRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { ButtonLink } from "./Button";

interface CardProps {
  title: string;
  icon?: LucideIcon;
  children?: ReactNode;
  action?: { label: string; to: string };
}

export function Card({ title, icon: Icon, children, action }: CardProps) {
  return (
    <article className="flex flex-col items-start gap-2.5 rounded-lg border border-line bg-white p-5">
      {Icon && <Icon size={24} strokeWidth={1.65} aria-hidden="true" />}
      <h3 className="font-serif text-[23px] leading-[26px]">{title}</h3>
      {children && (
        <div className="w-full text-sm leading-5 text-muted">{children}</div>
      )}
      {action && (
        <ButtonLink to={action.to} variant="text" icon={ArrowRight}>
          {action.label}
        </ButtonLink>
      )}
    </article>
  );
}

export function CardGrid({
  columns = 3,
  children,
}: {
  columns?: 2 | 3;
  children: ReactNode;
}) {
  const layout = columns === 2 ? "md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3";
  return <div className={`grid gap-4 ${layout}`}>{children}</div>;
}
