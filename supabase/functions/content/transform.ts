/**
 * Turns a Contentful response into the small, self-contained shape the website
 * uses: linked images are resolved in place and only known fields are returned.
 */

type Json = Record<string, unknown>;

interface Sys {
  id: string;
  type?: string;
  linkType?: string;
}

interface Resource {
  sys: Sys;
  fields?: Json;
}

export interface ContentfulResponse {
  items?: Resource[];
  includes?: { Asset?: Resource[]; Entry?: Resource[] };
}

export interface ContentImage {
  url: string;
  alt: string;
  contentType: string;
  width?: number;
  height?: number;
}

/** Content types the website may read, and the fields it receives. */
export const CONTENT_TYPES = {
  hero: { id: "gamHero", fields: ["titleOne", "titleTwo", "description", "image"] },
  events: {
    id: "gamEvents",
    fields: ["title", "summary", "image", "description", "date"],
    order: "-fields.date",
  },
  announcements: {
    id: "announcement",
    fields: ["title", "body", "image", "category", "date"],
    order: "-fields.date",
  },
  visionary: { id: "visionary", fields: ["title", "description"] },
  leader: { id: "about", fields: ["name", "image", "description"] },
  declarations: {
    id: "declarations",
    fields: ["number", "description"],
    order: "fields.number",
  },
  care: { id: "gaMcare", fields: ["title", "summary", "description", "image"] },
  membership: { id: "membership", fields: ["title", "summary", "description", "image"] },
} as const satisfies Record<
  string,
  { id: string; fields: readonly string[]; order?: string }
>;

export type ContentKey = keyof typeof CONTENT_TYPES;

export const isContentKey = (value: string | null): value is ContentKey =>
  value !== null && Object.hasOwn(CONTENT_TYPES, value);

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function toImage(asset: Resource | undefined): ContentImage | null {
  const file = asset?.fields?.file;
  if (!isObject(file) || typeof file.url !== "string") return null;
  const details = isObject(file.details) ? file.details : {};
  const size = isObject(details.image) ? details.image : {};
  const fields = asset?.fields ?? {};
  return {
    url: file.url.startsWith("//") ? `https:${file.url}` : file.url,
    alt: String(fields.description ?? fields.title ?? ""),
    contentType: String(file.contentType ?? ""),
    width: typeof size.width === "number" ? size.width : undefined,
    height: typeof size.height === "number" ? size.height : undefined,
  };
}

export function transform(key: ContentKey, response: ContentfulResponse) {
  const assets = new Map(
    (response.includes?.Asset ?? []).map((asset) => [asset.sys.id, asset]),
  );

  const resolve = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(resolve);
    if (!isObject(value)) return value;
    const sys = value.sys as Sys | undefined;
    if (sys?.type === "Link") {
      return sys.linkType === "Asset" ? toImage(assets.get(sys.id)) : null;
    }
    return Object.fromEntries(
      Object.entries(value).map(([name, inner]) => [name, resolve(inner)]),
    );
  };

  return (response.items ?? []).map((item) => {
    const fields = item.fields ?? {};
    const output: Json = { id: item.sys.id };
    for (const name of CONTENT_TYPES[key].fields) {
      if (fields[name] !== undefined) output[name] = resolve(fields[name]);
    }
    return output;
  });
}
