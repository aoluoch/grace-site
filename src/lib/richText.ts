/**
 * Product descriptions are stored as a small, fixed set of HTML tags written by
 * the admin editor. Older descriptions are plain text. These helpers work on
 * both, without a browser, so they can run in tests and on the server.
 */

/** The only tags the editor writes and the shop will show. */
export const FORMAT_TAGS = ["p", "br", "strong", "em", "u", "s", "h3", "h4", "ul", "ol", "li", "blockquote", "a"] as const;

const TAG = new RegExp(`</?(${FORMAT_TAGS.join("|")})(\\s[^>]*)?>`, "i");

/** Whether the text was written in the formatting editor, rather than as plain text. */
export const isFormatted = (text: string | null | undefined) => !!text && TAG.test(text);

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", apos: "'", nbsp: " " };

/** The words alone, for search, page descriptions and previews. */
export function toPlainText(text: string | null | undefined): string {
  if (!text) return "";
  if (!isFormatted(text)) return text.replace(/\s+/g, " ").trim();
  return text
    .replace(/<(script|style|noscript|template|iframe|object|svg|math)\b[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<(br|\/p|\/h[34]|\/li|\/blockquote)\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#39|amp|lt|gt|quot|apos|nbsp);/g, (_, name: string) => ENTITIES[name])
    .replace(/\s+/g, " ")
    .trim();
}

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Turns an older plain-text description into paragraphs the editor can open. */
export function plainToHtml(text: string | null | undefined): string {
  if (!text) return "";
  if (isFormatted(text)) return text;
  return text
    .trim()
    .split(/\n\s*\n/)
    .map((paragraph) => `<p>${escape(paragraph.trim()).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

/** True when the editor holds nothing but empty paragraphs. */
export const isBlank = (html: string) => toPlainText(html) === "";
