# Auth email templates

Branded emails for Supabase Auth on the GAM project. They are built from
`scripts/email-templates.mjs`, so edit that file, not the HTML.

```bash
npm run emails          # rebuild the HTML files and preview.html
npm run emails:push     # rebuild and upload them to GAM (needs a token, see below)
```

Open `preview.html` in a browser to see every email with sample values.

## Which file is which

| File | When Supabase sends it | Dashboard name |
| --- | --- | --- |
| `confirmation.html` | Someone signs up | Confirm signup |
| `invite.html` | An admin invites someone | Invite user |
| `magic_link.html` | Sign-in link by email | Magic link |
| `email_change.html` | Someone changes their email | Change email address |
| `recovery.html` | Forgot password | Reset password |
| `reauthentication.html` | Confirming a sensitive change | Reauthentication |
| `password_changed_notification.html` | After a password change | Security: Password changed |
| `email_changed_notification.html` | After an email change | Security: Email address changed |
| `mfa_factor_enrolled_notification.html` | After two-step sign-in is added | Security: MFA method added |
| `mfa_factor_unenrolled_notification.html` | After two-step sign-in is removed | Security: MFA method removed |

Subjects are in the script, next to each template.

## Uploading

Either:

1. **Script:** create a personal access token at
   supabase.com/dashboard/account/tokens (scoped to the GAM project if you can),
   then in your own terminal run `export SUPABASE_ACCESS_TOKEN=...` followed by
   `npm run emails:push`. It only changes email subjects, templates and the four
   security-notice switches. Never save the token in a file.
2. **Dashboard:** Supabase → GAM → Authentication → Emails. For each template,
   paste the subject and the whole HTML file.

They are deliberately not in `config.toml`: `supabase config push` would send
every Auth setting in that file, not only the emails.

## Settings these emails assume

- **Email OTP expiration: 3600 seconds** (Authentication → Providers → Email).
  The emails say links expire in 1 hour.
- **Site URL** is the live address, for example `https://gracearenakenya.org`.
  Footer links are built from it.
- **Custom SMTP** with Resend, sending from the verified domain, so emails
  arrive reliably and come from Grace Arena rather than Supabase.

## Safety choices

- The reset email links to the site's own `/reset-password` page with a
  one-time token (`{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery`),
  not to Supabase's sign-in link. Opening it signs nobody in, mail scanners
  can't use it up, and the token is only checked when the new password is
  saved. `/reset-password` (for example `http://localhost:5173/**` and the live
  address) must be listed under Authentication → URL Configuration → Redirect URLs.

- No member names: anyone can sign up with any name and any address, and
  Supabase inserts values without escaping them, so a name could carry a fake
  link into a genuine email.
- No images, so nothing is blocked or tracked, and the emails read well with
  images turned off.
- Every security notice tells the person what to do if it wasn't them.
