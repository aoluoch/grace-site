import { describe, expect, it } from "vitest";
import { safeNext } from "./session";

describe("safeNext", () => {
  it("keeps addresses on this site", () => {
    expect(safeNext("/admin/shop/orders?x=1")).toBe("/admin/shop/orders?x=1");
    expect(safeNext(null)).toBe("/account");
  });
  it("refuses anything that could leave the site", () => {
    for (const value of ["https://evil.test", "//evil.test", "/\\evil.test", "/\t/evil.test", "/\n/evil.test", "/a\\b", "javascript:alert(1)", ""]) {
      expect(safeNext(value)).toBe("/account");
    }
  });
});
