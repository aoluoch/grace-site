/**
 * Emails sent after something happens on the website: receipts for gifts and
 * orders, delivery updates, a welcome for new subscribers, and confirmations
 * for forms and appointments. Every value is escaped. Prayer and counselling
 * messages are never included, only their reference.
 */

export type Kind =
  | "gift_receipt" | "gift_review" | "gift_refunded"
  | "order_confirmed" | "order_review" | "order_shipped" | "order_delivered" | "order_cancelled" | "order_refunded"
  | "newsletter_welcome" | "request_received" | "appointment_booked" | "appointment_cancelled";

export interface Rendered {
  subject: string;
  html: string;
  text: string;
}

type Payload = Record<string, unknown>;

const NAVY = "#14243c";
const GOLD = "#c5a059";
const IVORY = "#faf8f3";
const SLATE = "#536174";
const LINE = "#e4e0d6";
const SANS = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
const SERIF = "'Playfair Display', Georgia, 'Times New Roman', serif";
const PHONE = "0759 212574";
const TEL = "+254759212574";
const CONTACT_EMAIL = "gracearenakenya@gmail.com";
const ADDRESS = "Bungoma Road, off Baricho Road, Nairobi, Kenya";

/** Same as FUNDS in supabase/functions/pay/validate.ts (each function is deployed on its own). */
export const FUNDS: Record<string, string> = {
  tithes_offerings: "Tithes & offerings",
  seed_partnership: "Seed & partnership",
  missions_outreach: "Missions & outreach",
};

export const escape = (value: unknown) =>
  String(value ?? "").replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const str = (value: unknown) => (typeof value === "string" ? value : value == null ? "" : String(value));
const num = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : Number(value) || 0);

export const kes = (amount: unknown) => `KES ${num(amount).toLocaleString("en-KE")}`;

export function when(value: unknown, withTime = true): string {
  const date = new Date(str(value));
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Nairobi",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit", hour12: true } : {}),
  }).format(date) + (withTime ? " (Nairobi time)" : "");
}

/** Pieces of an email, kept as HTML and plain text side by side. */
interface Block {
  html: string;
  text: string;
}

const para = (text: string): Block => ({
  html: `<p style="margin:0 0 16px;font-family:${SANS};font-size:15px;line-height:24px;color:${NAVY};">${escape(text)}</p>`,
  text,
});

const note = (text: string): Block => ({
  html: `<p style="margin:0 0 12px;font-family:${SANS};font-size:13px;line-height:20px;color:${SLATE};">${escape(text)}</p>`,
  text,
});

const button = (href: string, label: string): Block => ({
  html: `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:8px 0 24px;"><tr><td align="center" bgcolor="${NAVY}" style="border-radius:5px;"><a href="${escape(href)}" target="_blank" style="display:inline-block;padding:13px 26px;font-family:${SANS};font-size:15px;font-weight:700;line-height:20px;color:#ffffff;text-decoration:none;border-radius:5px;">${escape(label)}</a></td></tr></table>`,
  text: `${label}: ${href}`,
});

/** A two-column summary, such as reference, amount and date. */
const facts = (rows: [string, string][]): Block => ({
  html: `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:4px 0 20px;background:${IVORY};border:1px solid ${LINE};border-radius:8px;">${
    rows.filter(([, value]) => value).map(([label, value], index) =>
      `<tr><td style="padding:10px 16px;${index ? `border-top:1px solid ${LINE};` : ""}font-family:${SANS};font-size:13px;color:${SLATE};width:40%;vertical-align:top;">${escape(label)}</td><td style="padding:10px 16px;${index ? `border-top:1px solid ${LINE};` : ""}font-family:${SANS};font-size:14px;font-weight:600;color:${NAVY};vertical-align:top;">${escape(value)}</td></tr>`
    ).join("")
  }</table>`,
  text: rows.filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`).join("\n"),
});

const callout = (text: string): Block => ({
  html: `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:4px 0 20px;"><tr><td style="background:${IVORY};border-left:4px solid ${GOLD};padding:14px 16px;font-family:${SANS};font-size:14px;line-height:22px;color:${NAVY};">${escape(text)}</td></tr></table>`,
  text,
});

interface Item { name: string; variant: string | null; quantity: number; unit_price: number }

function itemsTable(payload: Payload): Block {
  const items = (Array.isArray(payload.items) ? payload.items : []) as Item[];
  const line = (label: string, value: string, strong = false) =>
    `<tr><td style="padding:6px 0;font-family:${SANS};font-size:14px;color:${strong ? NAVY : SLATE};${strong ? "font-weight:700;" : ""}">${escape(label)}</td><td align="right" style="padding:6px 0;font-family:${SANS};font-size:14px;color:${NAVY};${strong ? "font-weight:700;" : ""}">${escape(value)}</td></tr>`;
  const vatLabel = payload.vat_included ? "VAT (included)" : "VAT";
  const rows = items.map((item) => {
    const name = `${str(item.name)}${item.variant ? ` (${str(item.variant)})` : ""} × ${num(item.quantity)}`;
    return line(name, kes(num(item.unit_price) * num(item.quantity)));
  }).join("");
  const html = `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:4px 0 20px;border-top:1px solid ${LINE};border-bottom:1px solid ${LINE};">${rows}
<tr><td colspan="2" style="border-top:1px solid ${LINE};font-size:0;line-height:0;">&nbsp;</td></tr>
${line("Subtotal", kes(payload.subtotal))}${line(payload.method === "express" ? "Express delivery" : "Standard delivery", num(payload.delivery) ? kes(payload.delivery) : "Free")}${num(payload.vat) ? line(vatLabel, kes(payload.vat)) : ""}${line("Total paid", kes(payload.total), true)}</table>`;
  const text = [
    ...items.map((item) => `- ${str(item.name)}${item.variant ? ` (${str(item.variant)})` : ""} × ${num(item.quantity)}: ${kes(num(item.unit_price) * num(item.quantity))}`),
    `Subtotal: ${kes(payload.subtotal)}`,
    `Delivery: ${num(payload.delivery) ? kes(payload.delivery) : "Free"}`,
    ...(num(payload.vat) ? [`${vatLabel}: ${kes(payload.vat)}`] : []),
    `Total paid: ${kes(payload.total)}`,
  ].join("\n");
  return { html, text };
}

function deliveryAddress(payload: Payload): string {
  const customer = (payload.customer ?? {}) as Record<string, unknown>;
  return [customer.address, customer.city, customer.county].map(str).filter(Boolean).join(", ");
}

interface Layout {
  subject: string;
  preheader: string;
  eyebrow: string;
  heading: string;
  blocks: Block[];
  reason: string;
  unsubscribe?: string;
  test?: boolean;
}

function layout(site: string, page: Layout): Rendered {
  const subject = page.test ? `[Test] ${page.subject}` : page.subject;
  const testBanner = page.test
    ? callout("This was a test payment. No real money was taken.")
    : { html: "", text: "" };
  const blocks = [testBanner, ...page.blocks];
  const unsubscribeHtml = page.unsubscribe
    ? ` <a href="${escape(page.unsubscribe)}" style="color:${SLATE};">Unsubscribe</a>.`
    : "";
  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="x-apple-disable-message-reformatting"><meta name="color-scheme" content="light"><title>${escape(subject)}</title>
<style>@media (max-width:620px){.card{padding:28px 22px !important}.heading{font-size:26px !important;line-height:32px !important}}</style></head>
<body style="margin:0;padding:0;background:${IVORY};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escape(page.preheader)}&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:${IVORY};"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;">
<tr><td style="background:${NAVY};border-radius:10px 10px 0 0;padding:22px 32px;"><a href="${escape(site)}" style="text-decoration:none;"><span style="font-family:${SANS};font-size:18px;font-weight:800;letter-spacing:0.5px;color:#ffffff;">GRACE ARENA</span><br><span style="font-family:${SANS};font-size:11px;font-weight:700;letter-spacing:3px;color:${GOLD};">MINISTRIES</span></a></td></tr>
<tr><td style="height:4px;background:${GOLD};font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td class="card" style="background:#ffffff;padding:40px 40px 28px;border:1px solid ${LINE};border-top:0;border-radius:0 0 10px 10px;">
<p style="margin:0 0 10px;font-family:${SANS};font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:${SLATE};">${escape(page.eyebrow)}</p>
<h1 class="heading" style="margin:0 0 20px;font-family:${SERIF};font-size:30px;font-weight:400;line-height:36px;color:${NAVY};">${escape(page.heading)}</h1>
${blocks.map((block) => block.html).join("\n")}
<p style="margin:24px 0 0;font-family:${SANS};font-size:15px;line-height:24px;color:${NAVY};">God bless you,<br><strong>Grace Arena Ministries</strong></p>
</td></tr>
<tr><td style="padding:24px 16px 0;text-align:center;font-family:${SANS};font-size:12px;line-height:18px;color:${SLATE};">
<p style="margin:0 0 8px;">${escape(page.reason)}${unsubscribeHtml}</p>
<p style="margin:0 0 8px;">Grace Arena Ministries · ${escape(ADDRESS)}<br><a href="tel:${TEL}" style="color:${SLATE};">${PHONE}</a> · <a href="mailto:${CONTACT_EMAIL}" style="color:${SLATE};">${CONTACT_EMAIL}</a></p>
<p style="margin:0;"><a href="${escape(site)}/contact" style="color:${SLATE};">Contact us</a> · <a href="${escape(site)}/privacy-policy" style="color:${SLATE};">Privacy policy</a></p>
</td></tr></table></td></tr></table></body></html>`;
  const text = [
    page.heading,
    "",
    ...blocks.filter((block) => block.text).map((block) => `${block.text}\n`),
    "God bless you,",
    "Grace Arena Ministries",
    "",
    "--",
    page.reason,
    ...(page.unsubscribe ? [`Unsubscribe: ${page.unsubscribe}`] : []),
    `Grace Arena Ministries · ${ADDRESS} · ${PHONE} · ${CONTACT_EMAIL}`,
  ].join("\n");
  return { subject, html, text };
}

const GIVING_REASON = "You received this email because you gave online to Grace Arena Ministries.";
const ORDER_REASON = "You received this email because you ordered from the GAM Shop.";

const REQUESTS: Record<string, { name: string; heading: string; next: string; link?: [string, string] }> = {
  prayer: {
    name: "prayer request",
    heading: "We have received your prayer request",
    next: "Our prayer team will stand with you in prayer. Only the prayer team can read your request.",
    link: ["/prayer", "Visit the Prayer Centre"],
  },
  counselling: {
    name: "counselling request",
    heading: "We have received your request",
    next: "A member of our professional care team will contact you to arrange a time. Your request is kept confidential. If you or someone else is in immediate danger, contact local emergency services straight away.",
    link: ["/professional-help", "About professional help"],
  },
  testimony: {
    name: "testimony",
    heading: "Thank you for sharing your testimony",
    next: "Our team will read it. We only publish testimonies when you have agreed, and we may contact you first.",
    link: ["/testimonies", "Read testimonies"],
  },
  membership: {
    name: "membership application",
    heading: "Thank you for applying for membership",
    next: "Our membership team will contact you about the next steps, including the new believers and discipleship classes.",
    link: ["/membership", "About membership"],
  },
  visit: {
    name: "visit plan",
    heading: "We look forward to welcoming you",
    next: "Thank you for letting us know you are coming. Someone from our welcome team may contact you before your visit.",
    link: ["/locations", "Service times and directions"],
  },
  event: {
    name: "event registration",
    heading: "You are registered",
    next: "Please arrive a little early. If your plans change, let us know so someone else can have your place.",
    link: ["/account/events", "See my events"],
  },
};

/** Builds one email. Returns null for a kind it doesn't know, which is then marked failed. */
export function render(kind: string, payload: Payload, site: string, unsubscribe?: string): Rendered | null {
  const test = payload.test === true;
  const fund = FUNDS[str(payload.fund)] ?? str(payload.fund);

  switch (kind as Kind) {
    case "gift_receipt":
      return layout(site, {
        subject: `Thank you for your gift of ${kes(payload.amount)}`,
        preheader: `Your gift to ${fund} has been received.`,
        eyebrow: "Giving receipt",
        heading: "Thank you for your gift",
        blocks: [
          para("Hello,"),
          para("Thank you for giving to Grace Arena Ministries. Your generosity supports the work of the ministry and the people we serve."),
          facts([["Amount", kes(payload.amount)], ["Given to", fund], ["Reference", str(payload.reference)],
            ["Date", when(payload.paid_at)], ["Paid with", str(payload.channel).replace(/_/g, " ")],
            ...(payload.anonymous ? [["Shown as", "Anonymous"] as [string, string]] : [])]),
          note("Keep this email as your receipt. If you have an account, your giving history is in My account."),
          button(`${site}/account/giving`, "See my giving"),
          note(`If anything about this gift looks wrong, call us on ${PHONE} and quote the reference above.`),
        ],
        reason: GIVING_REASON,
        test,
      });

    case "gift_review":
      return layout(site, {
        subject: "We are checking your gift",
        preheader: "Your payment needs a quick check by our finance team.",
        eyebrow: "Giving",
        heading: "We are checking your gift",
        blocks: [
          para("Hello,"),
          para("Thank you for giving. The amount we received did not match the amount you chose, so our finance team will check it and contact you if anything is needed."),
          facts([["Reference", str(payload.reference)], ["Given to", fund], ["Amount chosen", kes(payload.amount)]]),
          note(`You don't need to pay again. Questions? Call ${PHONE} and quote the reference.`),
        ],
        reason: GIVING_REASON,
        test,
      });

    case "gift_refunded":
      return layout(site, {
        subject: "Your gift has been refunded",
        preheader: `Your gift of ${kes(payload.amount)} has been refunded.`,
        eyebrow: "Giving",
        heading: "Your gift has been refunded",
        blocks: [
          para("Hello,"),
          para(`Your gift of ${kes(payload.amount)} to ${fund} has been refunded to the account you paid from. Depending on your bank or M-Pesa, it can take a few days to appear.`),
          facts([["Reference", str(payload.reference)], ["Amount", kes(payload.amount)]]),
          note(`Questions? Call ${PHONE} and quote the reference.`),
        ],
        reason: GIVING_REASON,
        test,
      });

    case "order_confirmed":
      return layout(site, {
        subject: `Order ${str(payload.number)} confirmed`,
        preheader: `Thank you for your order. We've received your payment of ${kes(payload.total)}.`,
        eyebrow: "GAM Shop",
        heading: "Thank you for your order",
        blocks: [
          para("Hello,"),
          para("We've received your payment and we're preparing your order. We'll email you again when it's on its way."),
          facts([["Order number", str(payload.number)], ["Date", when(payload.paid_at)],
            ["Delivery", payload.method === "express" ? "Express" : "Standard"], ["Deliver to", deliveryAddress(payload)]]),
          itemsTable(payload),
          button(`${site}/account/orders`, "Track my order"),
          note(`Questions about your order? Call ${PHONE} or reply to this email, and quote your order number.`),
        ],
        reason: ORDER_REASON,
        test,
      });

    case "order_review":
      return layout(site, {
        subject: `We are checking the payment for ${str(payload.number)}`,
        preheader: "Your payment needs a quick check before we prepare your order.",
        eyebrow: "GAM Shop",
        heading: "We are checking your payment",
        blocks: [
          para("Hello,"),
          para("The amount we received for your order did not match the order total, so our team will check it and contact you. Please don't pay again."),
          facts([["Order number", str(payload.number)], ["Order total", kes(payload.total)]]),
          note(`Questions? Call ${PHONE} and quote your order number.`),
        ],
        reason: ORDER_REASON,
        test,
      });

    case "order_shipped":
      return layout(site, {
        subject: `Order ${str(payload.number)} is on its way`,
        preheader: "Good news: your GAM Shop order has been sent.",
        eyebrow: "GAM Shop",
        heading: "Your order is on its way",
        blocks: [
          para("Hello,"),
          para("Your order has left us and is on its way to you."),
          facts([["Order number", str(payload.number)], ["Delivering to", deliveryAddress(payload)],
            ["Tracking", str(payload.tracking)]]),
          button(`${site}/account/orders`, "Track my order"),
          note(`If it hasn't arrived within a few days, call ${PHONE} and quote your order number.`),
        ],
        reason: ORDER_REASON,
        test,
      });

    case "order_delivered":
      return layout(site, {
        subject: `Order ${str(payload.number)} has been delivered`,
        preheader: "Your GAM Shop order has been delivered.",
        eyebrow: "GAM Shop",
        heading: "Your order has been delivered",
        blocks: [
          para("Hello,"),
          para("Your order has been delivered. We hope it blesses you."),
          facts([["Order number", str(payload.number)]]),
          para("If you have a moment, you can review what you bought in My account. It helps others choose."),
          button(`${site}/account/orders`, "Review my order"),
          note(`Something wrong with your order? Call ${PHONE} within 7 days and quote your order number.`),
        ],
        reason: ORDER_REASON,
        test,
      });

    case "order_cancelled":
      return layout(site, {
        subject: `Order ${str(payload.number)} has been cancelled`,
        preheader: "Your GAM Shop order has been cancelled.",
        eyebrow: "GAM Shop",
        heading: "Your order has been cancelled",
        blocks: [
          para("Hello,"),
          para(`Your order ${str(payload.number)} has been cancelled. Because you had already paid, ${kes(payload.total)} will be refunded to the account you paid from. We'll email you when the refund is made.`),
          note(`Questions? Call ${PHONE} and quote your order number.`),
        ],
        reason: ORDER_REASON,
        test,
      });

    case "order_refunded":
      return layout(site, {
        subject: `Refund for order ${str(payload.number)}`,
        preheader: `Your refund of ${kes(payload.total)} has been made.`,
        eyebrow: "GAM Shop",
        heading: "Your refund has been made",
        blocks: [
          para("Hello,"),
          para(`We have refunded ${kes(payload.total)} for order ${str(payload.number)} to the account you paid from. Depending on your bank or M-Pesa, it can take a few days to appear.`),
          note(`Questions? Call ${PHONE} and quote your order number.`),
        ],
        reason: ORDER_REASON,
        test,
      });

    case "newsletter_welcome":
      return layout(site, {
        subject: "Welcome to Grace Arena updates",
        preheader: "You'll now hear about services, events and news from Grace Arena.",
        eyebrow: "Welcome",
        heading: "Thank you for subscribing",
        blocks: [
          para("Hello,"),
          para("You'll now receive updates from Grace Arena Ministries: upcoming services and events, announcements and news from the ministry. We only send what's worth reading, and never share your address."),
          button(`${site}/events`, "See upcoming events"),
          note("If you didn't sign up, or change your mind, use the unsubscribe link below and you won't hear from us again."),
        ],
        reason: "You received this email because this address was signed up for Grace Arena updates.",
        unsubscribe,
      });

    case "request_received": {
      const kindName = str(payload.kind);
      const info = REQUESTS[kindName] ?? REQUESTS.prayer;
      const isEvent = kindName === "event";
      const rows: [string, string][] = [["Reference", str(payload.reference)]];
      if (isEvent) {
        rows.push(["Event", str(payload.event_title)], ["Date", when(payload.event_date, false)],
          ["Places", String(num(payload.party_size) || 1)]);
      }
      return layout(site, {
        subject: isEvent ? `You're registered: ${str(payload.event_title)}` : `We received your ${info.name}`,
        preheader: info.next,
        eyebrow: isEvent ? "Event registration" : "Grace Arena",
        heading: info.heading,
        blocks: [
          para("Hello,"),
          para(isEvent ? "Thank you for registering. Your place is confirmed." : `Thank you. Your ${info.name} has reached us.`),
          facts(rows),
          para(info.next),
          ...(info.link ? [button(`${site}${info.link[0]}`, info.link[1])] : []),
          note(`If you need to reach us, call ${PHONE} and quote your reference.`),
        ],
        reason: "You received this email because this address was used on a form on the Grace Arena website. If that wasn't you, you can ignore it.",
      });
    }

    case "appointment_booked":
      return layout(site, {
        subject: `Your appointment is booked: ${when(payload.starts_at, false)}`,
        preheader: `${str(payload.type) || "Spiritual guidance"} at ${when(payload.starts_at)}.`,
        eyebrow: "Appointments",
        heading: "Your appointment is booked",
        blocks: [
          para("Hello,"),
          para("Thank you for booking. We look forward to meeting with you."),
          facts([["Appointment", str(payload.type) || "Spiritual guidance"], ["When", when(payload.starts_at)],
            ["How", payload.mode === "online" ? "Online (we will send you the details)" : "In person at Bungoma Road"],
            ["Reference", str(payload.reference)]]),
          para("If you can no longer come, please cancel in My account so someone else can take the time."),
          button(`${site}/account/appointments`, "Manage my appointment"),
        ],
        reason: "You received this email because you booked an appointment on the Grace Arena website.",
      });

    case "appointment_cancelled":
      return layout(site, {
        subject: "Your appointment has been cancelled",
        preheader: `Your appointment on ${when(payload.starts_at, false)} has been cancelled.`,
        eyebrow: "Appointments",
        heading: "Your appointment has been cancelled",
        blocks: [
          para("Hello,"),
          para(payload.by_ministry
            ? "We're sorry, but the ministry has had to cancel your appointment. Please choose another time that suits you."
            : "As you asked, your appointment has been cancelled."),
          facts([["Appointment", str(payload.type) || "Spiritual guidance"], ["Was on", when(payload.starts_at)],
            ["Reference", str(payload.reference)]]),
          button(`${site}/spiritual-guidance`, "Book another time"),
        ],
        reason: "You received this email because of an appointment booked on the Grace Arena website.",
      });
  }
  return null;
}
