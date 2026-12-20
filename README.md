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

## How content reaches the page

Browser → `/api/content?type=events` → Vercel cache → Supabase `content` Edge
Function → Contentful.

- The function accepts only the types listed in
  `supabase/functions/content/transform.ts`, and returns only the listed fields.
- Changes in Contentful appear within about ten minutes.
- Contacts, giving details and class times are in `src/lib/siteContent.ts`.

To use a local copy of the function, run it with Deno on port 8787 and start
Vite with `CONTENT_FUNCTION_ORIGIN=http://127.0.0.1:8787`.

## Project structure

- `src/pages` — one file per page; all but the home page load on demand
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
