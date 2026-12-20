import type { Session } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import { supabase } from "./supabase";
import { toast } from "./toast";

type State =
  | { status: "loading"; session: null }
  | { status: "out"; session: null }
  | { status: "in"; session: Session };

let state: State = { status: "loading", session: null };
const listeners = new Set<() => void>();

const RECOVERY = "grace-recovery";
/** How long a reset link keeps the password form open after it is used. */
export const RESET_WINDOW_MS = 60 * 60 * 1000;

supabase.auth.onAuthStateChange((event, session) => {
  // Remembers that this tab arrived from a password reset email.
  if (event === "PASSWORD_RECOVERY") sessionStorage.setItem(RECOVERY, String(Date.now()));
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

/** True when this tab opened a reset link within the last hour. */
export function cameFromResetLink(): boolean {
  const at = Number(sessionStorage.getItem(RECOVERY));
  return at > 0 && Date.now() - at < RESET_WINDOW_MS;
}
export const forgetResetLink = () => sessionStorage.removeItem(RECOVERY);

/** Signs out and says so. "everywhere" also ends sessions on other devices. */
export async function signOut(
  { everywhere = false, quiet = false }: { everywhere?: boolean; quiet?: boolean } = {},
) {
  const { error } = await supabase.auth.signOut({ scope: everywhere ? "global" : "local" });
  if (quiet) return;
  toast(
    error
      ? { tone: "error", title: "We couldn’t sign you out", body: "Check your connection and try again." }
      : {
          id: "signed-out",
          tone: "success",
          title: everywhere ? "Signed out on all devices" : "You have signed out",
          body: everywhere ? "Every device using your account must sign in again." : undefined,
        },
  );
}
