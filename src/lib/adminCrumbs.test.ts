import { describe, expect, it } from "vitest";
import { crumbsFor } from "./adminCrumbs";

describe("crumbsFor", () => {
  it("names each level of a shop address", () => {
    expect(crumbsFor("/admin/shop/products/new").map(({ label }) => label)).toEqual(["Overview", "GAM Shop", "Products", "Add product"]);
    expect(crumbsFor("/admin/shop/products/3f2a").at(-1)).toEqual({ label: "Edit product", to: "/admin/shop/products/3f2a" });
  });

  it("names records in other sections", () => {
    expect(crumbsFor("/admin/requests/r9").map(({ label }) => label)).toEqual(["Overview", "Requests", "Request"]);
    expect(crumbsFor("/admin/communications/new").at(-1)?.label).toBe("New message");
  });
});
