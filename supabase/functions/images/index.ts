/**
 * POST /images              multipart: file, product_id, alt     store managers
 * POST /images/selftest     { url }   (a Contentful image)       the database only
 *
 * Every product photo comes through here. It is checked, turned the right way
 * up, cleared of camera data, resized and saved as WebP. Staff cannot put
 * original files in the products bucket themselves.
 */
import { createClient } from "npm:@supabase/supabase-js@2.120.1";
import { compress, kindOf, MAX_UPLOAD_BYTES } from "./compress.ts";

const URL_BASE = Deno.env.get("SUPABASE_URL")!;
const secretKey: string =
  JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default ??
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const publicKey: string =
  JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}").default ??
    Deno.env.get("SUPABASE_ANON_KEY")!;
const admin = createClient(URL_BASE, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "apikey, authorization, content-type, x-client-info",
  "Cache-Control": "no-store",
  "Content-Type": "application/json; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
};
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: HEADERS });
const problem = (status: number, message: string) => reply(status, { error: message });

function tryCompress(bytes: Uint8Array) {
  try {
    return compress(bytes);
  } catch (error) {
    const reason = error instanceof Error ? error.message : "";
    return reason === "too_large" ? "too_large" : "unreadable";
  }
}

/** Measures the compression on a sample photo. Saves nothing. */
async function selftest(req: Request): Promise<Response> {
  const { data: allowed } = await admin.rpc("check_cron_secret", { p_secret: req.headers.get("x-cron-secret") ?? "" });
  if (allowed !== true) return problem(401, "Not allowed");
  // Only the ministry's own published images, so this cannot fetch anything else.
  const { url } = await req.json();
  const source = new URL(String(url));
  if (source.origin !== "https://images.ctfassets.net") return problem(400, "Unsupported sample.");
  const response = await fetch(source, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) return problem(502, "Sample not found.");
  const input = new Uint8Array(await response.arrayBuffer());
  const started = performance.now();
  const result = tryCompress(input);
  if (typeof result === "string") return problem(422, result);
  return reply(200, {
    kind: kindOf(input),
    original_bytes: input.length,
    stored_bytes: result.bytes.length,
    width: result.width,
    height: result.height,
    ms: Math.round(performance.now() - started),
  });
}

async function upload(req: Request): Promise<Response> {
  const jwt = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!jwt || jwt.startsWith("sb_")) return problem(401, "Please sign in again.");
  const { data: who } = await admin.auth.getUser(jwt);
  if (!who.user) return problem(401, "Please sign in again.");

  // Acts as the staff member, so the database's own rules decide what they may do.
  const caller = createClient(URL_BASE, publicKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${jwt}` } },
  });
  const { data: manager } = await caller.rpc("has_staff_role", { p_role: "store_manager" });
  if (manager !== true) return problem(403, "Only store managers can add product photos.");

  const { data: within } = await admin.rpc("hit_rate_limit", {
    p_key: `images:${who.user.id}`, p_limit: 120, p_window_seconds: 3600,
  });
  if (within !== true) return problem(429, "That is a lot of photos in one hour. Please wait a while.");

  if (Number(req.headers.get("content-length") ?? 0) > MAX_UPLOAD_BYTES + 64 * 1024) {
    return problem(413, "That photo is too large. Use one under 15 MB.");
  }
  const form = await req.formData();
  const file = form.get("file");
  const product = String(form.get("product_id") ?? "");
  const alt = String(form.get("alt") ?? "").trim().slice(0, 200);
  if (!UUID.test(product)) return problem(400, "Unknown product.");
  if (!alt) return problem(422, "Describe the photo for people who can’t see it.");
  if (!(file instanceof File) || file.size === 0) return problem(422, "Choose a photo.");
  if (file.size > MAX_UPLOAD_BYTES) return problem(413, "That photo is too large. Use one under 15 MB.");

  const input = new Uint8Array(await file.arrayBuffer());
  if (!kindOf(input)) return problem(415, "Use a JPG, PNG or WebP photo.");
  const result = tryCompress(input);
  if (result === "too_large") return problem(413, "That photo has too many pixels. Use a smaller one.");
  if (result === "unreadable") return problem(422, "That photo could not be read. Try saving it again as JPG.");

  const path = `${product}/${crypto.randomUUID()}.webp`;
  const stored = await admin.storage.from("products").upload(path, result.bytes, {
    contentType: "image/webp",
    cacheControl: "31536000",
    upsert: false,
  });
  if (stored.error) throw new Error(`storage: ${stored.error.message}`);

  const { count } = await caller.from("product_images").select("id", { count: "exact", head: true })
    .eq("product_id", product);
  const { data: row, error } = await caller.from("product_images")
    .insert({ product_id: product, path, alt, position: count ?? 0 })
    .select("id, path, alt, position")
    .single();
  if (error) {
    // Keeps storage tidy if the product was deleted meanwhile.
    await admin.storage.from("products").remove([path]);
    return problem(409, "That product no longer exists.");
  }
  return reply(200, {
    image: row,
    width: result.width,
    height: result.height,
    original_bytes: input.length,
    stored_bytes: result.bytes.length,
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: HEADERS });
  if (req.method !== "POST") return problem(405, "Method not allowed");
  try {
    return new URL(req.url).pathname.endsWith("/selftest") ? await selftest(req) : await upload(req);
  } catch (error) {
    console.error("images failed:", error instanceof Error ? error.message : "unknown");
    return problem(500, "The photo could not be saved. Please try again.");
  }
});
