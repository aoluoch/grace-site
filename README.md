# Grace Arena Ministries

The Grace Arena Ministries website: React 19, TypeScript, Vite, Tailwind CSS 4
and React Router, hosted on Vercel, with Supabase (project **GAM**) as the
backend. Public content is managed in Contentful.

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

## Configuration and secrets

There is no `.env` file and nothing secret in this repository or the browser.
Secrets are set in Supabase → GAM → Edge Functions → Secrets:

| Secret | Used by |
| --- | --- |
| `CONTENTFUL_SPACE_ID` | `content` |
| `CONTENTFUL_CDA_TOKEN` | `content` |
| `TURNSTILE_SECRET_KEY` | `submit`, `pay` (required before launch) |
| `PAYSTACK_SECRET_KEY` | `pay` (start with a test key) |
| `PAYSTACK_WEBHOOK_SECRET` | `pay`, to check that webhooks come from Paystack |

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
- Prayer, counselling and contact details are stored in the `private` schema,
  which the public API cannot reach. Staff read them through functions that write
  to the audit log.
- Staff sections are at `/admin`. Roles are managed there by a super admin. The
  first super admin is added with SQL after they create an account:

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
- Orders and online giving are closed until a store manager opens them in
  `/admin/shop/settings`. Products can be imported from CSV at `/admin/shop/import`.

## Project structure

- `src/pages` — one file per page; all but the home page load on demand
- `src/pages/account`, `src/pages/admin` — member area and staff workspace
- `src/components/ui` — design system from the Figma file
- `src/components` — layout, navigation, rich text, media embeds
- `src/lib` — content client, dates, text helpers, built-in content
- `supabase/migrations` — every database change
- `supabase/functions` — Edge Functions
- `supabase/tests` — database access tests
- `vercel.json` — routing, caching and security headers

Colours, fonts and spacing are defined once, in `src/index.css`.

## Database access

Row-level security is on for every table. Staff roles live in
`public.staff_roles` and are checked by `private.has_role()`, which also requires
two-step sign-in. The audit log can be added to but never edited.

Private project. All rights reserved by Grace Arena Ministries.
