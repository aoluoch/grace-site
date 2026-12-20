import type { Block, Document, Inline, Text } from "@contentful/rich-text-types";

const KEEP_UPPER = new Set(["GAM", "DOM", "KICC", "EAT", "UK", "USA"]);
const SMALL_WORDS = new Set(["a", "and", "at", "for", "in", "of", "on", "the", "to", "with"]);

/**
 * Tidies titles typed in the CMS: drops leading emoji, and turns titles typed
 * in capitals into title case. Mixed-case titles keep their own wording.
 */
export function displayTitle(title?: string): string {
  const clean = (title ?? "")
    .replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, "")
    .replace(/\s+/g, " ")
    .trim();
  if (/\p{Ll}/u.test(clean)) return clean;

  return clean
    .split(" ")
    .map((word, index) => {
      const bare = word.replace(/[^\p{L}]/gu, "");
      if (KEEP_UPPER.has(bare)) return word;
      const lower = word.toLowerCase();
      if (index > 0 && SMALL_WORDS.has(lower)) return lower;
      return lower.replace(/^([^\p{L}\p{N}]*)(\p{L})/u, (_, lead: string, letter: string) =>
        lead + letter.toUpperCase(),
      );
    })
    .join(" ");
}

/** Plain text of a rich text document, for search and summaries. */
export function plainText(document?: Document): string {
  const read = (node: Block | Inline | Text): string =>
    "value" in node
      ? node.value
      : node.content.map((child) => read(child as Block | Inline | Text)).join(" ");
  return document
    ? document.content.map(read).join(" ").replace(/\s+/g, " ").trim()
    : "";
}

/** Only ordinary web, email and phone links may come from CMS content. */
export function safeHref(uri: unknown): string | undefined {
  if (typeof uri !== "string") return undefined;
  return /^(https?:\/\/|mailto:|tel:)/i.test(uri.trim()) ? uri.trim() : undefined;
}

/** "Café — Night!" becomes "cafe-night". */
export const slugify = (title: string) =>
  title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 90)
    .replace(/^-+|-+$/g, "") || "item";
