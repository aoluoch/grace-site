/** How campaign messages are put together. Shared with the website's preview. */

export const SITE = "https://gracearenakenya.org";
export const ORGANISATION = "Grace Arena Ministries, Bungoma Road, off Baricho Road, Nairobi, Kenya";

export const unsubscribePage = (token: string) => `${SITE}/u/${token}`;

const escape = (text: string) =>
  text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

/** Escapes the text and turns web addresses into links. Nothing else is allowed. */
function linked(text: string): string {
  return text
    .split(/(https?:\/\/[^\s<>"]+)/g)
    .map((part, index) => {
      if (index % 2 === 0) return escape(part);
      const url = part.replace(/[.,;:!?)\]]+$/, "");
      const rest = part.slice(url.length);
      return `<a href="${escape(url)}" style="color:#14243C">${escape(url)}</a>${escape(rest)}`;
    })
    .join("");
}

const paragraphs = (body: string) =>
  body.trim().replace(/\r\n?/g, "\n").split(/\n{2,}/).filter(Boolean);

/**
 * Messages written in the formatting editor are stored as a small set of HTML
 * tags. Only those tags are kept, each with fixed inline styles that email apps
 * understand. Every other tag and every attribute is dropped, and all text is
 * escaped again, so nothing staff paste can add scripts, styles or pictures.
 */
const TAGS: Record<string, string> = {
  p: "margin:0 0 16px",
  h3: "margin:24px 0 12px;font-family:Georgia,'Times New Roman',serif;font-size:22px;line-height:28px;font-weight:normal;color:#14243C",
  h4: "margin:20px 0 8px;font-size:16px;line-height:24px;font-weight:bold;color:#14243C",
  ul: "margin:0 0 16px;padding-left:24px",
  ol: "margin:0 0 16px;padding-left:24px",
  li: "margin:0 0 6px",
  blockquote: "margin:0 0 16px;padding:4px 0 4px 16px;border-left:4px solid #C5A059;font-style:italic",
  strong: "",
  em: "",
  u: "",
  s: "",
  a: "color:#14243C;text-decoration:underline",
};
const DROPPED = /<(script|style|noscript|template|iframe|object|embed|svg|math|head|title|textarea|select)\b[\s\S]*?<\/\1\s*>/gi;
const FORMATTED = /<\/?(p|br|strong|em|u|s|h3|h4|ul|ol|li|blockquote|a)(\s[^>]*)?>/i;
const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };

/** Whether the message came from the formatting editor, rather than plain text. */
export const isFormatted = (body: string) => FORMATTED.test(body);

const decode = (text: string) =>
  text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, name: string) => {
    if (name[0] === "#") {
      const code = name[1].toLowerCase() === "x" ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
    }
    return ENTITIES[name.toLowerCase()] ?? whole;
  });

const safeHref = (href: string) => (/^(https?:\/\/|mailto:|tel:)/i.test(href.trim()) ? href.trim() : null);

function hrefOf(attributes: string): string | null {
  const match = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attributes);
  return match ? safeHref(decode(match[1] ?? match[2] ?? match[3] ?? "")) : null;
}

/** The editor's tags, cleaned and styled for email, with every tag closed. */
export function formattedHtml(body: string): string {
  const open: string[] = [];
  let out = "";
  const parts = body.replace(DROPPED, "").replace(/<!--[\s\S]*?-->/g, "").split(/(<[^>]*>)/);
  for (const part of parts) {
    const tag = /^<(\/?)([a-z0-9]+)([^>]*)>$/i.exec(part);
    if (!tag) {
      // Text, including any stray "<", is always escaped.
      out += escape(decode(part));
      continue;
    }
    const [, closing, rawName, attributes] = tag;
    const name = rawName.toLowerCase();
    if (name === "br") {
      if (!closing) out += "<br>";
      continue;
    }
    if (!(name in TAGS)) continue;
    if (closing) {
      const at = open.lastIndexOf(name);
      if (at === -1) continue;
      while (open.length > at) out += `</${open.pop()}>`;
      continue;
    }
    // The editor wraps each list item in a paragraph, which needs no gap of its own.
    const style = name === "p" && open.includes("li") ? "margin:0" : TAGS[name];
    let attrs = style ? ` style="${style}"` : "";
    if (name === "a") {
      const href = hrefOf(attributes);
      // A link without a safe address keeps its words only.
      if (!href) continue;
      attrs = ` href="${escape(href)}"${attrs}`;
    }
    open.push(name);
    out += `<${name}${attrs}>`;
  }
  while (open.length) out += `</${open.pop()}>`;
  return out;
}

/** The plain-text copy of a formatted message, with lists and links kept readable. */
export function formattedText(body: string): string {
  return decode(
    body
      .replace(DROPPED, "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi, (_, attributes: string, words: string) => {
        const href = hrefOf(attributes);
        const text = words.replace(/<[^>]*>/g, "");
        return href && href.replace(/^(mailto:|tel:)/i, "") !== decode(text).trim() ? `${text} (${href})` : text;
      })
      .replace(/<li\b[^>]*>/gi, "\n- ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|h3|h4|ul|ol|blockquote)\s*>/gi, "\n\n")
      .replace(/<[^>]*>/g, ""),
  )
    .replace(/[ \t\u00a0]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function emailHtml(subject: string, body: string, unsubscribeUrl: string): string {
  const content = isFormatted(body)
    ? formattedHtml(body)
    : paragraphs(body)
      .map((paragraph) => `<p style="margin:0 0 16px">${linked(paragraph).replace(/\n/g, "<br>")}</p>`)
      .join("");
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(subject)}</title></head>
<body style="margin:0;background:#FAF8F3;font-family:Arial,Helvetica,sans-serif;color:#14243C">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#FAF8F3"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border:1px solid #E4DED2;border-radius:8px">
<tr><td style="padding:20px 28px;border-bottom:3px solid #C5A059;font-size:15px;font-weight:bold;letter-spacing:0.5px">GRACE ARENA MINISTRIES</td></tr>
<tr><td style="padding:28px;font-size:16px;line-height:26px">${content}</td></tr>
<tr><td style="padding:20px 28px;border-top:1px solid #E4DED2;font-size:12px;line-height:19px;color:#536174">
You are receiving this because you agreed to hear from Grace Arena Ministries.
<a href="${escape(unsubscribeUrl)}" style="color:#536174">Unsubscribe</a>.<br>${escape(ORGANISATION)}
</td></tr></table></td></tr></table></body></html>`;
}

export function emailText(body: string, unsubscribeUrl: string): string {
  const words = isFormatted(body) ? formattedText(body) : paragraphs(body).join("\n\n");
  return `${words}\n\n--\nYou are receiving this because you agreed to hear from Grace Arena Ministries.\nUnsubscribe: ${unsubscribeUrl}\n${ORGANISATION}\n`;
}
