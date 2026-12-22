/**
 * Values every visitor's browser needs. They are public by design: the
 * publishable key grants nothing on its own, because the database's access
 * rules decide what each person can do. Secrets never belong in this file.
 */
export const SUPABASE_URL = "https://avzelvtxavhuhoudpxjk.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_g1q8rJncKT7FdAtqcoep8Q_v20zOXHG";

/** Cloudflare Turnstile site key. The bot check appears once this is set. */
export const TURNSTILE_SITE_KEY = "0x4AAAAAAG7QAU3jyf0w4NXA";

/** Shown when a form is sent before Cloudflare's check has passed. */
export const BOT_CHECK_MESSAGE = "Please complete the security check above, then try again.";
