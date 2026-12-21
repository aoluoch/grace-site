import type { User } from "@supabase/supabase-js";

/**
 * Supabase answers a sign-up for an email that already has an account with a
 * stand-in user that has no sign-in methods, and sends no email. That is how
 * an existing account shows itself.
 */
export const alreadyRegistered = (user: Pick<User, "identities"> | null) =>
  user !== null && (user.identities ?? []).length === 0;
