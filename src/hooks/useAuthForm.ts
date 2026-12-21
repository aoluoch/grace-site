import { type FormEvent, useRef, useState } from "react";
import { focusFirstError } from "../lib/focus";
import { TURNSTILE_SITE_KEY } from "../lib/config";
import { type Errors, readForm } from "../lib/submit";

const MESSAGES: Record<string, string> = {
  invalid_credentials: "That email and password don’t match.",
  email_not_confirmed: "Please confirm your email first. Check your inbox for the link.",
  over_request_rate_limit: "Too many attempts. Please wait a few minutes.",
  over_email_send_rate_limit: "Too many emails requested. Please wait a while.",
  weak_password: "Please choose a stronger password.",
  same_password: "Choose a password you haven’t used here before.",
  captcha_failed: "We could not confirm you are a person. Please try again.",
  session_not_found: "This link has expired. Please request a new one.",
  reauthentication_needed: "For your security, open a new reset link and try again.",
  mfa_verification_failed: "That security code didn’t work. Codes change every 30 seconds, so wait for the next one and try again.",
  mfa_code_required: "Your account uses two-step sign-in. Enter the code from your authenticator app to finish.",
  otp_expired: "This reset link has expired or was already used. Please request a new one.",
  user_already_exists: "An account with this email already exists. Sign in instead, or reset your password if you’ve forgotten it.",
  email_exists: "An account with this email already exists. Sign in instead, or reset your password if you’ve forgotten it.",
  insufficient_aal: "Your account uses two-step sign-in. Enter the code from your authenticator app as well.",
};

/** Shared behaviour for the sign-in, sign-up and password forms. */
export function useAuthForm(
  check: (values: Record<string, string>) => Errors,
  send: (values: Record<string, string>, token?: string) => Promise<{ error: { code?: string } | null }>,
  onDone: (values: Record<string, string>) => void | Promise<void>,
) {
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [code, setCode] = useState<string | null>(null);
  // Blocks a second submit before the first one finishes, such as from a double click.
  const busy = useRef(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy.current) return;
    const form = event.currentTarget;
    const values = Object.fromEntries(
      Object.entries(readForm(form)).map(([name, value]) => [name, String(value)]),
    );
    const found = check(values);
    setErrors(found);
    setMessage(null);
    setCode(null);
    if (Object.keys(found).length > 0) {
      focusFirstError(form);
      return;
    }
    if (TURNSTILE_SITE_KEY && !token) {
      setMessage("Please wait for the security check to finish.");
      return;
    }
    busy.current = true;
    setPending(true);
    const { error } = await send(values, token ?? undefined).catch(() => ({ error: { code: "network" } }));
    setPending(false);
    busy.current = false;
    if (error) {
      setCode(error.code ?? null);
      setMessage(MESSAGES[error.code ?? ""] ?? "Something went wrong. Please try again.");
      setToken(null);
      setAttempt((value) => value + 1);
      return;
    }
    await onDone(values);
  };

  return {
    onSubmit,
    message,
    /** The code of the last error, to offer the right next step. */
    code,
    pending,
    turnstile: { attempt, onToken: setToken },
    field: (name: string) => ({ name, error: errors[name] }),
  };
}

export const checkEmail = (email = ""): Errors =>
  /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())
    ? {}
    : { email: "Enter a valid email address." };

export function checkNewPassword({ password = "", confirm = "" }: Record<string, string>): Errors {
  if (password.length < 8) return { password: "Use at least 8 characters." };
  if (password !== confirm) return { confirm: "The passwords don’t match." };
  return {};
}
