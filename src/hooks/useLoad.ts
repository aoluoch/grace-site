import { useCallback, useEffect, useState } from "react";

interface LoadState<T> {
  key: string;
  status: "ready" | "error";
  data: T | null;
}

/**
 * Loads data when `key` changes. `load` must depend only on what `key` names.
 * `reload` refreshes in place, without showing the loading state again.
 */
export function useLoad<T>(key: string, load: () => Promise<T>) {
  const [state, setState] = useState<LoadState<T> | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    load().then(
      (data) => active && setState({ key, status: "ready", data }),
      (error: unknown) => {
        console.error(`Loading ${key} failed`, error);
        if (active) setState({ key, status: "error", data: null });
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
