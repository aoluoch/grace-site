import { describe, expect, it } from "vitest";
import { render } from "./transactional.ts";

const SITE = "https://gracearenakenya.org";

describe("receipt and confirmation emails", () => {
  it("writes a giving receipt with the amount, fund and reference", () => {
    const email = render("gift_receipt", { amount: 2500, fund: "tithes_offerings", reference: "GFT-AB12", paid_at: "2026-12-21T09:00:00Z", channel: "mobile_money" }, SITE)!;
    expect(email.subject).toBe("Thank you for your gift of KES 2,500");
    expect(email.text).toContain("Given to: Tithes & offerings");
    expect(email.text).toContain("Reference: GFT-AB12");
    expect(email.text).toContain("Paid with: mobile money");
    expect(email.html).toContain(`${SITE}/account/giving`);
  });

  it("reads the same for test and live payments", () => {
    const live = render("gift_receipt", { amount: 100, fund: "tithes_offerings" }, SITE)!;
    const test = render("gift_receipt", { amount: 100, fund: "tithes_offerings", test: true }, SITE)!;
    expect(test).toEqual(live);
    expect(test.subject).toBe("Thank you for your gift of KES 100");
    expect(`${test.subject} ${test.html} ${test.text}`).not.toMatch(/\btest\b/i);
  });

  it("lists order items and totals", () => {
    const email = render("order_confirmed", {
      number: "GAM-1001", subtotal: 3600, delivery: 300, vat: 0, total: 3900, method: "standard",
      customer: { address: "Kenyatta Ave", city: "Nairobi", county: "Nairobi" },
      items: [{ name: "Classic Tee", variant: "Navy / M", quantity: 2, unit_price: 1800 }],
    }, SITE)!;
    expect(email.subject).toBe("Order GAM-1001 confirmed");
    expect(email.text).toContain("- Classic Tee (Navy / M) × 2: KES 3,600");
    expect(email.text).toContain("Total paid: KES 3,900");
    expect(email.text).toContain("Deliver to: Kenyatta Ave, Nairobi, Nairobi");
  });

  it("escapes anything that came from a customer", () => {
    const email = render("order_shipped", { number: "GAM-1", tracking: '<a href="https://evil.example">Click</a>', customer: { address: "<script>x</script>" } }, SITE)!;
    expect(email.html).not.toContain("<script>");
    expect(email.html).not.toContain('<a href="https://evil.example"');
    expect(email.html).toContain("&#60;script&#62;");
  });

  it("never includes the message of a prayer request, only its reference", () => {
    const email = render("request_received", { kind: "prayer", reference: "PRY-XY12", message: "private words" }, SITE)!;
    expect(email.subject).toBe("We received your prayer request");
    expect(email.text).toContain("PRY-XY12");
    expect(email.html + email.text).not.toContain("private words");
  });

  it("confirms an event registration with the event and places", () => {
    const email = render("request_received", { kind: "event", reference: "EVT-1", event_title: "Cross Over Night", event_date: "2026-12-31T18:00:00Z", party_size: 3 }, SITE)!;
    expect(email.subject).toBe("You're registered: Cross Over Night");
    expect(email.text).toContain("Places: 3");
  });

  it("gives the welcome email an unsubscribe link", () => {
    const email = render("newsletter_welcome", {}, SITE, `${SITE}/u/abc`)!;
    expect(email.html).toContain(`${SITE}/u/abc`);
    expect(email.text).toContain(`Unsubscribe: ${SITE}/u/abc`);
  });

  it("says who cancelled an appointment", () => {
    expect(render("appointment_cancelled", { by_ministry: true }, SITE)!.text).toContain("the ministry has had to cancel");
    expect(render("appointment_cancelled", { by_ministry: false }, SITE)!.text).toContain("As you asked");
  });

  it("refuses kinds it doesn't know", () => {
    expect(render("something_else", {}, SITE)).toBeNull();
  });
});
