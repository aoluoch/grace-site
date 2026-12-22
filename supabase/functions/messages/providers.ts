/** Email through Resend. */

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

/**
 * One email. The idempotency key makes Resend send it only once, even if the
 * same email is retried. "permanent" means retrying would not help. "limited"
 * means we asked too quickly, which says nothing about the email itself.
 */
export async function sendEmail(
  key: string,
  from: string,
  replyTo: string,
  email: Email,
  idempotencyKey: string,
): Promise<Outcome & { permanent: boolean; limited?: boolean }> {
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({ from, reply_to: replyTo, ...email }),
      signal: AbortSignal.timeout(15000),
    });
    const result = await response.json().catch(() => null);
    if (response.ok && result?.id) return { ok: true, provider_id: String(result.id), permanent: false };
    const error = `Email provider: ${response.status} ${String(result?.message ?? "").slice(0, 160)}`.trim();
    // A bad address or a refused sender won't change by trying again. Limits and outages may.
    const permanent = response.status === 422 || response.status === 400;
    return { ok: false, error, permanent, limited: response.status === 429 };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message.slice(0, 160) : "network error", permanent: false };
  }
}
