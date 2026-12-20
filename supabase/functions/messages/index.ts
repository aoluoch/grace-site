/**
 * POST /messages             { action: "info" | "unsubscribe", token }   anyone
 * POST /messages             { action: "test", campaign }                communications staff
 * POST /messages/unsubscribe?t=TOKEN                                     one-click, from mail apps
 * POST /messages/run                                                     the database timer only
 *
 * Secrets: RESEND_API_KEY, EMAIL_FROM (optional), AT_USERNAME, AT_API_KEY,
 * AT_SENDER_ID (optional). A channel without its secrets is not used.
 */
import { createClient } from "npm:@supabase/supabase-js@2.120.1";
import { emailHtml, emailText, smsText, unsubscribePage } from "./compose.ts";
import { type Email, type Outcome, sendEmails, sendSms } from "./providers.ts";

const URL_BASE = Deno.env.get("SUPABASE_URL")!;
const secretKey: string =
  JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default ??
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const publicKey: string =
  JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}").default ??
    Deno.env.get("SUPABASE_ANON_KEY")!;
const admin = createClient(URL_BASE, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });

const FROM = Deno.env.get("EMAIL_FROM")?.trim() || "Grace Arena Ministries <updates@gracearenakenya.org>";
const REPLY_TO = "gracearenakenya@gmail.com";
const TOKEN = /^[A-Za-z0-9]{14}$/;
const RUN_FOR_MS = 45_000;

const HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "apikey, authorization, content-type, x-client-info",
  "Cache-Control": "no-store",
  "Content-Type": "application/json; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
};
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: HEADERS });
const problem = (status: number, message: string) => reply(status, { error: message });

const resendKey = () => Deno.env.get("RESEND_API_KEY")?.trim();
function smsAccount() {
  const username = Deno.env.get("AT_USERNAME")?.trim();
  const key = Deno.env.get("AT_API_KEY")?.trim();
  return username && key ? { username, key, sender: Deno.env.get("AT_SENDER_ID")?.trim() || undefined } : null;
}

const oneClick = (token: string) => `${URL_BASE}/functions/v1/messages/unsubscribe?t=${token}`;

function email(to: string, subject: string, body: string, token: string): Email {
  const page = unsubscribePage(token);
  return {
    to,
    subject,
    html: emailHtml(subject, body, page),
    text: emailText(body, page),
    headers: { "List-Unsubscribe": `<${oneClick(token)}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
  };
}

async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await admin.rpc(name, args);
  if (error) throw new Error(`${name}: ${error.message}`);
  return data as T;
}

/** Runs several sends at once, a few at a time. */
async function pool<T, R>(items: T[], size: number, work: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (next < items.length) {
        const index = next++;
        results[index] = await work(items[index]);
      }
    }),
  );
  return results;
}

/** Sends what is due, for up to 45 seconds. The timer calls again each minute. */
async function run(): Promise<Response> {
  const started = Date.now();
  const key = resendKey();
  const account = smsAccount();
  const channels = [...(key ? ["email"] : []), ...(account ? ["sms"] : [])];
  let sent = 0;

  while (Date.now() - started < RUN_FOR_MS) {
    const campaign = await rpc<{ id: string; channel: string; subject: string; body: string } | null>(
      "claim_campaign",
      { p_channels: channels },
    );
    if (!campaign) break;
    const batch = await rpc<{ id: number; address: string; token: string }[]>("next_recipients", {
      p_campaign: campaign.id,
      p_limit: campaign.channel === "email" ? 100 : 25,
    });
    // Another run already holds the rest. It closes the campaign when done.
    if (batch.length === 0) {
      await rpc("record_results", { p_campaign: campaign.id, p_results: [], p_error: null });
      break;
    }

    let outcomes: Outcome[] = [];
    if (campaign.channel === "email") {
      outcomes = await sendEmails(
        key!,
        FROM,
        REPLY_TO,
        batch.map((person) => email(person.address, campaign.subject, campaign.body, person.token)),
        `${campaign.id}:${batch[0].id}`,
      ).catch((error) => batch.map(() => ({
        ok: false,
        error: error instanceof Error ? error.message : "Email failed",
      })));
    } else {
      outcomes = await pool(batch, 5, (person) =>
        sendSms(account!, person.address, smsText(campaign.body, person.token)).catch((error) => ({
          ok: false,
          error: error instanceof Error ? error.message : "SMS failed",
        })));
    }
    const failure = outcomes.find((outcome) => !outcome.ok)?.error ?? null;
    await rpc("record_results", {
      p_campaign: campaign.id,
      p_results: batch.map((person, index) => ({ id: person.id, ...outcomes[index] })),
      p_error: failure,
    });
    sent += outcomes.filter((outcome) => outcome.ok).length;
    // Stay well inside the providers' rate limits.
    await new Promise((resolve) => setTimeout(resolve, 600));
  }
  return reply(200, { sent });
}

/** Sends one copy of a campaign to the staff member who asked, and nobody else. */
async function test(req: Request, campaign: unknown): Promise<Response> {
  const jwt = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!jwt || jwt.startsWith("sb_") || typeof campaign !== "string" || !/^[0-9a-f-]{36}$/i.test(campaign)) {
    return problem(401, "Please sign in again.");
  }
  const caller = createClient(URL_BASE, publicKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${jwt}` } },
  });
  const { data: user } = await admin.auth.getUser(jwt);
  if (!user.user) return problem(401, "Please sign in again.");
  const { data: limited } = await admin.rpc("hit_rate_limit", {
    p_key: `test:${user.user.id}`, p_limit: 10, p_window_seconds: 3600,
  });
  if (limited !== true) return problem(429, "That is a lot of test messages. Please wait a while.");

  const { data, error } = await caller.rpc("campaign_test", { p_id: campaign });
  if (error) return problem(403, "Your role cannot send this campaign.");
  const { channel, subject, body, address } = data as Record<string, string | null>;
  if (!address) {
    return problem(422, channel === "sms"
      ? "Add your phone number to your profile to receive a test SMS."
      : "Your account has no email address.");
  }
  if (!body?.trim() || (channel === "email" && !subject?.trim())) return problem(422, "Write the message first.");

  let outcome: Outcome;
  if (channel === "email") {
    const key = resendKey();
    if (!key) return problem(503, "Email sending is not set up yet.");
    [outcome] = await sendEmails(key, FROM, REPLY_TO, [email(address, `[Test] ${subject}`, body, "test")],
      crypto.randomUUID());
  } else {
    const account = smsAccount();
    if (!account) return problem(503, "SMS sending is not set up yet.");
    outcome = await sendSms(account, address, smsText(body, "test"));
  }
  return outcome.ok ? reply(200, { sent_to: channel === "email" ? "your email" : "your phone" })
    : problem(502, "The provider did not accept the message. Please try again later.");
}

async function withinLimit(req: Request): Promise<boolean> {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const mac = await crypto.subtle.sign(
    "HMAC",
    await crypto.subtle.importKey("raw", new TextEncoder().encode(secretKey), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]),
    new TextEncoder().encode(`ip:${ip}`),
  );
  const visitor = Array.from(new Uint8Array(mac).slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
  const { data } = await admin.rpc("hit_rate_limit", { p_key: `${visitor}:unsubscribe`, p_limit: 60, p_window_seconds: 3600 });
  return data === true;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: HEADERS });
  if (req.method !== "POST") return problem(405, "Method not allowed");
  const url = new URL(req.url);

  try {
    if (url.pathname.endsWith("/run")) {
      const ok = await rpc<boolean>("check_cron_secret", { p_secret: req.headers.get("x-cron-secret") ?? "" });
      return ok ? await run() : problem(401, "Not allowed");
    }

    if (!(await withinLimit(req))) return problem(429, "Too many requests. Please wait a while.");

    // Mail apps' one-click unsubscribe (RFC 8058).
    if (url.pathname.endsWith("/unsubscribe")) {
      const token = url.searchParams.get("t") ?? "";
      if (TOKEN.test(token)) await rpc("unsubscribe", { p_token: token });
      return reply(200, { ok: true });
    }

    const raw = await req.text();
    if (raw.length > 2048) return problem(413, "That is too long to send.");
    const body = JSON.parse(raw || "{}");
    if (body.action === "test") return await test(req, body.campaign);

    const token = typeof body.token === "string" && TOKEN.test(body.token) ? body.token : null;
    if (body.action === "info") {
      const info = token ? await rpc("unsubscribe_info", { p_token: token }) : null;
      return info ? reply(200, info) : problem(404, "This link has expired.");
    }
    if (body.action === "unsubscribe") {
      const channel = token ? await rpc<string | null>("unsubscribe", { p_token: token }) : null;
      return channel ? reply(200, { channel }) : problem(404, "This link has expired.");
    }
    return problem(400, "Unknown request.");
  } catch (error) {
    console.error("messages failed:", error instanceof Error ? error.message : "unknown");
    return problem(500, "Something went wrong on our side. Please try again.");
  }
});
