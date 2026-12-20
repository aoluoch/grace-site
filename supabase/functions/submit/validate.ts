import {
  COUNSELLING_TYPES,
  FOLLOW_UP,
  GATHERINGS,
  LOCATIONS,
  MAX_EXTRA_ATTENDEES,
  MEETING,
  PRAYER_CATEGORIES,
  TESTIMONY_CATEGORIES,
} from "./options.ts";

export const FORMS = [
  "prayer",
  "counselling",
  "testimony",
  "membership",
  "visit",
  "event",
  "newsletter",
] as const;
export type Form = (typeof FORMS)[number];

export const isForm = (value: unknown): value is Form =>
  FORMS.includes(value as Form);

export type Errors = Record<string, string>;
export type Clean = Record<string, string | boolean | number | null>;

type Input = Record<string, unknown>;

/** Reads fields one at a time, keeping only what each form asks for. */
class Reader {
  errors: Errors = {};
  clean: Clean = {};
  private input: Input;

  constructor(input: Input) {
    this.input = input;
  }

  text(name: string, max: number, options: { optional?: boolean; message?: string } = {}) {
    const raw = this.input[name];
    const value = typeof raw === "string"
      // Control characters have no place in a form; new lines and tabs do.
      // deno-lint-ignore no-control-regex
      // eslint-disable-next-line no-control-regex
      ? raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim()
      : "";
    if (!value && !options.optional) {
      this.errors[name] = options.message ?? "Please fill this in.";
    } else if (value.length > max) {
      this.errors[name] = `Please keep this under ${max} characters.`;
    }
    this.clean[name] = value || null;
    return value;
  }

  email(optional = false) {
    const value = this.text("email", 254, { optional, message: "Enter your email address." });
    if (value && !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>".]{2,}$/.test(value)) {
      this.errors.email = "Enter a valid email address.";
    }
    return value;
  }

  phone(optional = false) {
    const value = this.text("phone", 32, { optional, message: "Enter your phone number." });
    if (value && !/^\+?[\d\s()-]{7,32}$/.test(value)) {
      this.errors.phone = "Enter a valid phone number.";
    }
    return value;
  }

  choice(name: string, allowed: readonly string[]) {
    const value = this.input[name];
    if (typeof value !== "string" || !allowed.includes(value)) {
      this.errors[name] = "Please choose an option.";
      return;
    }
    this.clean[name] = value;
  }

  flag(name: string) {
    this.clean[name] = this.input[name] === true;
  }

  consent(name: string, message = "Please tick this to continue.") {
    if (this.input[name] !== true) this.errors[name] = message;
    this.clean[name] = this.input[name] === true;
  }
}

export function validate(form: Form, input: Input): { errors: Errors; clean: Clean } {
  const read = new Reader(input);

  switch (form) {
    case "prayer": {
      read.text("name", 120);
      read.choice("category", PRAYER_CATEGORIES);
      read.text("title", 160);
      read.text("message", 5000);
      read.choice("follow_up", Object.keys(FOLLOW_UP));
      read.email(input.follow_up !== "email");
      read.phone(input.follow_up !== "phone");
      read.flag("hide_name");
      read.consent("consent");
      break;
    }
    case "counselling":
      read.text("name", 120);
      read.choice("category", COUNSELLING_TYPES);
      read.choice("meeting", Object.keys(MEETING));
      read.text("availability", 300);
      read.email();
      read.phone();
      read.consent("consent");
      break;
    case "testimony":
      read.text("name", 120);
      read.email();
      read.choice("category", TESTIMONY_CATEGORIES);
      read.text("title", 160);
      read.text("message", 6000);
      read.flag("anonymous");
      // Publishing is optional: a story can be shared with the ministry alone.
      read.flag("publish_consent");
      read.consent("consent");
      break;
    case "membership":
      read.text("name", 120);
      read.email();
      read.phone();
      read.choice("location", LOCATIONS);
      read.text("message", 2000);
      read.consent("consent");
      break;
    case "visit":
      read.text("name", 120);
      read.email();
      read.choice("category", GATHERINGS);
      read.phone(true);
      read.consent("consent");
      break;
    case "event": {
      read.text("name", 120);
      read.email();
      const eventId = read.text("event_id", 64);
      if (eventId && !/^[A-Za-z0-9_-]+$/.test(eventId)) {
        read.errors.event_id = "Unknown event.";
      }
      const extra = Number(input.extra_attendees ?? 0);
      if (!Number.isInteger(extra) || extra < 0 || extra > MAX_EXTRA_ATTENDEES) {
        read.errors.extra_attendees = "Please choose an option.";
      }
      read.clean.extra_attendees = extra;
      read.consent("consent");
      break;
    }
    case "newsletter":
      read.text("name", 120);
      read.email();
      read.flag("email_opt_in");
      read.flag("sms_opt_in");
      read.phone(input.sms_opt_in !== true);
      if (input.email_opt_in !== true && input.sms_opt_in !== true) {
        read.errors.email_opt_in = "Choose email, SMS or both.";
      }
      break;
  }

  return { errors: read.errors, clean: read.clean };
}
