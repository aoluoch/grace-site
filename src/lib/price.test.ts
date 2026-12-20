import { describe, expect, it } from "vitest";
import { kes, quote } from "./price";

const settings = {
  delivery_standard: 300,
  delivery_express: 500,
  free_delivery_over: 5000,
  vat_rate: 16,
  vat_included: true,
};

describe("quote", () => {
  it("matches the server for an ordinary order", () => {
    // The database test for the same basket expects 3300 with 414 VAT inside.
    expect(quote(3000, "standard", settings)).toEqual({ delivery: 300, vat: 414, total: 3300 });
  });
  it("gives free standard delivery at the threshold, but not express", () => {
    expect(quote(5000, "standard", settings).delivery).toBe(0);
    expect(quote(4999, "standard", settings).delivery).toBe(300);
    expect(quote(5000, "express", settings).delivery).toBe(500);
  });
  it("adds VAT on top when prices exclude it", () => {
    expect(quote(1000, "standard", { ...settings, vat_included: false })).toEqual({
      delivery: 300,
      vat: 160,
      total: 1460,
    });
  });
  it("handles no free delivery", () => {
    expect(quote(99999, "standard", { ...settings, free_delivery_over: null }).delivery).toBe(300);
  });
});

it("formats shillings", () => expect(kes(1234567)).toBe("KES 1,234,567"));
