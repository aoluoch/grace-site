/**
 * POST /submit  { form, data, token, website }
 *
 * The only way public forms reach the database. Each submission passes, in
 * order: size limit, honeypot, rate limit, bot check, then field validation.
 *
 * Secret: TURNSTILE_SECRET_KEY (Cloudflare Turnstile). Required before launch;
 * without it the bot check is skipped and a warning is logged.
 */
import { createClient } from "npm:@supabase/supabase-js@2.120.1";
import { type Clean, type Form, isForm, validate } from "./validate.ts";

const MAX_BYTES = 32 * 1024;
const url = Deno.env.get("SUPABASE_URL")!;
const secretKey: string =
  JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default ??
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const admin = createClient(url, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "apikey, authorization, content-type, x-client-info",
  "Cache-Control": "no-store",
  "Content-Type": "application/json; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
};

const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: HEADERS });

const problem = (status: number, message: string, errors?: unknown) =>
  reply(status, { error: message, errors });

/** A keyed hash, so stored rate-limit keys cannot be turned back into people. */
async function fingerprint(value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secretKey),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(mac).slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function withinLimit(key: string, limit: number, seconds: number): Promise<boolean> {
  const { data, error } = await admin.rpc("hit_rate_limit", {
    p_key: key,
    p_limit: limit,
    p_window_seconds: seconds,
  });
  if (error) throw new Error(`rate limit: ${error.message}`);
  return data === true;
}

/**
 * Cloudflare Turnstile. A token counts only if Cloudflare confirms it, it was
 * made for this form (`action`) and on one of our own sites (`hostname`).
 * Set TURNSTILE_HOSTNAMES (comma-separated) to change the sites, for example
 * to add "localhost" while testing.
 */
const HOSTNAMES = (Deno.env.get("TURNSTILE_HOSTNAMES") ?? "gracearenakenya.org,www.gracearenakenya.org")
  .split(",").map((host) => host.trim().toLowerCase()).filter(Boolean);

async function passesBotCheck(token: unknown, ip: string, action: string): Promise<boolean> {
  const secret = Deno.env.get("TURNSTILE_SECRET_KEY");
  if (!secret) {
    console.warn("TURNSTILE_SECRET_KEY is not set: bot check skipped");
    return true;
  }
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return false;
    const result = await response.json();
    const ok = result.success === true && result.action === action &&
      HOSTNAMES.includes(String(result.hostname ?? "").toLowerCase());
    if (!ok) {
      // Only Cloudflare's reasons, never the token or the visitor.
      console.warn("bot check refused:", JSON.stringify({
        success: result.success, action_matches: result.action === action,
        hostname: result.hostname, codes: result["error-codes"],
      }));
    }
    return ok;
  } catch {
    return false;
  }
}

/** The signed-in member, if a valid session came with the request. */
async function memberId(req: Request): Promise<string | null> {
  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token || token.startsWith("sb_")) return null;
  const { data } = await admin.auth.getUser(token);
  return data.user?.id ?? null;
}

interface EventItem {
  id: string;
  title?: string;
  date?: string;
}

/** Looks the event up, so a registration can only name a real, upcoming one. */
async function findEvent(id: string): Promise<EventItem | null> {
  const response = await fetch(`${url}/functions/v1/content?type=events`, {
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`events: ${response.status}`);
  const { items } = (await response.json()) as { items: EventItem[] };
  return items.find((item) => item.id === id) ?? null;
}

const day = (date: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi" }).format(date);

async function save(form: Form, clean: Clean, user: string | null): Promise<Response> {
  if (form === "newsletter") {
    const { error } = await admin.rpc("subscribe", {
      p_email: clean.email,
      p_name: clean.name,
    });
    if (error) throw new Error(`subscribe: ${error.message}`);
    return reply(200, { ok: true });
  }

  const { category = null, event_id, extra_attendees, ...details } = clean;
  const request: Record<string, unknown> = {
    p_kind: form,
    p_user: user,
    p_category: category,
    p_details: details,
  };

  if (form === "event") {
    const event = await findEvent(String(event_id));
    const date = event?.date ? new Date(event.date) : null;
    if (!event || !date || Number.isNaN(date.getTime()) || day(date) < day(new Date())) {
      return problem(409, "This gathering is no longer accepting registrations.");
    }
    request.p_event_id = event.id;
    request.p_event_title = (event.title ?? "").slice(0, 200);
    request.p_event_date = date.toISOString();
    request.p_party_size = 1 + Number(extra_attendees);
  }

  const { data, error } = await admin.rpc("create_request", request);
  if (error?.message.includes("event_full")) {
    return problem(409, "There are not enough places left for this event.");
  }
  if (error?.message.includes("registration_closed")) {
    return problem(409, "This gathering is no longer accepting registrations.");
  }
  if (error) throw new Error(`create_request: ${error.message}`);
  return reply(200, { ok: true, reference: data });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: HEADERS });
  if (req.method !== "POST") return problem(405, "Method not allowed");

  try {
    const raw = await req.text();
    if (raw.length > MAX_BYTES) return problem(413, "That is too long to send.");
    let body: Record<string, unknown>;
    try {
      body = JSON.parse(raw);
    } catch {
      return problem(400, "We could not read that request.");
    }
    if (!body || typeof body !== "object" || !isForm(body.form)) {
      return problem(400, "Unknown form.");
    }
    const form = body.form;

    // People never see this field. Bots fill it in and are told all is well.
    if (body.website) return reply(200, { ok: true, reference: null });

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
    const visitor = await fingerprint(`ip:${ip}`);
    // Generous, because phone networks and church Wi-Fi share one address.
    const allowed = (await withinLimit(`${visitor}:submit`, 300, 3600)) &&
      (await withinLimit(`all:${form}`, 3000, 3600));
    if (!allowed) {
      return problem(429, "Too many requests. Please wait a while and try again.");
    }
    if (!(await passesBotCheck(body.token, ip, form))) {
      return problem(403, "We could not confirm you are a person. Please try again.");
    }

    const data = body.data && typeof body.data === "object"
      ? (body.data as Record<string, unknown>)
      : {};
    const { errors, clean } = validate(form, data);
    if (Object.keys(errors).length > 0) {
      return problem(422, "Please check the highlighted fields.", errors);
    }
    return await save(form, clean, await memberId(req));
  } catch (error) {
    // Messages name the failing step only. Form contents are never logged.
    console.error("submit failed:", error instanceof Error ? error.message : "unknown");
    return problem(500, "Something went wrong on our side. Please try again.");
  }
});
