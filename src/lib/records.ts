import { supabase } from "./supabase";

/** Rows as the website reads them. Private text is never part of these. */

export type RequestKind =
  | "prayer"
  | "counselling"
  | "testimony"
  | "membership"
  | "visit"
  | "event";

export interface RequestRow {
  id: string;
  reference: string;
  kind: RequestKind;
  category: string | null;
  status: string;
  assigned_to: string | null;
  event_id: string | null;
  event_title: string | null;
  event_date: string | null;
  party_size: number;
  created_at: string;
  updated_at: string;
}

export interface SlotRow {
  id: string;
  starts_at: string;
  ends_at: string;
  mode: "online" | "in_person";
  capacity: number;
  booked: number;
  status: "open" | "closed";
  type: { name: string };
}

export interface AppointmentRow {
  id: string;
  reference: string;
  status: string;
  slot: Pick<SlotRow, "id" | "starts_at" | "mode" | "type">;
}

export interface MediaRow {
  id: string;
  slug: string;
  kind: "video" | "audio" | "devotional" | "gallery";
  title: string;
  speaker: string | null;
  topic: string | null;
  scripture: string | null;
  description: string | null;
  body: string | null;
  video_id: string | null;
  audio_url: string | null;
  image_path: string | null;
  image_alt: string | null;
  published: boolean;
  published_at: string | null;
  created_at: string;
}

export interface TestimonyRow {
  id: string;
  display_name: string;
  category: string | null;
  title: string;
  body: string;
  published_at: string;
}

export const REQUEST_COLUMNS =
  "id, reference, kind, category, status, assigned_to, event_id, event_title, event_date, party_size, created_at, updated_at";

export const SLOT_COLUMNS =
  "id, starts_at, ends_at, mode, capacity, booked, status, type:appointment_types(name)";

/** Returns the rows, or throws so the page can show its error state. */
export async function rows<T>(
  query: PromiseLike<{ data: unknown; error: { message: string } | null }>,
): Promise<T> {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data as T;
}

const STEP = 500;

/**
 * Every row of a list that a page needs whole. The database service returns at
 * most 1,000 rows at a time, without saying so, so this asks in steps.
 * `query` must sort by something unique (add the id last).
 */
export async function allRows<T>(
  query: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>,
): Promise<T[]> {
  const all: T[] = [];
  for (;;) {
    const part = await rows<T[]>(query(all.length, all.length + STEP - 1));
    all.push(...part);
    if (part.length < STEP) return all;
  }
}

/** How many rows match, for a query made with `COUNT_ONLY`. No rows are sent. */
export const COUNT_ONLY = { count: "exact", head: true } as const;
export async function total(
  query: PromiseLike<{ count: number | null; error: { message: string } | null }>,
): Promise<number> {
  const { count, error } = await query;
  // A refused count carries no message, only a missing number.
  if (error || count === null) throw new Error(error?.message || "The count failed");
  return count;
}

const MESSAGES: Record<string, string> = {
  slot_unavailable: "That time has just been taken. Please choose another.",
  already_booked: "You have already booked this time.",
  too_many_bookings: "You can hold up to three upcoming appointments. Cancel one to book another.",
  sign_in_required: "Please sign in to book.",
  invalid_details: "Please check your details and try again.",
  cannot_cancel: "This can no longer be cancelled.",
  not_allowed: "Your role does not allow this.",
  invalid_status: "That status change is not possible.",
  no_consent: "The author has not agreed to publication.",
  no_such_account: "No confirmed account uses that email address.",
  cannot_remove_self: "You cannot remove your own administrator role.",
  cannot_change_self: "You cannot change your own roles. Ask another super admin.",
  event_full: "There are not enough places left for this event.",
  cannot_review: "Only people who bought this item can review it, once.",
  not_paid: "This order has not been paid, so it cannot move forward.",
  stock_below_zero: "Stock cannot go below zero.",
  invalid_time: "Choose a time from now up to 90 days ahead.",
  no_recipients: "Nobody in this audience has agreed to receive this kind of message yet.",
  audience_changed: "The number of recipients has changed. Please check it again.",
  registration_closed: "Registration for this event is closed.",
};

/** Calls a database function and returns its result or a readable message. */
export async function call<T = null>(
  name: string,
  args: Record<string, unknown> = {},
): Promise<{ data: T; error: null } | { data: null; error: string }> {
  const { data, error } = await supabase.rpc(name, args);
  if (!error) return { data: data as T, error: null };
  const known = Object.keys(MESSAGES).find((code) => error.message.includes(code));
  return {
    data: null,
    error: known ? MESSAGES[known] : "Something went wrong. Please try again.",
  };
}

export const mediaUrl = (path: string) =>
  supabase.storage.from("media").getPublicUrl(path).data.publicUrl;
