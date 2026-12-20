/** How campaign messages are put together. Shared with the website's preview. */

export const SITE = "https://gracearenakenya.org";
export const SMS_LIMIT = 300;
export const ORGANISATION = "Grace Arena Ministries, Bungoma Road, off Baricho Road, Nairobi, Kenya";

export const unsubscribePage = (token: string) => `${SITE}/u/${token}`;

/** Added to every SMS, so each person can stop them without signing in. */
export const smsOptOut = (token: string) => `Opt out: gracearenakenya.org/u/${token}`;

export const smsText = (body: string, token: string) => `${body.trim()}\n${smsOptOut(token)}`;

// The standard SMS alphabet. Anything outside it makes the whole message Unicode.
const GSM = new Set(
  "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà",
);
const GSM_EXTENDED = new Set("^{}\\[~]|€");

/** Characters and the number of SMS a text will be billed as. */
export function smsParts(text: string): { characters: number; parts: number; unicode: boolean } {
  const chars = [...text];
  const unicode = chars.some((char) => !GSM.has(char) && !GSM_EXTENDED.has(char));
  const characters = unicode
    ? chars.reduce((sum, char) => sum + (char.codePointAt(0)! > 0xffff ? 2 : 1), 0)
    : chars.reduce((sum, char) => sum + (GSM_EXTENDED.has(char) ? 2 : 1), 0);
  const [single, multi] = unicode ? [70, 67] : [160, 153];
  return { characters, parts: characters <= single ? 1 : Math.ceil(characters / multi), unicode };
}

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

export function emailHtml(subject: string, body: string, unsubscribeUrl: string): string {
  const content = paragraphs(body)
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
  return `${paragraphs(body).join("\n\n")}\n\n--\nYou are receiving this because you agreed to hear from Grace Arena Ministries.\nUnsubscribe: ${unsubscribeUrl}\n${ORGANISATION}\n`;
}
