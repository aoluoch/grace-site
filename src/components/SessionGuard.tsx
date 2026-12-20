import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { signOut, useSession } from "../lib/session";
import { dismiss, toast } from "../lib/toast";

/** Signed-in people are signed out after exactly this long without activity. */
export const IDLE_MS = 30 * 60 * 1000;
const WARN_MS = 2 * 60 * 1000;
const KEY = "grace-last-active";
const WARNING = "idle-warning";
const PRIVATE = /^\/(account|admin|checkout|wishlist)(\/|$)/;

/** Set when the timer signs someone out, read once by the sign-in page. */
export const IDLE_FLAG = "grace-idle-signout";

const lastActive = () => Number(localStorage.getItem(KEY)) || 0;

/**
 * Tracks activity across every open tab. Closing the browser does not reset
 * the clock: coming back after 30 minutes also signs the person out.
 */
export function SessionGuard() {
  const { status } = useSession();
  const navigate = useNavigate();
  const signedIn = status === "in";

  useEffect(() => {
    if (status === "out") localStorage.removeItem(KEY);
    if (!signedIn) return;

    let warned = false;
    let ending = false;
    const touch = (force = false) => {
      const now = Date.now();
      if (!force && now - lastActive() < 5000) return;
      localStorage.setItem(KEY, String(now));
      if (warned) {
        warned = false;
        dismiss(WARNING);
      }
    };
    const end = async () => {
      if (ending) return;
      ending = true;
      localStorage.removeItem(KEY);
      dismiss(WARNING);
      // The sign-in page explains why, however the person reaches it.
      sessionStorage.setItem(IDLE_FLAG, "1");
      const here = window.location.pathname + window.location.search;
      const leave = PRIVATE.test(window.location.pathname);
      if (leave) navigate(`/login?next=${encodeURIComponent(here)}&reason=idle`, { replace: true });
      await signOut({ quiet: true });
      toast({
        id: "idle-signed-out",
        tone: "warning",
        title: "You were signed out",
        body: "We sign you out after 30 minutes without activity, to keep your account safe.",
        duration: null,
      });
    };
    const check = () => {
      const idle = Date.now() - lastActive();
      if (idle >= IDLE_MS) void end();
      else if (idle >= IDLE_MS - WARN_MS && !warned) {
        warned = true;
        toast({
          id: WARNING,
          tone: "warning",
          title: "Are you still there?",
          body: "You will be signed out in 2 minutes because there has been no activity.",
          action: { label: "Stay signed in", onClick: () => touch(true) },
          duration: null,
        });
      }
    };

    // A session left open from earlier counts from the last activity, not from now.
    if (lastActive() && Date.now() - lastActive() >= IDLE_MS) void end();
    else touch(true);

    const onActivity = () => touch();
    const events = ["pointerdown", "pointermove", "keydown", "scroll", "touchstart", "wheel"] as const;
    events.forEach((name) => window.addEventListener(name, onActivity, { passive: true }));
    // Another tab may have been active, or may have signed out.
    const onStorage = (event: StorageEvent) => {
      if (event.key === KEY && warned && Date.now() - lastActive() < IDLE_MS - WARN_MS) {
        warned = false;
        dismiss(WARNING);
      }
    };
    window.addEventListener("storage", onStorage);
    const timer = window.setInterval(check, 1000);
    return () => {
      events.forEach((name) => window.removeEventListener(name, onActivity));
      window.removeEventListener("storage", onStorage);
      window.clearInterval(timer);
    };
  }, [signedIn, status, navigate]);
  return null;
}
