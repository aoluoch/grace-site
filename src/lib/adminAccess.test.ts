import { describe, expect, it } from "vitest";
import { allows, rolesForPath } from "./adminAccess";

const links = [
  { to: "/admin", roles: null },
  { to: "/admin/requests", roles: ["prayer_team" as const, "content_manager" as const] },
  { to: "/admin/shop", roles: ["store_manager" as const], children: [{ to: "/admin/shop/orders" }, { to: "/admin/shop/settings" }] },
  { to: "/admin/finance", roles: ["finance" as const] },
  { to: "/admin/roles", roles: [] },
];

describe("rolesForPath", () => {
  it("follows the menu, including pages inside a section", () => {
    expect(rolesForPath("/admin", links)).toBeNull();
    expect(rolesForPath("/admin/finance", links)).toEqual(["finance"]);
    expect(rolesForPath("/admin/shop/orders/123", links)).toEqual(["store_manager"]);
    expect(rolesForPath("/admin/shop/settings/", links)).toEqual(["store_manager"]);
    expect(rolesForPath("/admin/requests/abc", links)).toEqual(["prayer_team", "content_manager"]);
    expect(rolesForPath("/admin/roles", links)).toEqual([]);
  });

  it("does not treat a longer name as inside another page", () => {
    expect(rolesForPath("/admin/financeX", links)).toBeNull();
  });
});

describe("allows", () => {
  it("lets each role into its own pages only", () => {
    expect(allows(["store_manager"], ["finance"])).toBe(false);
    expect(allows(["store_manager"], ["store_manager"])).toBe(true);
    expect(allows(["finance"], [])).toBe(false);
    expect(allows(["super_admin"], [])).toBe(true);
    expect(allows(["prayer_team"], null)).toBe(true);
  });
});
