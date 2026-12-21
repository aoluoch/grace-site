/**
 * Password reset links carry a one-time token (?token_hash=…&type=recovery).
 * Opening the link signs nobody in: the token is only used when the new
 * password is saved. It is read once, removed from the address bar and
 * history, and kept for this tab only.
 */
const KEY = "grace-reset-token";
/** Reset links work for 1 hour after they are sent, so this is the most it can still be good for. */
const KEEP_MS = 60 * 60 * 1000;

const params = new URLSearchParams(window.location.search);
const token = params.get("token_hash");
if (token && params.get("type") === "recovery") {
  sessionStorage.setItem(KEY, JSON.stringify({ token, at: Date.now() }));
  // A link that fell back to the home page still lands on the reset page.
  window.history.replaceState(null, "", "/reset-password");
}

/** The token from the email link this tab opened, if it may still be good. */
export function resetToken(): string | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { token: string; at: number } | null;
    return saved && Date.now() - saved.at < KEEP_MS ? saved.token : null;
  } catch {
    return null;
  }
}

export const forgetResetToken = () => sessionStorage.removeItem(KEY);
