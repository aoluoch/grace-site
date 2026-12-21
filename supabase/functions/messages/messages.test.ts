import { describe, expect, it } from "vitest";
import { emailHtml, emailText, formattedHtml, formattedText, isFormatted } from "./compose.ts";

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

describe("formatted messages", () => {
  const body =
    '<h3>Christmas &amp; New Year</h3><p>Join us for <strong>carols</strong> and <em>prayer</em>.</p>' +
    '<ul><li><p>24 December</p></li><li><p>31 December</p></li></ul>' +
    '<blockquote><p>Glory to God</p></blockquote><p><a href="https://gracearenakenya.org/events">See events</a></p>';
  const html = emailHtml("Season", body, "https://x.test/u/t");

  it("keeps the editor's formatting, styled for email apps", () => {
    expect(html).toContain('<h3 style="');
    expect(html).toContain("Christmas &#38; New Year</h3>");
    expect(html).toContain("<strong>carols</strong>");
    expect(html).toContain('<a href="https://gracearenakenya.org/events" style="color:#14243C;text-decoration:underline">See events</a>');
    expect(html).toContain("border-left:4px solid #C5A059");
  });

  it("drops scripts, attributes, pictures and unsafe links", () => {
    const bad = formattedHtml(
      '<p onclick="x()" style="color:red">Hi<script>alert(1)</script><img src=x onerror=alert(1)></p>' +
      '<a href="javascript:alert(1)">click</a><style>p{}</style><iframe src="https://e.test"></iframe><p>&lt;b&gt;</p>',
    );
    expect(bad).toBe('<p style="margin:0 0 16px">Hi</p>click<p style="margin:0 0 16px">&#60;b&#62;</p>');
  });

  it("closes tags left open and ignores stray closing tags", () => {
    expect(formattedHtml("<blockquote><p>Open</li>")).toBe(
      '<blockquote style="margin:0 0 16px;padding:4px 0 4px 16px;border-left:4px solid #C5A059;font-style:italic"><p style="margin:0 0 16px">Open</p></blockquote>',
    );
  });

  it("cannot be tricked by a quote in a link address", () => {
    expect(formattedHtml('<a href="https://a.test/&quot;onmouseover=&quot;x">a</a>')).not.toContain('"onmouseover');
  });

  it("writes a readable plain-text copy", () => {
    expect(formattedText(body)).toBe(
      "Christmas & New Year\n\nJoin us for carols and prayer.\n\n- 24 December\n\n- 31 December\n\nGlory to God\n\nSee events (https://gracearenakenya.org/events)",
    );
    expect(emailText(body, "https://x.test/u/t")).toContain("Unsubscribe: https://x.test/u/t");
  });

  it("still treats older plain-text messages as plain text", () => {
    expect(isFormatted("Hello\n\nSee https://a.test")).toBe(false);
    expect(isFormatted(body)).toBe(true);
  });
});
