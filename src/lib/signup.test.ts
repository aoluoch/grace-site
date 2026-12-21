import { describe, expect, it } from "vitest";
import { alreadyRegistered } from "./signup";

describe("alreadyRegistered", () => {
  it("spots the stand-in user Supabase returns for an existing email", () => {
    expect(alreadyRegistered({ identities: [] })).toBe(true);
    expect(alreadyRegistered({ identities: undefined })).toBe(true);
  });
  it("treats a real new sign-up as new", () => {
    expect(alreadyRegistered({ identities: [{ provider: "email" } as never] })).toBe(false);
    expect(alreadyRegistered(null)).toBe(false);
  });
});
