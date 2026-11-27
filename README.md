# PayNudge: dashboard and backend

Next.js App Router, Supabase (Auth + Postgres), Claude API, Resend. Deploys on Vercel.

## Setup

1. **Install:** `npm install` (Node 20.9 or newer).
2. **Supabase**
   - Open the SQL Editor and run `schema.sql`.
   - Authentication > URL Configuration: set the Site URL to your app URL and add
     `<app URL>/auth/confirm` to the redirect URLs (local and production).
   - Keep **Confirm email** switched on. It stops anonymous sign-ups from sending email.
   - Before launch, set up custom SMTP for auth emails (Resend works). Supabase's
     built-in mailer is for testing only.
3. **Resend:** verify your sending domain, then create an API key.
4. **Environment:** `cp .env.example .env.local` and fill it in.
5. **Run:** `npm run dev`, then open http://localhost:3000/dashboard.
6. **Check:** `npm run typecheck && npm run build`.

## Adding this to your landing-page project

There is deliberately no `app/page.tsx`, so your landing page stays at `/`
(on its own, this project returns 404 there).

- Copy `app/{api,auth,dashboard,login}`, `components/dashboard`, `components/Logo.tsx`,
  `lib`, `proxy.ts`, `schema.sql`, `vercel.json` and `.env.example`.
- **Merge, don't overwrite:** `app/layout.tsx`, `app/globals.css` (the `btn-*`, `field`
  and `label` classes and the `dialog` styles), `package.json`, `tsconfig.json`
  (the `@/*` path must point at the folder that holds `lib` and `components`),
  `next.config.ts`.
- Styles are written for Tailwind CSS v4. On v3, the `globals.css` setup differs.
- `proxy.ts` is the Next.js 16 name. On Next.js 15 or older, rename the file to
  `middleware.ts` and the function to `middleware`; upgrading to 16 is preferable.

## Deploy to Vercel

Import the repository, add every variable from `.env.example` (set
`NEXT_PUBLIC_APP_URL` to the production URL) and deploy. `vercel.json` runs the cron
daily at 04:30 UTC (10:00 IST). Vercel sends `Authorization: Bearer $CRON_SECRET`.
Hobby allows only daily crons and is meant for non-commercial use, so plan on Pro
for a paid product.

Run the cron by hand (**this sends real email** for eligible invoices):

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://your-app.com/api/cron/process-nudges
# or: -H "x-cron-secret: $CRON_SECRET"
```

## API

| Route | Method | Purpose |
|---|---|---|
| `/api/invoices` | POST | Create an invoice |
| `/api/invoices/[id]` | PATCH `{paid}`, DELETE | Mark paid, reopen, delete |
| `/api/generate-nudge` | POST | `{clientName, amount, currency, daysOverdue, nudgeCount, senderName}` (+ optional `invoiceNumber`, `dueDate`) → `{subject, body}` |
| `/api/send-nudge` | POST | Send the reviewed draft |
| `/api/cron/process-nudges` | GET, POST | Automated run (secret required) |

All routes except the cron require a signed-in session and a same-origin request.

## Reminder rules

- Automated: unpaid, past due, not nudged in the last 3 days (with 2 hours of
  tolerance so a daily cron does not slip to every 4th day), and fewer than
  `MAX_AUTO_NUDGES` (3) sent.
- Manual: any unpaid invoice, at most once per hour. No stage cap.
- Both: at most `NUDGE_DAILY_LIMIT` emails per user per 24 hours.
- Paid invoices are re-checked inside a database lock just before sending. An email
  already being delivered at the moment you mark it paid can still arrive.
- Each send is logged in `nudge_events` first and uses a Resend idempotency key.
  An unconfirmed send is retried with the same key within 23 hours; after that it
  is counted as sent, so a client is not emailed twice.
- One cron run takes up to 200 invoices and stops starting new ones after 3 minutes.
  The rest wait for the next run. At higher volume, run it more often or use a queue.

## Dashboard figures

- **Recovered this month:** invoices paid this month that were late or had been nudged.
- **Active nudges:** overdue, unpaid invoices still within the automated sequence.
- **Average days to pay:** issue date to "Mark as Paid", over 90 days. If no issue date
  is entered, it is the day the invoice was added, or the due date if earlier.
- USD and INR are shown separately and never converted.

## Not included yet

Starter/Pro plan limits and billing, password reset, invoice editing, bounce and
complaint webhooks, and per-user time zones (`APP_TIMEZONE` applies to everyone).
