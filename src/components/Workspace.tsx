import type { ReactNode } from "react";
import { ContentError } from "./ContentError";

/** Heading for account and admin screens. */
export function WorkspaceHeading({
  title,
  intro,
  action,
  serif = false,
}: {
  title: string;
  intro?: string;
  action?: ReactNode;
  serif?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 flex-1 basis-72 flex-col gap-1.5">
        <h1
          className={
            serif
              ? "font-serif text-[32px] leading-[1.12] tracking-display lg:text-[40px]"
              : "text-[28px] leading-tight font-bold lg:text-[34px]"
          }
        >
          {title}
        </h1>
        {intro && <p className="text-sm leading-5 text-muted">{intro}</p>}
      </div>
      {action}
    </div>
  );
}

/** A white panel. */
export function Panel({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-lg border border-line bg-white p-5">
      {title && <h2 className="text-lg leading-6 font-semibold">{title}</h2>}
      {children}
    </section>
  );
}

/** Shows loading and error states until there is data. */
export function Loaded<T>({
  state,
  what,
  children,
}: {
  state: { status: "loading" | "ready" | "error"; data: T | null };
  what: string;
  children: (data: T) => ReactNode;
}) {
  if (state.status === "loading") {
    return <p className="text-sm text-muted" aria-busy="true">Loading…</p>;
  }
  if (state.status === "error" || state.data === null) return <ContentError what={what} />;
  return children(state.data);
}
