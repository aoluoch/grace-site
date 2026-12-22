import { type Errors, type Form, validate } from "../../supabase/functions/submit/validate.ts";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./config";
import { getMember } from "./member";

export type { Errors, Form };

export type Outcome =
  | { ok: true; reference: string | null }
  | { ok: false; message: string; errors: Errors };

const OFFLINE = "We couldn’t send that. Check your connection and try again.";

/** Text fields become strings and checkboxes become true or false. */
export function readForm(form: HTMLFormElement): Record<string, string | boolean> {
  const values: Record<string, string | boolean> = {};
  for (const element of Array.from(form.elements)) {
    if (element instanceof HTMLInputElement && element.type === "checkbox") {
      values[element.name] = element.checked;
    } else if (
      (element instanceof HTMLInputElement ||
        element instanceof HTMLTextAreaElement ||
        element instanceof HTMLSelectElement) &&
      element.name
    ) {
      values[element.name] = element.value;
    }
  }
  return values;
}

/** What is wrong with each field, or an empty object. The server checks again. */
export function check(form: Form, values: Record<string, string | boolean>): Errors {
  return validate(form, values).errors;
}

/** Checks the form here for speed, then sends it to be checked again and saved. */
export async function submit(
  form: Form,
  { website, ...data }: Record<string, string | boolean>,
  token: string | null,
): Promise<Outcome> {
  const { errors } = validate(form, data);
  if (Object.keys(errors).length > 0) {
    return { ok: false, message: "Please check the highlighted fields.", errors };
  }
  try {
    const member = await getMember();
    const response = await fetch(`${SUPABASE_URL}/functions/v1/submit`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_PUBLISHABLE_KEY,
        ...(member ? { Authorization: `Bearer ${member.token}` } : {}),
      },
      body: JSON.stringify({ form, data, token, website }),
    });
    const body = await response.json();
    if (!response.ok) {
      return { ok: false, message: body.error ?? OFFLINE, errors: body.errors ?? {} };
    }
    return { ok: true, reference: body.reference ?? null };
  } catch {
    return { ok: false, message: OFFLINE, errors: {} };
  }
}
