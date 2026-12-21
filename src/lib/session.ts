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

/** Set when an older reset email signed someone in; the reset page explains. */
export const OLD_RESET_LINK = "grace-old-reset-link";

supabase.auth.onAuthStateChange((event, session) => {
  // Reset emails must not sign anyone in. Links from older emails still do,
  // so that session is ended at once.
  if (event === "PASSWORD_RECOVERY") {
    sessionStorage.setItem(OLD_RESET_LINK, "1");
    void supabase.auth.signOut({ scope: "local" });
    return;
  }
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
  // Browsers drop tabs and line breaks from addresses, which could turn "/\t/x" into "//x".
  // eslint-disable-next-line no-control-regex
  return value && /^\/(?![/\\])/.test(value) && !/[\u0000-\u001f\u007f\\]/.test(value) ? value : fallback;
}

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
