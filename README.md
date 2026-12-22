# Grace Arena Ministries

One platform for the ministry website, the GAM Shop, online giving, bookings, a
member area and a staff workspace. It is built with React 19, TypeScript,
Vite, Tailwind CSS 4 and React Router, and hosted on Vercel, with Supabase
(project **GAM**) as the backend. Public content is managed in Contentful.

## Run it

```bash
npm install
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Type-check and build |
| `npm run preview` | Serve the build with the production security headers |
| `npm run lint` | ESLint |
| `npm test` | Unit tests |
| `npm run emails` | Rebuild the sign-in and password emails (see `supabase/templates/README.md`) |

## Configuration and secrets

There is no `.env` file and nothing secret in this repository or the browser.
Secrets are set in Supabase → GAM → Edge Functions → Secrets:

| Secret | Used by |
| --- | --- |
| `CONTENTFUL_SPACE_ID` | `content` |
| `CONTENTFUL_CDA_TOKEN` | `content` |
| `TURNSTILE_SECRET_KEY` | `submit`, `pay`. Without it the bot check is skipped |
| `TURNSTILE_HOSTNAMES` | `submit`, `pay` (optional), comma-separated sites the bot check accepts. Add `localhost` only while testing |
| `PAYSTACK_SECRET_KEY` | `pay`, a test or live key |
| `PAYSTACK_WEBHOOK_SECRET` | `pay`, to check that webhooks come from Paystack |
| `RESEND_API_KEY` | `messages`, for receipts, confirmations and announcements |
| `EMAIL_FROM` | `messages` (optional), e.g. `Grace Arena Ministries <updates@gracearenakenya.org>` |
| `SITE_URL` | `messages` (optional), where links in emails point. Defaults to `https://gracearenakenya.org` |

Values the browser needs, such as the Supabase publishable key and the Turnstile
site key, are in `src/lib/config.ts`. They are public by design.

## How content reaches the page

Browser → `/api/content?type=events` → Vercel cache → Supabase `content` Edge
Function → Contentful.

- The function accepts only the types listed in
  `supabase/functions/content/transform.ts`, and returns only the listed fields.
- Changes in Contentful appear within about ten minutes.
- Contacts, giving details and class times are in `src/lib/siteContent.ts`.

To use a local copy of the function, run it with Deno on port 8787 and start
Vite with `CONTENT_FUNCTION_ORIGIN=http://127.0.0.1:8787`.

## Forms, bookings and staff

- Public forms post to the `submit` Edge Function. Its choices and validation
  (`options.ts`, `validate.ts`) are shared with the website.
- Forms, sign-in, checkout and giving use a Cloudflare Turnstile check. Forms and
  payments are also limited per connection each hour. The limits are generous,
  because people on church Wi-Fi or one phone network can share an address.
- Prayer, counselling and contact details are stored in the `private` schema,
  which the public API cannot reach. Staff read them through functions that write
  to the audit log.
- Staff sections are at `/admin`. Roles are managed there by a super admin. The
  first super admin is added with SQL after they create an account (below).

| Role | Can manage |
| --- | --- |
| Super admin | Everything, including roles and the audit log |
| Prayer team | Prayer, counselling, testimonies and appointments |
| Content manager | Media, events, visits, membership and testimonies |
| Communications | Email announcements, without seeing addresses |
| Store manager | Products, stock, orders, reviews and store settings |
| Finance | Payments, giving and sales exports |

```sql
insert into public.staff_roles (user_id, role)
select id, 'super_admin' from auth.users where email = 'person@example.org';
```

## Shop and giving

- The browser sends only item ids and quantities to the `pay` Edge Function. The
  database works out prices, delivery, VAT and the total.
- Customers pay on Paystack's page. An order or gift becomes paid only after the
  server confirms the amount with Paystack. Nobody, including staff, can mark one
  as paid by hand.
- The Paystack webhook address is
  `https://avzelvtxavhuhoudpxjk.supabase.co/functions/v1/pay/webhook`.
- Stock is held for 30 minutes at checkout. A database job releases it after that.
  Stock counts on shop pages update live.
- A payment that arrives after an order was cancelled leaves stock alone and marks
  the order for a refund. Refunds are made in Paystack, which then updates the
  order or gift here.
- Product photos go through the `images` Edge Function, which resizes them, removes
  camera data and saves them as WebP.
- Orders and online giving are closed until a store manager opens them in
  `/admin/shop/settings`. Products can be imported from CSV at `/admin/shop/import`.

## Receipts and confirmations

- Database triggers queue an email when a gift is paid, an order changes, a form is
  sent, an appointment is booked or cancelled, or someone subscribes.
- The `messages` Edge Function sends them through Resend and retries failures. If
  Resend asks us to slow down, emails wait in the queue without losing a try.
- The wording is in `supabase/functions/messages/transactional.ts`. Prayer and
  counselling messages are never included.
- Queued and sent emails are deleted from the database after 90 days.

## Announcements

- Staff with the communications role write campaigns at `/admin/communications`.
  Scheduling needs the current recipient count, and nothing is sent without a
  confirmation step. Staff see counts, never addresses.
- Recipients are people who opted in to email, as newsletter subscribers
  or in their profile, minus anyone who unsubscribed or bounced.
- A database job calls the `messages` Edge Function each minute while a campaign
  is due. It checks a secret kept in Supabase Vault, so nobody else can start it.
- Without `RESEND_API_KEY`, due campaigns wait, with a note on the campaign.
- Every message ends with a personal unsubscribe link (`/u/<token>`). Emails also
  support one-click unsubscribe in mail apps.
- Addresses are removed from sent campaigns after 180 days. Totals stay.

## Policies

| Page | Where to edit it |
| --- | --- |
| `/privacy-policy` | `src/pages/PrivacyPolicy.tsx` |
| `/terms` | `src/pages/Terms.tsx` |
| `/shop/policies` | `/admin/shop/settings`. If a box is empty, the standard wording in `src/pages/shop/Policies.tsx` is shown |

Update the privacy policy and its effective date whenever the site collects
something new, adds a provider or changes how long something is kept.

## Fast pages and long lists

- `useLoad` shares one request between components that need the same data.
- `usePaged` reads long lists a page at a time from the database. Supabase returns
  at most 1,000 rows per request without warning, so use `usePaged`, or `allRows`
  when every row is needed, for lists that can grow.
- Totals come from database functions such as `finance_summary` and
  `shop_summary`. Access rules decide what each person's totals include.

## Project structure

- `src/pages` — one file per page; all but the home page load on demand
- `src/pages/account`, `src/pages/admin` — member area and staff workspace
- `src/components/ui` — design system from the Figma file
- `src/components` — layout, navigation, rich text, media embeds
- `src/hooks` — data loading, paging, live stock and sign-in forms
- `src/lib` — content client, shop, payments, dates, text helpers, built-in content
- `supabase/migrations` — every database change
- `supabase/functions` — Edge Functions: `content`, `submit`, `pay`, `messages`, `images`
- `supabase/templates` — sign-in and password emails
- `supabase/tests` — database access tests
- `vercel.json` — routing, caching and security headers

Colours, fonts and spacing are defined once, in `src/index.css`.

## Making changes live

- **Website:** Vercel builds it from GitHub with the settings in `vercel.json`.
- **Database:** add a file to `supabase/migrations` for every change, and apply the
  same SQL to GAM. The file name must start with the version recorded there.
- **Edge Functions:** pushing to GitHub does not deploy them. Deploy each changed
  function to GAM with JWT verification off, because every function checks its
  own callers. Apply any migration it depends on first.

## Before launch

- [ ] Live `PAYSTACK_SECRET_KEY`, live webhook secret and the webhook address set in Paystack
- [ ] `localhost` removed from `TURNSTILE_HOSTNAMES`
- [ ] Final address in `SITES` in `supabase/functions/pay/index.ts`
- [ ] Site URL and Redirect URLs set in Supabase → Authentication
- [ ] Leaked-password protection on, and a minimum password length of 8 or more
- [ ] Delivery and returns wording approved, and appointment times added
- [ ] Privacy policy and terms reviewed by someone who knows Kenyan law
- [ ] `robots.txt` and a sitemap added

## Sessions and sign-in

- Everyone signed in is signed out after exactly 30 minutes without activity,
  across all open tabs. A warning appears 2 minutes before. Coming back to a tab
  left open longer also signs the person out (`SessionGuard`).
- Staff are taken to `/admin` after signing in and must enter a code from an
  authenticator app before the workspace opens.
- Password reset links last 1 hour. Set this in Supabase → Authentication →
  Email → "Email OTP expiration" (3600 seconds). The reset form only opens in a
  tab that arrived from the emailed link.

## Database access

Row-level security is on for every table. Staff roles live in
`public.staff_roles` and are checked by `private.has_role()`, which also requires
two-step sign-in. The audit log can be added to but never edited. Each file in
`supabase/tests` runs in one go and rolls itself back, so it leaves no data.

Private project. All rights reserved by Grace Arena Ministries.
