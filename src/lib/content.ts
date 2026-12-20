import type { Document } from "@contentful/rich-text-types";
import { useEffect, useState } from "react";

/**
 * Website content, managed in Contentful and delivered by the `content` Edge
 * Function. The browser never holds a Contentful token.
 */

export interface ContentImage {
  url: string;
  alt: string;
  contentType: string;
  width?: number;
  height?: number;
}

interface Entry {
  id: string;
}

export interface HeroItem extends Entry {
  titleOne?: string;
  titleTwo?: string;
  description?: Document;
  image?: ContentImage | null;
}

export interface EventItem extends Entry {
  title?: string;
  summary?: string;
  description?: Document;
  image?: ContentImage | null;
  date?: string;
}

export interface AnnouncementItem extends Entry {
  title?: string;
  body?: Document;
  image?: ContentImage | null;
  category?: string;
  date?: string;
}

export interface ArticleItem extends Entry {
  title?: string;
  summary?: string;
  description?: Document;
  image?: ContentImage | null;
}

export interface DeclarationItem extends Entry {
  number?: number;
  description?: Document;
}

interface ContentMap {
  hero: HeroItem;
  events: EventItem;
  announcements: AnnouncementItem;
  visionary: ArticleItem;
  declarations: DeclarationItem;
  care: ArticleItem;
  membership: ArticleItem;
}

export type ContentType = keyof ContentMap;

const requests = new Map<ContentType, Promise<unknown>>();
const loaded = new Map<ContentType, unknown[]>();

/** One request per content type for each visit, shared between components. */
export function loadContent<T extends ContentType>(
  type: T,
): Promise<ContentMap[T][]> {
  const existing = requests.get(type);
  if (existing) return existing as Promise<ContentMap[T][]>;

  const request = fetch(`/api/content?type=${type}`)
    .then(async (response) => {
      if (!response.ok) throw new Error(`Content request failed: ${response.status}`);
      const body = (await response.json()) as { items?: ContentMap[T][] };
      const items = body.items ?? [];
      loaded.set(type, items);
      return items;
    })
    .catch((error: unknown) => {
      // Let the next visit to the page try again.
      requests.delete(type);
      throw error;
    });
  requests.set(type, request);
  return request;
}

export type ContentState<T> =
  | { status: "loading"; items: T[] }
  | { status: "ready"; items: T[] }
  | { status: "error"; items: T[] };

export function useContent<T extends ContentType>(
  type: T,
): ContentState<ContentMap[T]> {
  // Content already fetched on this visit shows at once, with no loading step.
  const [state, setState] = useState<ContentState<ContentMap[T]>>(() => {
    const items = loaded.get(type) as ContentMap[T][] | undefined;
    return items ? { status: "ready", items } : { status: "loading", items: [] };
  });

  useEffect(() => {
    let active = true;
    loadContent(type).then(
      (items) => active && setState({ status: "ready", items }),
      () => active && setState({ status: "error", items: [] }),
    );
    return () => {
      active = false;
    };
  }, [type]);

  return state;
}

/** A resized WebP from Contentful's image service. */
export function imageUrl(image: ContentImage, width: number): string {
  const url = new URL(image.url);
  url.searchParams.set("w", String(width));
  url.searchParams.set("fm", "webp");
  url.searchParams.set("q", "78");
  return url.toString();
}
