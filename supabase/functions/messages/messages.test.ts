import { describe, expect, it } from "vitest";
import { emailHtml, emailText } from "./compose.ts";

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
