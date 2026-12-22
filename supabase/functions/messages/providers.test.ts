import { afterEach, expect, it, vi } from "vitest";
import { sendEmail } from "./providers.ts";

const send = (status: number, body: unknown) => {
  vi.stubGlobal("fetch", () => Promise.resolve(new Response(JSON.stringify(body), { status })));
  return sendEmail("key", "from", "reply", { to: "a@example.test", subject: "s", html: "h", text: "t" }, "id");
};
afterEach(() => vi.unstubAllGlobals());

it("tells being asked to slow down apart from a bad email", async () => {
  expect(await send(429, { message: "Too many requests" })).toMatchObject({ ok: false, permanent: false, limited: true });
  expect(await send(422, { message: "Invalid to" })).toMatchObject({ ok: false, permanent: true, limited: false });
  expect(await send(200, { id: "abc" })).toMatchObject({ ok: true, provider_id: "abc" });
});
