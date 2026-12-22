import { describe, expect, it } from "vitest";
import { allRows, total } from "./records";
import { listWithStock, type Variant } from "./shop";

const table = Array.from({ length: 1234 }, (_, id) => ({ id }));
const page = (from: number, to: number) => Promise.resolve({ data: table.slice(from, to + 1), error: null });

describe("allRows", () => {
  it("collects every row once, in order, past the 1,000 row limit", async () => {
    expect(await allRows(page)).toEqual(table);
  });
  it("stops when the last part is exactly full", async () => {
    let asked = 0;
    const found = await allRows((from, to) => {
      asked += 1;
      return Promise.resolve({ data: table.slice(0, 500).slice(from, to + 1), error: null });
    });
    expect(found).toHaveLength(500);
    expect(asked).toBe(2);
  });
  it("fails as a whole when one part fails", async () => {
    await expect(
      allRows((from, to) => (from ? Promise.resolve({ data: null, error: { message: "lost" } }) : page(from, to))),
    ).rejects.toThrow("lost");
  });
});

it("total does not turn a refused count into zero", async () => {
  await expect(total(Promise.resolve({ count: null, error: { message: "" } }))).rejects.toThrow();
  expect(await total(Promise.resolve({ count: 0, error: null }))).toBe(0);
});

describe("listWithStock", () => {
  const variant = (id: string, stock: number): Variant => ({ id, sku: id, size: null, colour: null, price_change: 0, stock, low_stock_at: 5, active: true });
  const list = [{ name: "A", variants: [variant("a1", 3)] }, { name: "B", variants: [variant("b1", 9)] }];
  it("changes only the option that was sold", () => {
    const next = listWithStock(list, variant("b1", 8));
    expect(next[1].variants[0].stock).toBe(8);
    expect(next[0]).toBe(list[0]);
  });
  it("keeps the same list for an unknown option, so nothing redraws", () => {
    expect(listWithStock(list, variant("zz", 1))).toBe(list);
  });
});
