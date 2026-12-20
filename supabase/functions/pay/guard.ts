/** Bot check, rate limits and caller identity. The `submit` function has the same checks. */
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.120.1";

export const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

export async function sha256(value: string): Promise<string> {
  return toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))));
}

/** A keyed hash, so stored rate-limit keys cannot be turned back into people. */
export async function visitorKey(ip: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`ip:${ip}`));
  return toHex(new Uint8Array(mac).slice(0, 16));
}

export async function withinLimit(
  admin: SupabaseClient,
  key: string,
  limit: number,
  seconds: number,
): Promise<boolean> {
  const { data, error } = await admin.rpc("hit_rate_limit", {
    p_key: key,
    p_limit: limit,
    p_window_seconds: seconds,
  });
  if (error) throw new Error(`rate limit: ${error.message}`);
  return data === true;
}

export async function passesBotCheck(token: unknown, ip: string): Promise<boolean> {
  const secret = Deno.env.get("TURNSTILE_SECRET_KEY");
  if (!secret) {
    console.warn("TURNSTILE_SECRET_KEY is not set: bot check skipped");
    return true;
  }
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret, response: token, remoteip: ip }),
    signal: AbortSignal.timeout(8000),
  });
  return (await response.json()).success === true;
}

export async function memberId(admin: SupabaseClient, req: Request): Promise<string | null> {
  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token || token.startsWith("sb_")) return null;
  const { data } = await admin.auth.getUser(token);
  return data.user?.id ?? null;
}
