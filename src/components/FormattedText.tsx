import { type ReactNode, useMemo } from "react";
import { FORMAT_TAGS, isFormatted } from "../lib/richText";
import { safeHref } from "../lib/text";

const ALLOWED = new Set<string>(FORMAT_TAGS);
const DROPPED = new Set(["script", "style", "noscript", "template", "iframe", "object", "embed", "svg", "math", "head", "title"]);

const STYLES: Record<string, string> = {
  h3: "font-serif text-[22px] leading-tight text-navy",
  h4: "text-base font-bold text-navy",
  ul: "list-disc pl-6 flex flex-col gap-1",
  ol: "list-decimal pl-6 flex flex-col gap-1",
  blockquote: "border-l-4 border-gold pl-4 italic",
  a: "font-semibold text-navy underline underline-offset-4",
  strong: "font-bold text-navy",
};

/**
 * Rebuilds the stored description as React elements, keeping only the tags the
 * editor writes. Nothing is inserted as raw HTML, so scripts, styles, images and
 * event handlers can never reach the page, whatever the stored text contains.
 */
function build(node: Node, key: number): ReactNode {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent;
  if (node.nodeType !== Node.ELEMENT_NODE) return null;
  const element = node as Element;
  const tag = element.tagName.toLowerCase();
  const children = [...element.childNodes].map((child, index) => build(child, index));
  // Code and embedded content are dropped entirely, words and all.
  if (DROPPED.has(tag)) return null;
  // Unknown tags keep their words but lose their markup.
  if (!ALLOWED.has(tag)) return <span key={key}>{children}</span>;
  if (tag === "br") return <br key={key} />;
  if (tag === "a") {
    const href = safeHref(element.getAttribute("href"));
    if (!href) return <span key={key}>{children}</span>;
    const outside = /^https?:/i.test(href);
    return (
      <a key={key} href={href} className={STYLES.a} {...(outside ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {})}>
        {children}
        {outside && <span className="sr-only"> (opens in a new tab)</span>}
      </a>
    );
  }
  const Tag = tag as "p";
  return <Tag key={key} className={STYLES[tag]}>{children}</Tag>;
}

/** Shows a product description, formatted or plain. */
export function FormattedText({ text, className = "" }: { text: string; className?: string }) {
  const content = useMemo(() => {
    if (!isFormatted(text)) return <p className="whitespace-pre-line">{text}</p>;
    // A parsed document runs no scripts and loads nothing.
    const body = new DOMParser().parseFromString(text, "text/html").body;
    return [...body.childNodes].map((child, index) => build(child, index));
  }, [text]);
  return <div className={`flex flex-col gap-3 ${className}`}>{content}</div>;
}
