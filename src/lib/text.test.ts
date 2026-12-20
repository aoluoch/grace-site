import { describe, expect, it } from "vitest";
import { displayTitle, safeHref } from "./text";

describe("displayTitle", () => {
  it.each([
    ["CROSS OVER NIGHT 2026", "Cross Over Night 2026"],
    ["⏳  PROPHETIC KESHA – 11TH HOUR MIRACLE", "Prophetic Kesha – 11th Hour Miracle"],
    ["🙌 DECEMBER 2026: OUR MONTH OF THANKSGIVING", "December 2026: Our Month of Thanksgiving"],
    ["⚔️ Ascend at Midnight Prayers.", "Ascend at Midnight Prayers."],
    ["GAM KENYA", "GAM Kenya"],
    ["2026 VISION", "2026 Vision"],
  ])("%s", (input, expected) => {
    expect(displayTitle(input)).toBe(expected);
  });

  it("handles a missing title", () => {
    expect(displayTitle(undefined)).toBe("");
  });
});

describe("safeHref", () => {
  it("allows web, email and phone links only", () => {
    expect(safeHref("https://example.org")).toBe("https://example.org");
    expect(safeHref("tel:0759212574")).toBe("tel:0759212574");
    expect(safeHref("javascript:alert(1)")).toBeUndefined();
    expect(safeHref(" javascript:alert(1)")).toBeUndefined();
    expect(safeHref("data:text/html,x")).toBeUndefined();
    expect(safeHref(null)).toBeUndefined();
  });
});
