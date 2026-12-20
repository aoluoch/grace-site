import type { Session } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import { supabase } from "./supabase";

type State =
  | { status: "loading"; session: null }
  | { status: "out"; session: null }
  | { status: "in"; session: Session };

let state: State = { status: "loading", session: null };
const listeners = new Set<() => void>();

supabase.auth.onAuthStateChange((_event, session) => {
  state = session ? { status: "in", session } : { status: "out", session: null };
  listeners.forEach((notify) => notify());
});

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => listeners.delete(notify);
};

/** The current sign-in state, kept up to date across tabs. */
export const useSession = (): State => useSyncExternalStore(subscribe, () => state);

/** Only paths inside this site may be used after signing in. */
export function safeNext(value: string | null, fallback = "/account"): string {
  return value && /^\/(?![/\\])/.test(value) ? value : fallback;
}
