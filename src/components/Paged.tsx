import { type ReactNode, useRef } from "react";
import type { usePaged } from "../hooks/usePaged";
import { Button } from "./ui/Button";
import { Loaded } from "./Workspace";

export function Pager({ page, more, busy = false, onPage }: { page: number; more: boolean; busy?: boolean; onPage: (page: number) => void }) {
  if (page === 0 && !more) return null;
  return (
    <nav aria-label="Pages" className="flex items-center gap-3 text-[13px]">
      <Button variant="outline" disabled={busy || page === 0} onClick={() => onPage(page - 1)}>Previous</Button>
      <span role="status">Page {page + 1}</span>
      <Button variant="outline" disabled={busy || !more} onClick={() => onPage(page + 1)}>Next</Button>
    </nav>
  );
}

/** One page of a long list from `usePaged`, with its loading and error states and page buttons. */
export function Paged<T>({
  list,
  what,
  children,
}: {
  list: ReturnType<typeof usePaged<T>>;
  what: string;
  children: (rows: T[]) => ReactNode;
}) {
  const top = useRef<HTMLDivElement>(null);
  return (
    <Loaded state={list} what={what}>
      {(rows) => (
        <div ref={top} className="flex scroll-mt-28 flex-col gap-4">
          <div aria-busy={list.busy} className={`flex flex-col gap-4 ${list.busy ? "opacity-60" : ""}`}>{children(rows)}</div>
          <Pager
            page={list.page}
            more={list.more}
            busy={list.busy}
            onPage={(page) => {
              list.go(page);
              top.current?.scrollIntoView({ block: "start" });
            }}
          />
        </div>
      )}
    </Loaded>
  );
}
