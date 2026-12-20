export type Tone = "gold" | "green" | "wine" | "mist";

const STATUS: Record<string, { label: string; tone: Tone }> = {
  received: { label: "Received", tone: "gold" },
  in_review: { label: "In review", tone: "mist" },
  follow_up: { label: "Follow-up", tone: "gold" },
  completed: { label: "Completed", tone: "green" },
  declined: { label: "Closed", tone: "mist" },
  published: { label: "Published", tone: "green" },
  confirmed: { label: "Confirmed", tone: "green" },
  attended: { label: "Attended", tone: "green" },
  cancelled: { label: "Cancelled", tone: "mist" },
  pending: { label: "Awaiting payment", tone: "gold" },
  paid: { label: "Paid", tone: "green" },
  failed: { label: "Not paid", tone: "mist" },
  expired: { label: "Expired", tone: "mist" },
  review: { label: "Needs checking", tone: "wine" },
  refunded: { label: "Refunded", tone: "mist" },
  processing: { label: "Processing", tone: "gold" },
  shipped: { label: "Shipped", tone: "mist" },
  delivered: { label: "Delivered", tone: "green" },
  approved: { label: "Approved", tone: "green" },
  rejected: { label: "Hidden", tone: "mist" },
  draft: { label: "Draft", tone: "gold" },
  scheduled: { label: "Scheduled", tone: "mist" },
  sending: { label: "Sending", tone: "gold" },
  sent: { label: "Sent", tone: "green" },
  missed: { label: "Missed", tone: "wine" },
};

export const statusOf = (status: string) =>
  STATUS[status] ?? { label: status, tone: "mist" as const };

export const KIND_LABEL = {
  prayer: "Prayer",
  counselling: "Counselling",
  testimony: "Testimony",
  membership: "Membership",
  visit: "Visit",
  event: "Event registration",
};

export const MODE_LABEL = { online: "Online", in_person: "In person" };
