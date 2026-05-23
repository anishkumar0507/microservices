# The Doc Mirror — Next.js 14 (Sprint 1, Waitlist Mode)

A real **Next.js 14 App Router** project, deployable on Vercel with the
**Next.js preset** (`next build` / `next start`).

The fully-built frontend (`index.html`, `dashboard.html` — ~2,100 lines, shipped
exactly as authored) is served as static assets from `/public`. `next.config.js`
uses `beforeFiles` rewrites to map `/` → `/index.html` and `/dashboard` →
`/dashboard.html`, so there is **no risky 146 KB HTML→JSX rewrite**. The API is
implemented as native App Router route handlers.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev`   | Local dev server (http://localhost:3000) |
| `npm run build` | Production build (`next build`) |
| `npm run start` | Serve the production build |
| `npm run lint`  | Next.js lint |

## Structure

```
thedocmirror-next/
├── app/
│   ├── layout.tsx                 minimal root layout (API scaffold only)
│   └── api/
│       ├── waitlist/route.ts      POST /api/waitlist
│       ├── email-capture/route.ts POST /api/email-capture
│       └── audit/route.ts         POST /api/audit  (Sprint 1 placeholder)
├── lib/api-helpers.ts             Supabase/Resend helpers, graceful degradation
├── public/
│   ├── index.html                 served at /
│   ├── dashboard.html             served at /dashboard
│   ├── robots.txt  sitemap.xml
├── data/                          specialties.json, cities.json (Sprint 2 SEO)
├── database/schema.sql            run once in Supabase SQL Editor
├── next.config.js                 rewrites + security headers
├── tsconfig.json  next-env.d.ts
├── package.json                   next 14, react 18, supabase, resend
└── .env.example  .gitignore
```

## Local run

```bash
npm install
cp .env.example .env.local   # fill in real values (optional for first run)
npm run dev                  # http://localhost:3000
```

The site renders and the forms succeed even with **no env vars** — Supabase
writes and Resend emails are skipped with a logged warning, so nothing breaks.

## Deploy to Vercel

1. **Supabase** — create project → SQL Editor → run `database/schema.sql`.
   Create a private Storage bucket `reports` (used in Sprint 2).
2. **Push to GitHub**, import the repo in Vercel. Vercel auto-detects
   **Next.js** — no build settings to change.
3. **Env vars** (Vercel dashboard → Settings → Environment Variables), from
   `.env.example`. For fully functional waitlist mode:
   - `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
   - `RESEND_API_KEY`
   - `API_READY=false` (keep false until the real audit pipeline ships)
4. **Deploy.** Verify the homepage loads and the waitlist form returns success.
5. **Domain** — add `thedocmirror.com` in Vercel; GoDaddy DNS:
   `A @ 76.76.21.21`, `CNAME www cname.vercel-dns.com`.
6. **SEO** — submit `https://thedocmirror.com/sitemap.xml` to Google Search
   Console + Bing the same hour you go live.

## What works now

- Full marketing site + interactive UI (static, exactly as built)
- `/dashboard` (demo data until Sprint 3)
- `/api/waitlist`   → Supabase `waitlist` + confirmation email
- `/api/email-capture` → Supabase `email_captures` + fix-guide email
- `/api/audit` safely returns "not ready" (frontend is in waitlist mode)

## Going live with real audits (Sprint 2)

Implement the pipeline in `app/api/audit/route.ts` per `docs/api-spec.ts`
(ENDPOINT 1 + 7-pillar scoring + Claude prompts), then set `API_READY = true`
in `public/index.html`. No frontend rewiring — `doAudit()` already calls
`/api/audit` and `showRes()` renders the response.

## Deferred (Sprint 2–3, intentionally omitted)

`/api/report` (PDF), `/api/checkout`, `/api/stripe/webhook`,
`/api/weekly-check` (cron), `/api/auth/login`, `/api/dashboard`. When the
Sprint 3 cron lands, add a `vercel.json` `crons` entry for `/api/weekly-check`.
```
