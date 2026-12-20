import { describe, expect, it } from "vitest";
import { emailHtml, emailText, smsParts, smsText } from "./compose.ts";

describe("smsParts", () => {
  it("counts a plain message as one SMS up to 160 characters", () => {
    expect(smsParts("a".repeat(160))).toEqual({ characters: 160, parts: 1, unicode: false });
    expect(smsParts("a".repeat(161)).parts).toBe(2);
    expect(smsParts("a".repeat(306)).parts).toBe(2);
    expect(smsParts("a".repeat(307)).parts).toBe(3);
  });
  it("counts the extended characters twice", () => {
    expect(smsParts("€[]").characters).toBe(6);
  });
  it("switches to the smaller Unicode limit for curly quotes and emoji", () => {
    expect(smsParts("God’s grace")).toMatchObject({ unicode: true, characters: 11 });
    expect(smsParts("🙏".repeat(36))).toMatchObject({ unicode: true, characters: 72, parts: 2 });
  });
});

describe("smsText", () => {
  it("always ends with a personal opt-out link", () => {
    expect(smsText(" Service at 6pm. ", "abcDEF1234567x")).toBe(
      "Service at 6pm.\nOpt out: gracearenakenya.org/u/abcDEF1234567x",
    );
  });
});

describe("emailHtml", () => {
  const html = emailHtml("Hi <b>", "Hello <script>alert(1)</script>\n\nSee https://gracearenakenya.org/events.\nThanks", "https://x.test/u/t");
  it("never lets staff text become HTML", () => {
    expect(html).not.toContain("<script>");
    expect(html).toContain("&#60;script&#62;");
    expect(html).toContain("<title>Hi &#60;b&#62;</title>");
  });
  it("makes paragraphs, line breaks and links", () => {
    expect(html).toContain('<a href="https://gracearenakenya.org/events" style="color:#14243C">https://gracearenakenya.org/events</a>.<br>Thanks');
    expect(html.match(/<p /g)).toHaveLength(2);
  });
  it("always includes the unsubscribe link and address", () => {
    expect(html).toContain('href="https://x.test/u/t"');
    expect(emailText("Body", "https://x.test/u/t")).toContain("Unsubscribe: https://x.test/u/t");
  });
  it("cannot be tricked by a quote in a link", () => {
    expect(emailHtml("s", 'https://a.test/"onmouseover="x', "u")).not.toContain('"onmouseover');
  });
});
