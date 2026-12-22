import { REQUEST_COLUMNS, type RequestKind } from "./records";
import { supabase } from "./supabase";

export const myId = async () => (await supabase.auth.getSession()).data.session?.user.id ?? "";

/**
 * A member's own records. The filter matters for staff, whose role also lets
 * them read other people's requests. For `usePaged`.
 */
export const myRequests = (kinds: RequestKind[]) => async (from: number, to: number) =>
  supabase
    .from("requests")
    .select(REQUEST_COLUMNS)
    .eq("user_id", await myId())
    .in("kind", kinds)
    .order("created_at", { ascending: false })
    .order("id")
    .range(from, to);

export const myAppointments = async (from: number, to: number) =>
  supabase
    .from("appointments")
    .select("id, reference, status, slot:appointment_slots(id, starts_at, mode, type:appointment_types(name))")
    .eq("user_id", await myId())
    .order("created_at", { ascending: false })
    .order("id")
    .range(from, to);
