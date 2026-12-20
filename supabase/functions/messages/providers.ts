/** Email through Resend, SMS through Africa's Talking. */

export interface Outcome {
  ok: boolean;
  provider_id?: string;
  error?: string;
}

export interface Email {
  to: string;
  subject: string;
  html: string;
  text: string;
  headers?: Record<string, string>;
}

/** Up to 100 emails in one request. Returns one outcome per email, in order. */
export async function sendEmails(
  key: string,
  from: string,
  replyTo: string,
  emails: Email[],
  idempotencyKey: string,
): Promise<Outcome[]> {
  const response = await fetch("https://api.resend.com/emails/batch", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify(emails.map((email) => ({ from, reply_to: replyTo, ...email }))),
    signal: AbortSignal.timeout(20000),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !Array.isArray(result?.data)) {
    const error = `Email provider: ${response.status} ${String(result?.message ?? "").slice(0, 160)}`.trim();
    return emails.map(() => ({ ok: false, error }));
  }
  return emails.map((_, index) => {
    const id = result.data[index]?.id;
    return id ? { ok: true, provider_id: String(id) } : { ok: false, error: "No id returned" };
  });
}

// Africa's Talking codes meaning the message was accepted.
const ACCEPTED = new Set([100, 101, 102]);

export async function sendSms(
  account: { username: string; key: string; sender?: string },
  to: string,
  message: string,
): Promise<Outcome> {
  const host = account.username === "sandbox" ? "api.sandbox.africastalking.com" : "api.africastalking.com";
  const form = new URLSearchParams({ username: account.username, to, message });
  if (account.sender) form.set("from", account.sender);
  const response = await fetch(`https://${host}/version1/messaging`, {
    method: "POST",
    headers: {
      apiKey: account.key,
      Accept: "application/json",
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form,
    signal: AbortSignal.timeout(15000),
  });
  const result = await response.json().catch(() => null);
  const recipient = result?.SMSMessageData?.Recipients?.[0];
  if (response.ok && recipient && ACCEPTED.has(Number(recipient.statusCode))) {
    return { ok: true, provider_id: String(recipient.messageId ?? "") };
  }
  return {
    ok: false,
    error: `SMS provider: ${response.status} ${String(recipient?.status ?? result?.SMSMessageData?.Message ?? "").slice(0, 160)}`.trim(),
  };
}
