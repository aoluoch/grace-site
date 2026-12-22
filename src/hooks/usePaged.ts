import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { rows } from "../lib/records";
import { useLoad } from "./useLoad";

/**
 * A long list, loaded one page at a time. The page number is kept in the
 * address, so Back returns to the same place.
 *
 * `query` gets the first and last row to ask for. It must sort by something
 * unique (add the id last), or rows can repeat or go missing between pages.
 */
export function usePaged<T>(
  key: string,
  query: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>,
  { size = 50, param = "page" }: { size?: number; param?: string } = {},
) {
  const [params, setParams] = useSearchParams();
  const page = Math.max(0, (Number.parseInt(params.get(param) ?? "1", 10) || 1) - 1);
  // One row more than fits shows whether there is another page.
  const load = useLoad(`${key}|${page}`, () => rows<T[]>(query(page * size, page * size + size)));

  // The last page stays in view, dimmed, until the next one arrives.
  const [held, setHeld] = useState<T[] | null>(null);
  if (load.data && load.data !== held) setHeld(load.data);
  const found = load.data ?? (load.status === "loading" ? held : null);

  return {
    status: found ? ("ready" as const) : load.status,
    data: found && found.slice(0, size),
    busy: load.status === "loading",
    page,
    more: (found?.length ?? 0) > size,
    go: (next: number) =>
      setParams(
        (current) => {
          if (next > 0) current.set(param, String(next + 1));
          else current.delete(param);
          return current;
        },
        { replace: true, preventScrollReset: true },
      ),
    reload: load.reload,
  };
}
