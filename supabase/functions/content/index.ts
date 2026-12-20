/**
 * GET /content?type=events
 *
 * The only code that talks to Contentful. The access token stays in Edge
 * Function secrets and never reaches the browser.
 *
 * Secrets: CONTENTFUL_SPACE_ID, CONTENTFUL_CDA_TOKEN
 */
import {
  CONTENT_TYPES,
  type ContentKey,
  isContentKey,
  transform,
} from "./transform.ts";

const FRESH_MS = 5 * 60 * 1000;
const UPSTREAM_TIMEOUT_MS = 8000;

type Items = ReturnType<typeof transform>;
const cache = new Map<ContentKey, { at: number; items: Items }>();
const inFlight = new Map<ContentKey, Promise<Items>>();

const BASE_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "apikey, authorization, content-type, x-client-info",
  "X-Content-Type-Options": "nosniff",
};

const reply = (status: number, body: unknown, cacheControl = "no-store") =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      ...BASE_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": cacheControl,
    },
  });

/** Also accepts the old VITE_ name, until the secrets are renamed in Supabase. */
function secret(name: string): string {
  const value = (Deno.env.get(name) ?? Deno.env.get(`VITE_${name}`))?.trim();
  if (!value) throw new Error(`Missing secret: ${name}`);
  return value;
}

async function fetchItems(key: ContentKey): Promise<Items> {
  const space = secret("CONTENTFUL_SPACE_ID");
  const token = secret("CONTENTFUL_CDA_TOKEN");

  const type: { id: string; order?: string } = CONTENT_TYPES[key];
  const url = new URL(
    `https://cdn.contentful.com/spaces/${encodeURIComponent(space)}/environments/master/entries`,
  );
  url.searchParams.set("content_type", type.id);
  url.searchParams.set("include", "2");
  url.searchParams.set("limit", "200");
  if (type.order) url.searchParams.set("order", type.order);

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Contentful responded ${response.status}`);
  return transform(key, await response.json());
}

/** Shares one upstream request between simultaneous visitors. */
function loadItems(key: ContentKey): Promise<Items> {
  const existing = inFlight.get(key);
  if (existing) return existing;
  const request = fetchItems(key)
    .then((items) => {
      cache.set(key, { at: Date.now(), items });
      return items;
    })
    .finally(() => inFlight.delete(key));
  inFlight.set(key, request);
  return request;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: BASE_HEADERS });
  }
  if (req.method !== "GET") return reply(405, { error: "Method not allowed" });

  const key = new URL(req.url).searchParams.get("type");
  if (!isContentKey(key)) return reply(400, { error: "Unknown content type" });

  const cacheControl = "public, max-age=60, s-maxage=300, stale-while-revalidate=86400";
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < FRESH_MS) {
    return reply(200, { items: cached.items }, cacheControl);
  }

  try {
    return reply(200, { items: await loadItems(key) }, cacheControl);
  } catch (error) {
    console.error(`content:${key}`, error instanceof Error ? error.message : error);
    // An older copy is better than an empty page.
    if (cached) return reply(200, { items: cached.items });
    return reply(502, { error: "Content is temporarily unavailable" });
  }
});
