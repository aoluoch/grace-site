import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./config";
import { getMember } from "./member";

export const CHANNELS = { email: "Email", sms: "SMS" };
export const AUDIENCES = {
  everyone: "Everyone who opted in",
  subscribers: "Newsletter subscribers",
  members: "Members with an account",
};
export type Channel = keyof typeof CHANNELS;
export type Audience = keyof typeof AUDIENCES;

export interface Campaign {
  id: string;
  name: string;
  channel: Channel;
  audience: Audience;
  subject: string | null;
  body: string;
  status: "draft" | "scheduled" | "sending" | "sent" | "cancelled";
  send_at: string | null;
  recipients: number | null;
  sent: number;
  failed: number;
  unsubscribed: number;
  last_error: string | null;
  created_at: string;
  sent_at: string | null;
}

export const CAMPAIGN_COLUMNS =
  "id, name, channel, audience, subject, body, status, send_at, recipients, sent, failed, unsubscribed, last_error, created_at, sent_at";

const OFFLINE = "We couldn’t reach the message service. Please try again.";

/** Calls the messages Edge Function. Staff calls carry their sign-in. */
export async function messages<T>(body: Record<string, unknown>, signedIn = false): Promise<{ data: T | null; error: string | null }> {
  try {
    const member = signedIn ? await getMember() : null;
    const response = await fetch(`${SUPABASE_URL}/functions/v1/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_PUBLISHABLE_KEY,
        ...(member ? { Authorization: `Bearer ${member.token}` } : {}),
      },
      body: JSON.stringify(body),
    });
    const result = await response.json();
    return response.ok ? { data: result as T, error: null } : { data: null, error: String(result.error ?? OFFLINE) };
  } catch {
    return { data: null, error: OFFLINE };
  }
}

/** "2026-12-24T18:30" typed in Nairobi becomes an exact moment. */
export const fromNairobi = (local: string) => new Date(`${local}:00+03:00`);

/** The current Nairobi time, in the form a date-time field expects. */
export function nairobiNow(minutesAhead = 0): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Nairobi", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(Date.now() + minutesAhead * 60000));
  const get = (type: string) => parts.find((part) => part.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}
