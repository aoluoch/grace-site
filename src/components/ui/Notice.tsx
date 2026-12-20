import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function Notice({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 rounded-md bg-mist px-4 py-3.5 text-[13px] leading-[19px] text-navy">
      <Icon size={20} strokeWidth={1.65} absoluteStrokeWidth className="shrink-0" aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <p className="font-semibold">{title}</p>
        {children && <div className="text-muted">{children}</div>}
      </div>
    </div>
  );
}
