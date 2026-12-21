import { describe, expect, it } from "vitest";
import { parseCsv, toCsv } from "./csv";
import { photoKey, readProducts } from "./import";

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

describe("readProducts with an old GAM Shop export", () => {
  const header = "id,name,description,price,compare_at_price,category,subcategory,images,thumbnail,stock,sku,featured,author,size,color,is_active,variants";
  const csv = (...rows: string[]) => [header, ...rows].join("\n");
  const shirtVariants = JSON.stringify([
    { size: "S", color: "White", stock: 10, sku_suffix: "S-WHI", price_adjustment: 0, is_active: true },
    { size: "3XL", color: "Black", stock: 4, sku_suffix: "3XL-BLA", price_adjustment: 200, is_active: false },
  ]).replace(/"/g, '""');

  it("reads the variants column, featured and photos", () => {
    const { products, problems, notes } = readProducts(csv(
      `1,"2026 ""Expansion"" Tee",About,1500.00,,apparel,,"[""ewhite.jpg"", ""eblack.jpg""]",ewhite.jpg,420,GAM-AP-001,true,,"S, 3XL","White, Black",true,"${shirtVariants}"`,
      `2,Don't Give Up,About,1000.00,,books,,"[""dont.jpg"", ""db.jpg""]",dont.jpg,100,GAM-BK-001,false,David Kofi Owusu,,,true,`,
    ));
    expect(problems).toEqual([]);
    expect(notes).toEqual([]);
    expect(products[0]).toMatchObject({ name: '2026 "Expansion" Tee', featured: true, photos: ["ewhite.jpg", "eblack.jpg"] });
    expect(products[0].variants).toEqual([
      { sku: "GAM-AP-001-S-WHI", size: "S", colour: "White", stock: 10, price_change: 0, active: true },
      { sku: "GAM-AP-001-3XL-BLA", size: "3XL", colour: "Black", stock: 4, price_change: 200, active: false },
    ]);
    expect(products[1]).toMatchObject({ featured: false, author: "David Kofi Owusu", photos: ["dont.jpg", "db.jpg"] });
    expect(products[1].variants).toEqual([{ sku: "GAM-BK-001", size: null, colour: null, stock: 100, price_change: 0, active: true }]);
  });

  it("turns listed colours into options without guessing their stock", () => {
    const { products, notes } = readProducts(csv(
      `3,Wristband,About,100.00,,accessories,,"[""w.jpg""]",w.jpg,40,GAM-AC-002,false,,,"Red, Yellow",false,`,
    ));
    expect(products[0].variants.map(({ sku, colour, stock }) => [sku, colour, stock])).toEqual([
      ["GAM-AC-002-RED", "Red", 0],
      ["GAM-AC-002-YELLOW", "Yellow", 0],
    ]);
    expect(notes).toHaveLength(2);
  });

  it("reports a broken variants column or a repeated option", () => {
    const { problems } = readProducts(csv(
      `4,Tee,About,1500,,apparel,,,,0,AP-9,false,,,,true,"[not json"`,
      `5,Cap,About,800,,accessories,,,,0,AC-9,false,,"M, M",,true,`,
    ));
    expect(problems).toEqual([
      "Row 2 (Tee): the variants column could not be read.",
      "Row 3 (Cap): M is listed twice.",
    ]);
  });

  it("matches photo names loosely", () => {
    expect(photoKey("don't.jpg")).toBe(photoKey("dont.jpg"));
    expect(photoKey("Photos/EWhite.JPG")).toBe(photoKey("ewhite.jpg"));
  });
});
