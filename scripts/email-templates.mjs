#!/usr/bin/env node
/**
 * Builds the Supabase Auth email templates for Grace Arena from one shared
 * layout, and can upload them to the GAM project.
 *
 *   node scripts/email-templates.mjs          writes supabase/templates/*.html
 *   node scripts/email-templates.mjs --push   also uploads subjects and templates
 *
 * Uploading needs a Supabase personal access token in your own terminal:
 *   export SUPABASE_ACCESS_TOKEN=...   (never commit it or put it in a file)
 * Only the email subjects, templates and security-notification switches are
 * changed. No other Auth setting is touched.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PROJECT_REF = "avzelvtxavhuhoudpxjk";
const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "supabase", "templates");

// Brand, from src/index.css and src/lib/siteContent.ts.
const NAVY = "#14243c";
const GOLD = "#c5a059";
const IVORY = "#faf8f3";
const SLATE = "#536174";
const LINE = "#e4e0d6";
const SERIF = "'Playfair Display', Georgia, 'Times New Roman', serif";
const SANS = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
const CONTACT = {
  phone: "0759 212574",
  tel: "+254759212574",
  email: "gracearenakenya@gmail.com",
  address: "Bungoma Road, off Baricho Road, Nairobi, Kenya",
};

// The member's name is not used: anyone can sign up with any name and any
// address, and Supabase inserts values unescaped, so a "name" could carry a
// fake link into a genuine Grace Arena email.
const greeting = "Hello,";

const p = (text) =>
  `<p style="margin:0 0 16px;font-family:${SANS};font-size:15px;line-height:24px;color:${NAVY};">${text}</p>`;
const small = (text) =>
  `<p style="margin:0 0 12px;font-family:${SANS};font-size:13px;line-height:20px;color:${SLATE};">${text}</p>`;

/** A button that works in Outlook as well as in modern mail apps. */
const button = (href, label) => `
<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:8px 0 24px;">
  <tr>
    <td align="center" bgcolor="${NAVY}" style="border-radius:5px;">
      <a href="${href}" target="_blank" style="display:inline-block;padding:14px 28px;font-family:${SANS};font-size:15px;font-weight:700;line-height:20px;color:#ffffff;text-decoration:none;border-radius:5px;">${label}</a>
    </td>
  </tr>
</table>`;

/** The address written out, for mail apps that block buttons. */
const fallback = (href) =>
  small(
    `If the button does not work, copy this address into your browser:<br><a href="${href}" style="color:${NAVY};word-break:break-all;">${href}</a>`,
  );

/** A one-time code, set large and spaced so it is easy to read and type. */
const code = (value) => `
<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:8px 0 24px;">
  <tr>
    <td style="background:${IVORY};border:1px solid ${LINE};border-radius:8px;padding:16px 28px;font-family:'SFMono-Regular',Consolas,'Courier New',monospace;font-size:32px;font-weight:700;letter-spacing:8px;color:${NAVY};">${value}</td>
  </tr>
</table>`;

const notice = (text) => `
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:8px 0 20px;">
  <tr>
    <td style="background:${IVORY};border-left:4px solid ${GOLD};padding:14px 16px;font-family:${SANS};font-size:14px;line-height:22px;color:${NAVY};">${text}</td>
  </tr>
</table>`;

const notMe = (action) =>
  notice(
    `<strong>Didn't ${action}?</strong> Reset your password straight away at <a href="{{ .SiteURL }}/forgot-password" style="color:${NAVY};font-weight:700;">{{ .SiteURL }}/forgot-password</a>, then call us on <a href="tel:${CONTACT.tel}" style="color:${NAVY};font-weight:700;">${CONTACT.phone}</a>.`,
  );

/** The shared frame: header, white card and footer, built with tables for every mail app. */
function layout({ title, preheader, eyebrow, heading, body, reason }) {
  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${title}</title>
<style>
  @media (max-width: 620px) {
    .card { padding: 28px 22px !important; }
    .heading { font-size: 26px !important; line-height: 32px !important; }
  }
  a { color: ${NAVY}; }
</style>
</head>
<body style="margin:0;padding:0;background:${IVORY};">
<!-- Shown in the inbox list next to the subject. -->
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${preheader}&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:${IVORY};">
  <tr>
    <td align="center" style="padding:32px 16px;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;">
        <tr>
          <td style="background:${NAVY};border-radius:10px 10px 0 0;padding:22px 32px;">
            <a href="{{ .SiteURL }}" style="text-decoration:none;">
              <span style="font-family:${SANS};font-size:18px;font-weight:800;letter-spacing:0.5px;color:#ffffff;">GRACE ARENA</span><br>
              <span style="font-family:${SANS};font-size:11px;font-weight:700;letter-spacing:3px;color:${GOLD};">MINISTRIES</span>
            </a>
          </td>
        </tr>
        <tr>
          <td style="height:4px;background:${GOLD};font-size:0;line-height:0;">&nbsp;</td>
        </tr>
        <tr>
          <td class="card" style="background:#ffffff;padding:40px 40px 28px;border:1px solid ${LINE};border-top:0;border-radius:0 0 10px 10px;">
            <p style="margin:0 0 10px;font-family:${SANS};font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:${SLATE};">${eyebrow}</p>
            <h1 class="heading" style="margin:0 0 20px;font-family:${SERIF};font-size:30px;font-weight:400;line-height:36px;color:${NAVY};">${heading}</h1>
            ${body}
            <p style="margin:24px 0 0;font-family:${SANS};font-size:15px;line-height:24px;color:${NAVY};">God bless you,<br><strong>Grace Arena Ministries</strong></p>
          </td>
        </tr>
        <tr>
          <td style="padding:24px 16px 0;text-align:center;">
            <p style="margin:0 0 8px;font-family:${SANS};font-size:12px;line-height:18px;color:${SLATE};">${reason}</p>
            <p style="margin:0 0 8px;font-family:${SANS};font-size:12px;line-height:18px;color:${SLATE};">
              Grace Arena Ministries · ${CONTACT.address}<br>
              <a href="tel:${CONTACT.tel}" style="color:${SLATE};">${CONTACT.phone}</a> ·
              <a href="mailto:${CONTACT.email}" style="color:${SLATE};">${CONTACT.email}</a>
            </p>
            <p style="margin:0;font-family:${SANS};font-size:12px;line-height:18px;color:${SLATE};">
              <a href="{{ .SiteURL }}/contact" style="color:${SLATE};">Contact us</a> ·
              <a href="{{ .SiteURL }}/privacy-policy" style="color:${SLATE};">Privacy policy</a> ·
              <a href="{{ .SiteURL }}/terms" style="color:${SLATE};">Terms</a>
            </p>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>
`;
}

/**
 * The reset link opens the site's own page with the one-time token, rather
 * than Supabase's sign-in link. Nobody is signed in by opening it, and mail
 * scanners that open links cannot use it up. RedirectTo is the page the site
 * asked for (/reset-password), or the Site URL if that address isn't allowed.
 */
const RESET_LINK = "{{ .RedirectTo }}?token_hash={{ .TokenHash }}&amp;type=recovery";

const ACCOUNT = "You received this email because of activity on your Grace Arena account. We never ask for your password by email or phone.";

/**
 * Each template: its Supabase name, file, subject and content.
 * kind "template" is an Auth email; kind "notification" is a security notice
 * Supabase sends after a change, which must also be switched on.
 */
const TEMPLATES = [
  {
    key: "confirmation",
    kind: "template",
    subject: "Confirm your email for Grace Arena",
    title: "Confirm your email",
    preheader: "One click and your Grace Arena account is ready.",
    eyebrow: "Welcome to Grace Arena",
    heading: "Confirm your email address",
    reason: "You received this email because this address was used to create a Grace Arena account.",
    body: [
      p(greeting),
      p("Thank you for creating an account with Grace Arena Ministries. Please confirm this is your email address to finish setting it up."),
      button("{{ .ConfirmationURL }}", "Confirm my email"),
      p("With your account you can follow your prayer requests, book spiritual guidance, register for events, save sermons and shop at the GAM Shop."),
      fallback("{{ .ConfirmationURL }}"),
      small("This link works once and expires in 1 hour. If you didn't create an account, you can ignore this email and nothing will happen."),
    ].join(""),
  },
  {
    key: "invite",
    kind: "template",
    subject: "You're invited to join Grace Arena",
    title: "You're invited",
    preheader: "Accept your invitation to the Grace Arena website.",
    eyebrow: "Invitation",
    heading: "You've been invited to Grace Arena",
    reason: "You received this email because a Grace Arena administrator invited this address.",
    body: [
      p("Hello,"),
      p("You have been invited to create an account on the Grace Arena Ministries website. Accept the invitation to choose your password and sign in."),
      button("{{ .ConfirmationURL }}", "Accept invitation"),
      p("If you were invited to help as staff, a super administrator will give you access once you have signed in. Staff accounts are protected by a code from an authenticator app."),
      fallback("{{ .ConfirmationURL }}"),
      small("This invitation works once and expires in 1 hour. If it has expired, ask the person who invited you to send a new one. If you weren't expecting it, you can ignore this email."),
    ].join(""),
  },
  {
    key: "magic_link",
    kind: "template",
    subject: "Your Grace Arena sign-in link",
    title: "Your sign-in link",
    preheader: "Use this link to sign in to Grace Arena.",
    eyebrow: "Sign in",
    heading: "Sign in to Grace Arena",
    reason: ACCOUNT,
    body: [
      p(greeting),
      p("Use the button below to sign in to your Grace Arena account. You won't need your password."),
      button("{{ .ConfirmationURL }}", "Sign in"),
      fallback("{{ .ConfirmationURL }}"),
      small("This link works once and expires in 1 hour. If you didn't ask to sign in, you can ignore this email. Your account is safe."),
    ].join(""),
  },
  {
    key: "email_change",
    kind: "template",
    subject: "Confirm your new email for Grace Arena",
    title: "Confirm your new email",
    preheader: "Confirm the new email address for your Grace Arena account.",
    eyebrow: "Account",
    heading: "Confirm your new email address",
    reason: "You received this email because someone asked to use this address for a Grace Arena account.",
    body: [
      p(greeting),
      p("We received a request to change the email address on your Grace Arena account from <strong>{{ .Email }}</strong> to <strong>{{ .NewEmail }}</strong>."),
      button("{{ .ConfirmationURL }}", "Confirm new email"),
      p("Until you confirm, you can keep signing in with your current address."),
      fallback("{{ .ConfirmationURL }}"),
      notMe("ask for this change"),
      small("This link works once and expires in 1 hour."),
    ].join(""),
  },
  {
    key: "recovery",
    kind: "template",
    subject: "Reset your Grace Arena password",
    title: "Reset your password",
    preheader: "Choose a new password for your Grace Arena account.",
    eyebrow: "Password reset",
    heading: "Reset your password",
    reason: ACCOUNT,
    body: [
      p(greeting),
      p("We received a request to reset the password for your Grace Arena account. Use the button below to choose a new one."),
      button(RESET_LINK, "Choose a new password"),
      p("Opening the link does not sign you in. You choose your new password on the page it opens, and every device is signed out afterwards."),
      fallback(RESET_LINK),
      small("This link works once and expires in 1 hour. If you didn't ask to reset your password, you can ignore this email. Your password stays the same."),
    ].join(""),
  },
  {
    key: "reauthentication",
    kind: "template",
    subject: "{{ .Token }} is your Grace Arena verification code",
    title: "Your verification code",
    preheader: "Enter this code to confirm it's you.",
    eyebrow: "Security check",
    heading: "Confirm it's you",
    reason: ACCOUNT,
    body: [
      p(greeting),
      p("Enter this code on the Grace Arena website to confirm this sensitive change to your account:"),
      code("{{ .Token }}"),
      small("The code expires in 1 hour. Never share it with anyone, including people who say they are from Grace Arena."),
      notMe("try to change your account"),
    ].join(""),
  },
  {
    key: "password_changed",
    kind: "notification",
    subject: "Your Grace Arena password was changed",
    title: "Password changed",
    preheader: "The password for your Grace Arena account was just changed.",
    eyebrow: "Security notice",
    heading: "Your password was changed",
    reason: ACCOUNT,
    body: [
      p(greeting),
      p("The password for your Grace Arena account (<strong>{{ .Email }}</strong>) was just changed. If this was you, there is nothing more to do."),
      notMe("change your password"),
    ].join(""),
  },
  {
    key: "email_changed",
    kind: "notification",
    subject: "Your Grace Arena email address was changed",
    title: "Email address changed",
    preheader: "The email address on your Grace Arena account was changed.",
    eyebrow: "Security notice",
    heading: "Your email address was changed",
    reason: "You received this email because this address was used for a Grace Arena account.",
    body: [
      p(greeting),
      p("The email address on your Grace Arena account was changed from <strong>{{ .OldEmail }}</strong> to <strong>{{ .Email }}</strong>. You'll now sign in with the new address."),
      notMe("change your email address"),
    ].join(""),
  },
  {
    key: "mfa_factor_enrolled",
    kind: "notification",
    subject: "Two-step sign-in was added to your Grace Arena account",
    title: "Two-step sign-in added",
    preheader: "An authenticator app was added to your Grace Arena account.",
    eyebrow: "Security notice",
    heading: "Two-step sign-in was added",
    reason: ACCOUNT,
    body: [
      p(greeting),
      p("A new verification method (<strong>{{ .FactorType }}</strong>) was added to your Grace Arena account. From now on, signing in to the staff workspace asks for a code from that app."),
      notMe("set up two-step sign-in"),
    ].join(""),
  },
  {
    key: "mfa_factor_unenrolled",
    kind: "notification",
    subject: "Two-step sign-in was removed from your Grace Arena account",
    title: "Two-step sign-in removed",
    preheader: "An authenticator app was removed from your Grace Arena account.",
    eyebrow: "Security notice",
    heading: "Two-step sign-in was removed",
    reason: ACCOUNT,
    body: [
      p(greeting),
      p("A verification method (<strong>{{ .FactorType }}</strong>) was removed from your Grace Arena account. You'll be asked to set up an authenticator app again the next time you open the staff workspace."),
      notMe("remove two-step sign-in"),
    ].join(""),
  },
];

const fileOf = ({ key, kind }) => `${key}${kind === "notification" ? "_notification" : ""}.html`;

mkdirSync(OUT, { recursive: true });
for (const template of TEMPLATES) {
  writeFileSync(join(OUT, fileOf(template)), layout(template));
}

// A page that shows every email side by side, for checking how they look.
writeFileSync(
  join(OUT, "preview.html"),
  `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Grace Arena email templates</title>
<style>body{margin:0;padding:24px;background:#e9e6de;font-family:${SANS};color:${NAVY}}h1{font-family:${SERIF};font-weight:400}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(420px,1fr));gap:24px}figure{margin:0;background:#fff;border-radius:8px;overflow:hidden}
figcaption{padding:12px 16px;font-size:13px;border-bottom:1px solid ${LINE}}iframe{width:100%;height:760px;border:0}</style></head><body>
<h1>Grace Arena email templates</h1><p>Sample values are filled in. Supabase replaces them with real ones.</p><div class="grid">
${TEMPLATES.map((template) => `<figure><figcaption><strong>${template.subject.replace("{{ .Token }}", "123456")}</strong><br>${fileOf(template)}</figcaption><iframe title="${template.title}" srcdoc="${layout(template)
  .replace(/\{\{ \.SiteURL \}\}/g, "https://gracearenakenya.org")
  .replace(/\{\{ \.ConfirmationURL \}\}/g, "https://gracearenakenya.org/account")
  .replace(/\{\{ \.RedirectTo \}\}/g, "https://gracearenakenya.org/reset-password")
  .replace(/\{\{ \.TokenHash \}\}/g, "pkce_0a1b2c3d")
  .replace(/\{\{ \.Token \}\}/g, "123456")
  .replace(/\{\{ \.NewEmail \}\}/g, "mary.new@example.com")
  .replace(/\{\{ \.OldEmail \}\}/g, "mary.old@example.com")
  .replace(/\{\{ \.Email \}\}/g, "mary@example.com")
  .replace(/\{\{ \.FactorType \}\}/g, "Authenticator app")
  .replace(/&/g, "&amp;")
  .replace(/"/g, "&quot;")}"></iframe></figure>`).join("\n")}
</div></body></html>`,
);

console.log(`Wrote ${TEMPLATES.length} templates and preview.html to supabase/templates/`);

if (process.argv.includes("--push")) {
  const token = process.env.SUPABASE_ACCESS_TOKEN;
  if (!token) {
    console.error("Set SUPABASE_ACCESS_TOKEN in this terminal first. Nothing was uploaded.");
    process.exit(1);
  }
  const body = {};
  for (const template of TEMPLATES) {
    const name = template.kind === "notification" ? `${template.key}_notification` : template.key;
    body[`mailer_subjects_${name}`] = template.subject;
    body[`mailer_templates_${name}_content`] = layout(template);
    if (template.kind === "notification") body[`mailer_notifications_${template.key}_enabled`] = true;
  }
  const response = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/config/auth`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    console.error(`Upload failed (${response.status}): ${await response.text()}`);
    process.exit(1);
  }
  console.log(`Uploaded ${TEMPLATES.length} templates to the GAM project. Security notices are switched on.`);
}
