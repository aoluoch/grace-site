import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";

interface Snapshot<T> {
  status: "loading" | "ready" | "error";
  data: T | null;
}

interface Entry {
  snapshot: Snapshot<unknown>;
  loadedAt: number;
  /** Counts requests, so only the newest answer is used. */
  run: number;
  pending: boolean;
  listeners: Set<() => void>;
}

const LOADING: Snapshot<never> = { status: "loading", data: null };
/** Public lists are not asked for again within this time. */
const FRESH_MS = 30_000;
const entries = new Map<string, Entry>();

function entryOf(key: string): Entry {
  let entry = entries.get(key);
  if (!entry) {
    entry = { snapshot: LOADING, loadedAt: 0, run: 0, pending: false, listeners: new Set() };
    entries.set(key, entry);
  }
  return entry;
}

function publish(entry: Entry, snapshot: Snapshot<unknown>) {
  entry.snapshot = snapshot;
  entry.listeners.forEach((notify) => notify());
}

function request(key: string, load: () => Promise<unknown>, keep: boolean) {
  const entry = entryOf(key);
  const run = ++entry.run;
  entry.pending = true;
  load().then(
    (data) => {
      if (entry.run !== run) return;
      entry.pending = false;
      entry.loadedAt = Date.now();
      publish(entry, { status: "ready", data });
    },
    (error: unknown) => {
      console.error(`Loading ${key} failed`, error);
      if (entry.run !== run) return;
      entry.pending = false;
      // A kept result is more useful than an error about refreshing it.
      if (!(keep && entry.snapshot.status === "ready")) publish(entry, { status: "error", data: null });
    },
  );
}

/**
 * Loads data when `key` changes. `load` must depend only on what `key` names.
 * Components that use the same key share one request and one result.
 * `reload` refreshes in place, without showing the loading state again.
 * `update` changes the result in memory, without a request.
 *
 * Use `keep` for public data only: it stays for the visit, and is shown while
 * it refreshes. Everything else is forgotten once no page is using it.
 */
export function useLoad<T>(
  key: string,
  load: () => Promise<T>,
  { keep = false }: { keep?: boolean } = {},
) {
  const latest = useRef(load);
  useEffect(() => {
    latest.current = load;
  });

  const subscribe = useCallback(
    (notify: () => void) => {
      const entry = entryOf(key);
      entry.listeners.add(notify);
      return () => {
        entry.listeners.delete(notify);
        if (!keep && entry.listeners.size === 0 && entries.get(key) === entry) entries.delete(key);
      };
    },
    [key, keep],
  );
  const snapshot = useSyncExternalStore(subscribe, () => entries.get(key)?.snapshot ?? LOADING) as Snapshot<T>;

  useEffect(() => {
    const entry = entryOf(key);
    if (entry.pending) return;
    const age = Date.now() - entry.loadedAt;
    // Another component already loaded this, or it was loaded a moment ago.
    if (entry.snapshot.status === "ready" && (keep ? age < FRESH_MS : entry.listeners.size > 1)) return;
    request(key, () => latest.current(), keep);
  }, [key, keep]);

  const reload = useCallback(() => request(key, () => latest.current(), keep), [key, keep]);
  const update = useCallback(
    (change: (data: T) => T) => {
      const entry = entries.get(key);
      if (entry?.snapshot.status !== "ready") return;
      const data = change(entry.snapshot.data as T);
      if (data !== entry.snapshot.data) publish(entry, { status: "ready", data });
    },
    [key],
  );
  return { status: snapshot.status, data: snapshot.data, reload, update };
}
