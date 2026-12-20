import { useEffect } from "react";
import { supabase } from "../lib/supabase";

const IDLE_MS = 30 * 60 * 1000;
const KEY = "grace-admin-active";

/** Signs staff out after 30 minutes without activity in any open tab. */
export function useIdleSignOut() {
  useEffect(() => {
    let last = 0;
    const touch = () => {
      const now = Date.now();
      if (now - last < 10_000) return;
      last = now;
      localStorage.setItem(KEY, String(now));
    };
    const check = async () => {
      if (Date.now() - Number(localStorage.getItem(KEY)) < IDLE_MS) return;
      await supabase.auth.signOut({ scope: "local" });
      window.location.assign("/login?next=/admin&reason=idle");
    };

    touch();
    const events = ["pointerdown", "keydown", "scroll"] as const;
    events.forEach((name) => window.addEventListener(name, touch, { passive: true }));
    const timer = window.setInterval(check, 30_000);
    return () => {
      events.forEach((name) => window.removeEventListener(name, touch));
      window.clearInterval(timer);
    };
  }, []);
}
