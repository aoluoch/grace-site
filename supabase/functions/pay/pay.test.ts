import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { isFromPaystack } from "./paystack";
import { validateGift, validateOrder } from "./validate";

const body = '{"event":"charge.success","data":{"reference":"GAM-1"}}';
const signing = "whsec_example";
const key = "sk_example";
const now = 1_800_000_000;
const sign = (secret: string, text: string) => createHmac("sha512", secret).update(text).digest("hex");
const header = (value: string) => new Headers({ "Paystack-Signature": value });

describe("Paystack signatures", () => {
  it("accepts a genuine, recent event", async () => {
    const value = `t=${now},v1=whk_old:${"0".repeat(128)},v1=whk_1:${sign(signing, `${now}.${body}`)}`;
    expect(await isFromPaystack(body, header(value), { signing, key }, now + 10)).toBe(true);
  });

  it("refuses changed, old, unsigned and wrongly signed events", async () => {
    const good = `t=${now},v1=whk_1:${sign(signing, `${now}.${body}`)}`;
    const check = (text: string, headers: Headers, at = now) =>
      isFromPaystack(text, headers, { signing, key }, at);
    expect(await check(body.replace("GAM-1", "GAM-2"), header(good))).toBe(false);
    expect(await check(body, header(good), now + 301)).toBe(false);
    expect(await check(body, new Headers())).toBe(false);
    expect(await check(body, header(`t=${now},v1=whk_1:${sign("other", `${now}.${body}`)}`))).toBe(false);
    expect(await check(body, header(`t=${now + 1},v1=whk_1:${sign(signing, `${now}.${body}`)}`))).toBe(false);
  });

  it("checks the standard signature when no timed one is sent", async () => {
    const standard = new Headers({ "x-paystack-signature": sign(key, body) });
    expect(await isFromPaystack(body, standard, { signing, key }, now)).toBe(true);
    expect(await isFromPaystack(body, standard, { key }, now)).toBe(true);
    expect(await isFromPaystack(`${body} `, standard, { key }, now)).toBe(false);
    expect(await isFromPaystack(body, new Headers({ "x-paystack-signature": sign("other", body) }), { signing, key }, now)).toBe(false);
  });

  it("does not fall back when a bad timed signature is sent", async () => {
    const both = new Headers({
      "Paystack-Signature": `t=${now},v1=whk_1:${sign("other", `${now}.${body}`)}`,
      "x-paystack-signature": sign(key, body),
    });
    expect(await isFromPaystack(body, both, { signing, key }, now)).toBe(false);
  });
});

const order = {
  name: "Ann", email: "ann@example.com", phone: "0700000000", address: "Street 1",
  city: "Nairobi", county: "Nairobi", method: "standard",
  items: [{ variant_id: "00000000-0000-4000-8000-000000000201", quantity: 2 }],
};

describe("checkout input", () => {
  it("keeps only the item and quantity, never a price", () => {
    const { errors, items } = validateOrder({
      ...order,
      total: 1,
      items: [{ ...order.items[0], price: 1, unit_price: 1 }],
    });
    expect(errors).toEqual({});
    expect(items).toEqual(order.items);
  });

  it("refuses bad carts, counties and delivery methods", () => {
    for (const quantity of [0, -1, 1.5, 21, "x"]) {
      expect(validateOrder({ ...order, items: [{ ...order.items[0], quantity }] }).errors).toHaveProperty("items");
    }
    expect(validateOrder({ ...order, items: [] }).errors).toHaveProperty("items");
    expect(validateOrder({ ...order, items: [{ variant_id: "1; drop table", quantity: 1 }] }).errors).toHaveProperty("items");
    expect(validateOrder({ ...order, county: "Atlantis" }).errors).toHaveProperty("county");
    expect(validateOrder({ ...order, method: "free" }).errors).toHaveProperty("method");
  });
});

describe("gift input", () => {
  const gift = { fund: "tithes_offerings", amount: 500, name: "Ann", email: "ann@example.com" };
  it("accepts whole amounts in range only", () => {
    expect(validateGift(gift).errors).toEqual({});
    for (const amount of [0, 9, -5, 10.5, 500_001, "abc", null]) {
      expect(validateGift({ ...gift, amount }).errors).toHaveProperty("amount");
    }
    expect(validateGift({ ...gift, fund: "constructor" }).errors).toHaveProperty("fund");
  });
});
