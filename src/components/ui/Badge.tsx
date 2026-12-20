import type { ReactNode } from "react";
import { statusOf, type Tone } from "../../lib/status";

const tones: Record<Tone, string> = {
  gold: "bg-soft-gold text-navy",
  green: "bg-success text-white",
  wine: "bg-wine text-white",
  mist: "bg-mist text-navy",
};

export function Badge({ tone = "mist", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-block rounded-[4px] px-[9px] py-[5px] text-[11px] leading-4 font-semibold whitespace-nowrap ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const { label, tone } = statusOf(status);
  return <Badge tone={tone}>{label}</Badge>;
}
