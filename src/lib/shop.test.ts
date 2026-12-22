import { describe, expect, it } from "vitest";
import { firstChoice } from "./shop";

const variant = (colour: string | null, size: string | null, stock = 5) => ({ colour, size, stock });

describe("firstChoice", () => {
  it("opens on the smallest size, whatever order the database returns", () => {
    expect(firstChoice([variant("Black", "3XL"), variant("Black", "M"), variant("Black", "S")])?.size).toBe("S");
  });
  it("skips sizes and colours that are sold out", () => {
    const options = [variant("Red", "S", 0), variant("Black", "S", 0), variant("Black", "XL"), variant("Black", "L")];
    expect(firstChoice(options)).toMatchObject({ colour: "Black", size: "L" });
  });
  it("still picks something when everything is sold out", () => {
    expect(firstChoice([variant("Black", "XL", 0), variant("Black", "M", 0)])?.size).toBe("M");
  });
  it("handles products without options", () => {
    expect(firstChoice([variant(null, null)])).toMatchObject({ size: null });
    expect(firstChoice([])).toBeUndefined();
  });
});
