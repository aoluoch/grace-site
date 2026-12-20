import { useEffect, useRef } from "react";
import { TURNSTILE_SITE_KEY } from "../lib/config";

interface TurnstileApi {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let script: Promise<void> | null = null;

function loadScript(): Promise<void> {
  script ??= new Promise((resolve, reject) => {
    const tag = document.createElement("script");
    tag.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    tag.async = true;
    tag.onload = () => resolve();
    tag.onerror = () => {
      script = null;
      reject(new Error("The bot check did not load"));
    };
    document.head.append(tag);
  });
  return script;
}

/**
 * Cloudflare's bot check. Each token works once, so change `attempt` after a
 * submission to get a fresh one. Shows nothing until a site key is configured.
 */
export function Turnstile({
  attempt,
  onToken,
}: {
  attempt: number;
  onToken: (token: string | null) => void;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const report = useRef(onToken);
  useEffect(() => {
    report.current = onToken;
  });

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return;
    let widget: string | undefined;
    let active = true;
    loadScript()
      .then(() => {
        if (!active || !holder.current || !window.turnstile) return;
        widget = window.turnstile.render(holder.current, {
          sitekey: TURNSTILE_SITE_KEY,
          callback: (token: string) => report.current(token),
          "expired-callback": () => report.current(null),
        });
      })
      .catch(() => report.current(null));
    return () => {
      active = false;
      if (widget) window.turnstile?.remove(widget);
    };
  }, [attempt]);

  return TURNSTILE_SITE_KEY ? <div ref={holder} className="min-h-[65px]" /> : null;
}
