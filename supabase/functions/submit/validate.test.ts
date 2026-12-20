import { describe, expect, it } from "vitest";
import { isForm, validate } from "./validate";

const prayer = {
  name: "Jane",
  category: "Healing",
  title: "For my mother",
  message: "Please pray.",
  follow_up: "none",
  consent: true,
};

describe("form validation", () => {
  it("accepts a complete request and drops unknown fields", () => {
    const { errors, clean } = validate("prayer", { ...prayer, status: "completed", user_id: "x" });
    expect(errors).toEqual({});
    expect(clean).not.toHaveProperty("status");
    expect(clean).not.toHaveProperty("user_id");
  });

  it("asks only for the contact detail the person chose", () => {
    expect(validate("prayer", { ...prayer, follow_up: "phone" }).errors).toHaveProperty("phone");
    expect(validate("prayer", { ...prayer, follow_up: "email" }).errors).toHaveProperty("email");
    expect(validate("prayer", prayer).errors).toEqual({});
  });

  it("requires real consent, not a truthy value", () => {
    for (const consent of [undefined, false, "true", 1, "on"]) {
      expect(validate("prayer", { ...prayer, consent }).errors).toHaveProperty("consent");
    }
  });

  it("rejects values outside the lists, wrong types and long text", () => {
    expect(validate("prayer", { ...prayer, category: "Hacking" }).errors).toHaveProperty("category");
    expect(validate("prayer", { ...prayer, name: { $gt: "" } }).errors).toHaveProperty("name");
    expect(validate("prayer", { ...prayer, message: "x".repeat(5001) }).errors).toHaveProperty("message");
  });

  it("checks email and phone formats", () => {
    const visit = { name: "A", category: "Sunday service", consent: true };
    for (const email of ["a@b", "a b@c.com", "a@b.c", "<a@b.com>", "plain"]) {
      expect(validate("visit", { ...visit, email }).errors).toHaveProperty("email");
    }
    expect(validate("visit", { ...visit, email: "jane.doe+gam@example.co.ke" }).errors).toEqual({});
    expect(validate("visit", { ...visit, email: "a@example.com", phone: "call me" }).errors).toHaveProperty("phone");
  });

  it("limits event party size", () => {
    const event = { name: "A", email: "a@example.com", event_id: "abc", consent: true };
    for (const extra_attendees of [-1, 6, 1.5, "lots"]) {
      expect(validate("event", { ...event, extra_attendees }).errors).toHaveProperty("extra_attendees");
    }
    expect(validate("event", { ...event, extra_attendees: 5 }).errors).toEqual({});
    expect(validate("event", { ...event, event_id: "../x" }).errors).toHaveProperty("event_id");
  });

  it("needs clear consent to email, and keeps no phone number", () => {
    const news = { name: "A", email: "a@example.com" };
    expect(validate("newsletter", news).errors).toHaveProperty("email_opt_in");
    expect(validate("newsletter", { ...news, email_opt_in: true }).errors).toEqual({});
    expect(validate("newsletter", { ...news, email_opt_in: true, phone: "0712345678" }).clean).not.toHaveProperty("phone");
  });

  it("knows only its own forms", () => {
    expect(isForm("prayer")).toBe(true);
    for (const form of ["admin", "toString", null, {}]) expect(isForm(form)).toBe(false);
  });
});
