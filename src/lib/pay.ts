import type { Errors } from "../../supabase/functions/pay/validate.ts";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./config";
import { getMember } from "./member";

export type { Errors };

export interface PaymentView {
  reference: string;
  kind: "order" | "gift";
  status: "pending" | "paid" | "failed" | "expired" | "review" | "refunded";
  amount: number;
  fulfilment: string | null;
  tracking: string | null;
  fund: string | null;
  items: { name: string; variant: string | null; quantity: number }[] | null;
}

const KEY = "grace-payments";
const OFFLINE = "We couldn’t reach the payment service. Check your connection and try again.";

/** Proof, kept on this device, that a payment was started here. */
function tokens(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}

function remember(reference: string, token: string) {
  const recent = Object.entries(tokens()).slice(-19);
  localStorage.setItem(KEY, JSON.stringify(Object.fromEntries([...recent, [reference, token]])));
}

async function post(body: unknown): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  const member = await getMember();
  const response = await fetch(`${SUPABASE_URL}/functions/v1/pay`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_PUBLISHABLE_KEY,
      ...(member ? { Authorization: `Bearer ${member.token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  return { ok: response.ok, status: response.status, data: await response.json() };
}

/** Starts a payment and sends the customer to Paystack, or explains why not. */
export async function startPayment(
  action: "order" | "gift",
  data: Record<string, unknown>,
  turnstile: string | null,
): Promise<{ message: string; errors: Errors } | null> {
  try {
    const result = await post({ action, data, turnstile });
    if (!result.ok) {
      return {
        message: String(result.data.error ?? OFFLINE),
        errors: (result.data.errors as Errors) ?? {},
      };
    }
    const { url, reference, token } = result.data as Record<string, string>;
    // Never follow a link anywhere but Paystack's own checkout.
    if (new URL(url).origin !== "https://checkout.paystack.com") throw new Error("Unexpected address");
    remember(reference, token);
    window.location.assign(url);
    return null;
  } catch {
    return { message: OFFLINE, errors: {} };
  }
}

/** The payment's real state, or null when this device did not start it. */
export async function paymentStatus(
  reference: string,
  cancelled: boolean,
): Promise<PaymentView | null> {
  const token = tokens()[reference];
  if (!token) return null;
  const result = await post({ action: "status", reference, token, cancelled });
  if (result.status === 404) return null;
  if (!result.ok) throw new Error(String(result.data.error));
  return result.data as unknown as PaymentView;
}
