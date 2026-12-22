/**
 * POST /pay           { action: "order" | "gift" | "status", ... }
 * POST /pay/webhook   events from Paystack
 *
 * The browser never sends a price and never says whether something was paid.
 * Prices come from the catalogue. Payment counts only after this function asks
 * Paystack directly and the exact amount matches.
 *
 * Secrets: PAYSTACK_SECRET_KEY, PAYSTACK_WEBHOOK_SECRET (whsec_...),
 * TURNSTILE_SECRET_KEY
 */
import { createClient } from "npm:@supabase/supabase-js@2.120.1";
import { memberId, passesBotCheck, sha256, toHex, visitorKey, withinLimit } from "./guard.ts";
import { checkPayment, isFromPaystack, startPayment } from "./paystack.ts";
import { validateGift, validateOrder } from "./validate.ts";

const MAX_BYTES = 64 * 1024;
const SITES = [
  "https://gracearenakenya.org",
  "https://www.gracearenakenya.org",
  "http://localhost:5173",
  "http://localhost:4174",
  "http://localhost:5174",
];

const secretKey: string =
  JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default ??
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin = createClient(Deno.env.get("SUPABASE_URL")!, secretKey, {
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

const MESSAGES: [string, string][] = [
  ["shop_closed", "The shop is not taking orders yet."],
  ["giving_closed", "Online giving is not open yet. Please use one of the other ways to give."],
  ["item_unavailable: ", "No longer available: "],
  ["not_enough_stock: ", "Not enough in stock: "],
  ["bad_delivery_method", "That delivery method is not available."],
];

/** Turns a database refusal into words for the customer, or null if unexpected. */
function explain(message: string): string | null {
  for (const [code, text] of MESSAGES) {
    const at = message.indexOf(code);
    if (at >= 0) return code.endsWith(": ") ? text + message.slice(at + code.length) : text;
  }
  return null;
}

/** Where Paystack sends the customer back to. Only our own sites are accepted. */
function siteOf(req: Request): string {
  const origin = req.headers.get("Origin") ?? "";
  return SITES.includes(origin) ? origin : SITES[0];
}

/** Asks Paystack about a payment and records the answer. */
async function settle(key: string, reference: string): Promise<string> {
  const found = await checkPayment(key, reference);
  const { data, error } = await admin.rpc("settle_payment", {
    p_reference: reference,
    p_status: found.reference === reference ? found.status : "mismatch",
    p_amount: found.amount,
    p_currency: found.currency,
    p_provider_id: found.id ? String(found.id) : null,
    p_channel: found.channel ?? null,
    p_test: found.domain !== "live",
    p_paid_at: found.paid_at ?? null,
  });
  if (error) throw new Error(`settle: ${error.message}`);
  if (data === "review") console.error("payment needs review:", reference);
  return data;
}

/** Ends an unpaid payment and frees its stock. A late success still counts. */
async function close(reference: string) {
  const { error } = await admin.rpc("settle_payment", {
    p_reference: reference, p_status: "failed", p_amount: 0, p_currency: "KES",
    p_provider_id: null, p_channel: null, p_test: null, p_paid_at: null,
  });
  if (error) throw new Error(`close: ${error.message}`);
}

async function webhook(req: Request, key: string): Promise<Response> {
  const body = await req.text();
  const signing = Deno.env.get("PAYSTACK_WEBHOOK_SECRET");
  if (!(await isFromPaystack(body, req.headers, { signing, key }))) {
    // Which signatures arrived, never their values, to tell a wrong secret from a missing one.
    console.warn("webhook refused:", JSON.stringify({
      timed: req.headers.has("paystack-signature"),
      standard: req.headers.has("x-paystack-signature"),
      signing_secret_set: Boolean(signing),
    }));
    return problem(401, "Bad signature");
  }
  const event = JSON.parse(body);
  const reference = event?.data?.transaction_reference ?? event?.data?.reference;
  const relevant = event?.event === "charge.success" || event?.event === "refund.processed";
  // The account may also take payments that did not start on this website.
  if (relevant && typeof reference === "string" && /^(GAM|GFT)-/.test(reference)) {
    await settle(key, reference);
  }
  return reply(200, { ok: true });
}

async function begin(
  req: Request,
  key: string,
  payment: { reference: string; amount: number; email: string; token: string },
): Promise<Response> {
  const site = siteOf(req);
  try {
    const { authorization_url } = await startPayment(key, {
      reference: payment.reference,
      email: payment.email,
      amount: payment.amount,
      callbackUrl: `${site}/payment`,
      cancelUrl: `${site}/payment?cancelled=1&reference=${encodeURIComponent(payment.reference)}`,
    });
    return reply(200, { url: authorization_url, reference: payment.reference, token: payment.token });
  } catch (error) {
    // Nothing can be paid, so give the stock back at once.
    await close(payment.reference);
    throw error;
  }
}

async function status(key: string, body: Record<string, unknown>): Promise<Response> {
  const { reference, token } = body;
  if (typeof reference !== "string" || typeof token !== "string" || reference.length > 60 || token.length > 100) {
    return problem(400, "Unknown payment.");
  }
  const hash = await sha256(token);
  const view = async () => {
    const { data, error } = await admin.rpc("payment_view", { p_reference: reference, p_token_hash: hash });
    if (error) throw new Error(`payment_view: ${error.message}`);
    return data;
  };
  let payment = await view();
  if (!payment) return problem(404, "Unknown payment.");
  if (["pending", "failed", "expired"].includes(payment.status)) {
    try {
      await settle(key, reference);
      payment = await view();
    } catch (error) {
      // Paystack may not know the payment yet. The customer sees "pending".
      console.warn("status check:", error instanceof Error ? error.message : "unknown");
    }
  }
  // Coming back from a cancelled checkout, so they can try again straight away.
  if (body.cancelled === true && payment.status === "pending") {
    await close(reference);
    payment = await view();
  }
  return reply(200, payment);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: HEADERS });
  if (req.method !== "POST") return problem(405, "Method not allowed");
  const key = Deno.env.get("PAYSTACK_SECRET_KEY")?.trim();
  if (!key) {
    console.error("PAYSTACK_SECRET_KEY is not set");
    return problem(503, "Online payment is not available yet.");
  }

  try {
    if (new URL(req.url).pathname.endsWith("/webhook")) return await webhook(req, key);

    const raw = await req.text();
    if (raw.length > MAX_BYTES) return problem(413, "That is too long to send.");
    let body: Record<string, unknown>;
    try {
      body = JSON.parse(raw);
    } catch {
      return problem(400, "We could not read that request.");
    }

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
    const visitor = await visitorKey(ip, secretKey);
    if (body?.action === "status") {
      if (!(await withinLimit(admin, `${visitor}:status`, 3000, 3600))) {
        return problem(429, "Too many requests. Please wait a while.");
      }
      return await status(key, body);
    }
    if (body?.action !== "order" && body?.action !== "gift") return problem(400, "Unknown request.");

    // Phone networks and church Wi-Fi share one address, so a whole service may
    // give through it. The bot check below still covers every attempt.
    if (!(await withinLimit(admin, `${visitor}:pay`, 300, 3600))) {
      return problem(429, "Too many attempts. Please wait a while and try again.");
    }
    if (!(await passesBotCheck(body.turnstile, ip, body.action))) {
      return problem(403, "We could not confirm you are a person. Please try again.");
    }

    const data = (body.data && typeof body.data === "object" ? body.data : {}) as Record<string, unknown>;
    const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
    const user = await memberId(admin, req);

    if (body.action === "gift") {
      const { errors, gift } = validateGift(data);
      if (Object.keys(errors).length) return problem(422, "Please check the highlighted fields.", errors);
      const created = await admin.rpc("create_gift", {
        p_user: user, p_fund: gift.fund, p_amount: gift.amount, p_anonymous: gift.anonymous,
        p_name: gift.name, p_email: gift.email, p_token_hash: await sha256(token),
      });
      if (created.error) {
        const message = explain(created.error.message);
        if (message) return problem(409, message);
        throw new Error(`create_gift: ${created.error.message}`);
      }
      return await begin(req, key, { reference: created.data, amount: gift.amount, email: gift.email, token });
    }

    const { errors, details, items, method } = validateOrder(data);
    if (Object.keys(errors).length) {
      return problem(422, errors.items ?? "Please check the highlighted fields.", errors);
    }
    const created = await admin.rpc("create_order", {
      p_user: user, p_items: items, p_method: method, p_details: details, p_token_hash: await sha256(token),
    });
    if (created.error) {
      const message = explain(created.error.message);
      if (message) return problem(409, message);
      throw new Error(`create_order: ${created.error.message}`);
    }
    return await begin(req, key, {
      reference: created.data.reference, amount: created.data.total, email: details.email, token,
    });
  } catch (error) {
    console.error("pay failed:", error instanceof Error ? error.message : "unknown");
    return problem(500, "Something went wrong on our side. You have not been charged.");
  }
});
