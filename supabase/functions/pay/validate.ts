/** Input checks for checkout and giving, shared with the website. */

export const FUNDS = {
  tithes_offerings: "Tithes & offerings",
  seed_partnership: "Seed & partnership",
  missions_outreach: "Missions & outreach",
};

export const COUNTIES = [
  "Baringo", "Bomet", "Bungoma", "Busia", "Elgeyo-Marakwet", "Embu", "Garissa", "Homa Bay",
  "Isiolo", "Kajiado", "Kakamega", "Kericho", "Kiambu", "Kilifi", "Kirinyaga", "Kisii",
  "Kisumu", "Kitui", "Kwale", "Laikipia", "Lamu", "Machakos", "Makueni", "Mandera",
  "Marsabit", "Meru", "Migori", "Mombasa", "Murang’a", "Nairobi", "Nakuru", "Nandi",
  "Narok", "Nyamira", "Nyandarua", "Nyeri", "Samburu", "Siaya", "Taita-Taveta",
  "Tana River", "Tharaka-Nithi", "Trans Nzoia", "Turkana", "Uasin Gishu", "Vihiga",
  "Wajir", "West Pokot",
];

export const GIFT_MIN = 10;
export const GIFT_MAX = 500_000;
export const MAX_QUANTITY = 20;

export type Errors = Record<string, string>;
type Input = Record<string, unknown>;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function text(input: Input, errors: Errors, name: string, max: number, optional = false): string | null {
  const raw = input[name];
  const value = typeof raw === "string" ? raw.replace(/\p{Cc}/gu, " ").trim() : "";
  if (!value && !optional) errors[name] = "Please fill this in.";
  else if (value.length > max) errors[name] = `Please keep this under ${max} characters.`;
  return value || null;
}

function email(input: Input, errors: Errors): string {
  const value = text(input, errors, "email", 254) ?? "";
  if (value && !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>".]{2,}$/.test(value)) {
    errors.email = "Enter a valid email address.";
  }
  return value;
}

export interface CartLine {
  variant_id: string;
  quantity: number;
}

export function validateOrder(input: Input) {
  const errors: Errors = {};
  const details = {
    name: text(input, errors, "name", 120),
    email: email(input, errors),
    phone: text(input, errors, "phone", 32),
    address: text(input, errors, "address", 300),
    city: text(input, errors, "city", 80),
    county: text(input, errors, "county", 60),
    notes: text(input, errors, "notes", 500, true),
  };
  if (details.phone && !/^\+?[\d\s()-]{7,32}$/.test(details.phone)) {
    errors.phone = "Enter a valid phone number.";
  }
  if (details.county && !COUNTIES.includes(details.county)) errors.county = "Please choose a county.";
  const method = input.method;
  if (method !== "standard" && method !== "express") errors.method = "Please choose a delivery method.";

  const lines = Array.isArray(input.items) ? input.items : [];
  const items: CartLine[] = [];
  for (const line of lines as Input[]) {
    const quantity = Number(line?.quantity);
    if (
      typeof line?.variant_id !== "string" || !UUID.test(line.variant_id) ||
      !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY
    ) {
      errors.items = "Something in your cart is not right. Please review it.";
      continue;
    }
    // Only the item and quantity are kept. Prices come from the catalogue.
    items.push({ variant_id: line.variant_id, quantity });
  }
  if (lines.length === 0 || lines.length > 30) errors.items = "Your cart is empty.";
  return { errors, details, items, method: method as "standard" | "express" };
}

export function validateGift(input: Input) {
  const errors: Errors = {};
  const amount = Number(input.amount);
  if (!Number.isInteger(amount) || amount < GIFT_MIN || amount > GIFT_MAX) {
    errors.amount = `Enter a whole amount from KES ${GIFT_MIN} to KES ${GIFT_MAX.toLocaleString("en-KE")}.`;
  }
  const fund = input.fund;
  if (typeof fund !== "string" || !Object.hasOwn(FUNDS, fund)) errors.fund = "Please choose an option.";
  return {
    errors,
    gift: {
      fund: fund as keyof typeof FUNDS,
      amount,
      name: text(input, errors, "name", 120),
      email: email(input, errors),
      anonymous: input.anonymous === true,
    },
  };
}
