import { describe, expect, it } from "vitest";
import { isBlank, isFormatted, plainToHtml, toPlainText } from "./richText";

describe("product descriptions", () => {
  it("tells formatted text from plain text", () => {
    expect(isFormatted("<p>Hello <strong>there</strong></p>")).toBe(true);
    expect(isFormatted("Size 3 < size 4 and a > b")).toBe(false);
    expect(isFormatted(null)).toBe(false);
  });

  it("reads the words out of formatted text", () => {
    expect(toPlainText("<h3>About</h3><p>Soft &amp; warm.</p><ul><li>Cotton</li><li>Navy</li></ul>")).toBe("About Soft & warm. Cotton Navy");
    expect(toPlainText("Line one\n\nLine two")).toBe("Line one Line two");
    expect(toPlainText("<p>Safe</p><script>alert(1)</script><style>p{}</style>")).toBe("Safe");
  });

  it("opens older plain text as safe paragraphs", () => {
    expect(plainToHtml("First <b>line</b>\nsame paragraph\n\nSecond")).toBe("<p>First &lt;b&gt;line&lt;/b&gt;<br>same paragraph</p><p>Second</p>");
    expect(plainToHtml("<p>Already formatted</p>")).toBe("<p>Already formatted</p>");
  });

  it("treats empty paragraphs as no description", () => {
    expect(isBlank("<p></p>")).toBe(true);
    expect(isBlank("<p> </p><p><br></p>")).toBe(true);
    expect(isBlank("<p>x</p>")).toBe(false);
  });
});
