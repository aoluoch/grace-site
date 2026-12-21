import { describe, expect, it } from "vitest";
import { parseCsv, toCsv } from "./csv";
import { readProducts } from "./import";

describe("parseCsv", () => {
  it("handles quotes, commas, line breaks and Windows endings", () => {
    const text = '\uFEFFName,Description\r\n"Tee, navy","Says ""Grace""\non front"\r\n\r\n';
    expect(parseCsv(text)).toEqual([{ name: "Tee, navy", description: 'Says "Grace"\non front' }]);
  });
});

describe("toCsv", () => {
  it("makes formulas harmless", () => {
    expect(toCsv(["Name", "Amount"], [["=HYPERLINK(1)", -5], ["@x", 1], ['A "B", C', 2]])).toBe(
      'Name,Amount\n\'=HYPERLINK(1),-5\n\'@x,1\n"A ""B"", C",2',
    );
  });
});

describe("readProducts", () => {
  it("groups options of one product and keeps price differences", () => {
    const { products, problems } = readProducts(
      "name,category,price,size,color,stock,sku\nClassic Tee,T-Shirts,1800,M,Navy,3,A\nClassic Tee,T-Shirts,1900,XL,Navy,1,B\nThe Prayer Mantle,Books,\"KES 1,500\",,,18,",
    );
    expect(problems).toEqual([]);
    expect(products).toHaveLength(2);
    expect(products[0].variants.map(({ price_change }) => price_change)).toEqual([0, 100]);
    expect(products[1]).toMatchObject({ category: "books", price: 1500 });
    expect(products[1].variants[0].sku).toBe("THE-PRAYER-MANTLE");
  });

  it("reports bad rows instead of guessing", () => {
    const { products, problems } = readProducts("name,category,price,sku\n,Books,100,A\nX,Books,,B\nY,Food,100,C\nZ,Books,100,D\nW,Books,100,D");
    expect(products.map(({ name }) => name)).toEqual(["Z"]);
    expect(problems).toHaveLength(4);
  });

  it("files caps as accessories and keeps the product type, as in the old shop", () => {
    const { products } = readProducts("name,category,subcategory,price\nGAM Cap,Caps,Caps,800\nGAM Tee,Apparel,T-shirts,1800");
    expect(products[0]).toMatchObject({ category: "accessories", subcategory: "Caps" });
    expect(products[1]).toMatchObject({ category: "apparel", subcategory: "T-shirts" });
  });
});
