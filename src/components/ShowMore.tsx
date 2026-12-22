import { type ReactNode, useState } from "react";
import { Button } from "./ui/Button";

/** Shows the first part of a long list, so a page never draws hundreds of cards at once. */
export function ShowMore<T>({ items, size = 24, children }: { items: T[]; size?: number; children: (shown: T[]) => ReactNode }) {
  const [count, setCount] = useState(size);
  return (
    <>
      {children(items.slice(0, count))}
      {items.length > count && (
        <div className="flex flex-wrap items-center gap-3 text-[13px]">
          <Button variant="outline" onClick={() => setCount(count + size)}>Show more</Button>
          <span className="text-muted">Showing {count} of {items.length}</span>
        </div>
      )}
    </>
  );
}
