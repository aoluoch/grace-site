import {
  type AppointmentRow,
  REQUEST_COLUMNS,
  type RequestKind,
  type RequestRow,
  rows,
} from "./records";
import { supabase } from "./supabase";

/**
 * A member's own records. The filter matters for staff, whose role also lets
 * them read other people's requests.
 */
export async function myRequests(kinds: RequestKind[]): Promise<RequestRow[]> {
  const { data } = await supabase.auth.getSession();
  return rows(
    supabase
      .from("requests")
      .select(REQUEST_COLUMNS)
      .eq("user_id", data.session?.user.id ?? "")
      .in("kind", kinds)
      .order("created_at", { ascending: false })
      .limit(100),
  );
}

export async function myAppointments(): Promise<AppointmentRow[]> {
  const { data } = await supabase.auth.getSession();
  return rows(
    supabase
      .from("appointments")
      .select(
        "id, reference, status, slot:appointment_slots(id, starts_at, mode, type:appointment_types(name))",
      )
      .eq("user_id", data.session?.user.id ?? "")
      .order("created_at", { ascending: false })
      .limit(100),
  );
}
