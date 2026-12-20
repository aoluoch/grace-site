import { SUPABASE_URL } from "./config";

export interface Member {
  token: string;
  name: string;
  email: string;
}

const STORAGE_KEY = `sb-${new URL(SUPABASE_URL).hostname.split(".")[0]}-auth-token`;

/**
 * The signed-in member, or null. Visitors who never signed in skip loading the
 * Supabase client altogether, which keeps public pages light.
 */
export async function getMember(): Promise<Member | null> {
  try {
    if (!localStorage.getItem(STORAGE_KEY)) return null;
    const { supabase } = await import("./supabase");
    const { data } = await supabase.auth.getSession();
    const session = data.session;
    if (!session) return null;
    return {
      token: session.access_token,
      name: String(session.user.user_metadata.full_name ?? ""),
      email: session.user.email ?? "",
    };
  } catch {
    return null;
  }
}
