/** Paystack's API and the signature on its webhooks. */

const API = "https://api.paystack.co";
const TOLERANCE_SECONDS = 300;

export interface Transaction {
  status: string;
  reference: string;
  amount: number;
  currency: string;
  channel?: string;
  id?: number;
  domain?: string;
  paid_at?: string | null;
}

async function call<T>(key: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.status !== true) {
    throw new Error(`paystack ${path.split("/")[2]}: ${response.status}`);
  }
  return result.data as T;
}

export const startPayment = (
  key: string,
  payment: {
    reference: string;
    email: string;
    /** Whole shillings. Paystack counts in cents. */
    amount: number;
    callbackUrl: string;
    cancelUrl: string;
  },
) =>
  call<{ authorization_url: string }>(key, "/transaction/initialize", {
    reference: payment.reference,
    email: payment.email,
    amount: payment.amount * 100,
    currency: "KES",
    callback_url: payment.callbackUrl,
    metadata: { cancel_action: payment.cancelUrl },
  });

export const checkPayment = (key: string, reference: string) =>
  call<Transaction>(key, `/transaction/verify/${encodeURIComponent(reference)}`);

const encoder = new TextEncoder();

async function hmac(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return Array.from(new Uint8Array(mac), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Takes the same time whether or not the values match. */
function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

/**
 * Checks that an event came from Paystack. When Paystack sends its timed
 * signature and a signing secret is set, that is checked, so old events cannot
 * be replayed. Otherwise the standard signature, made with the secret key, is
 * checked. Either way the payment itself is then confirmed with Paystack.
 */
export async function isFromPaystack(
  body: string,
  headers: Headers,
  secrets: { signing?: string; key: string },
  now = Math.floor(Date.now() / 1000),
): Promise<boolean> {
  const timed = headers.get("paystack-signature");
  if (secrets.signing && timed) {
    const parts = timed.split(",").map((part) => {
      const [name, ...rest] = part.trim().split("=");
      return [name, rest.join("=")] as const;
    });
    const time = parts.find(([name]) => name === "t")?.[1] ?? "";
    if (!/^\d+$/.test(time) || Math.abs(now - Number(time)) > TOLERANCE_SECONDS) return false;
    const expected = await hmac(secrets.signing, `${time}.${body}`);
    return parts
      .filter(([name]) => name === "v1")
      .some(([, value]) => same(value.slice(value.indexOf(":") + 1), expected));
  }
  return same(headers.get("x-paystack-signature") ?? "", await hmac(secrets.key, body));
}
