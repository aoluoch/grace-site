import { useCallback, useEffect, useState } from "react";

interface LoadState<T> {
  key: string;
  status: "ready" | "error";
  data: T | null;
}

/** Results of public lists, kept for the visit. Never holds private records. */
const kept = new Map<string, unknown>();

/**
 * Loads data when `key` changes. `load` must depend only on what `key` names.
 * `reload` refreshes in place, without showing the loading state again.
 * Use `keep` for public data only: it shows the last result while refreshing.
 */
export function useLoad<T>(
  key: string,
  load: () => Promise<T>,
  { keep = false }: { keep?: boolean } = {},
) {
  const [state, setState] = useState<LoadState<T> | null>(() =>
    keep && kept.has(key) ? { key, status: "ready", data: kept.get(key) as T } : null,
  );
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    load().then(
      (data) => {
        if (keep) kept.set(key, data);
        if (active) setState({ key, status: "ready", data });
      },
      (error: unknown) => {
        console.error(`Loading ${key} failed`, error);
        // A kept result is more useful than an error about refreshing it.
        if (active && !(keep && kept.has(key))) {
          setState({ key, status: "error", data: null });
        }
      },
    );
    return () => {
      active = false;
    };
    // `key` stands for everything `load` reads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);
  const current = state?.key === key ? state : null;
  return {
    status: current?.status ?? ("loading" as const),
    data: current?.data ?? null,
    reload,
  };
}
