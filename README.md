# Hiyori · 日和

A private journal for answering a simple question. **What makes a good day for you?**

Rate your day, write down what happened, and track the habits that matter to you. As the days add up, your calendar and charts make it easier to look back.

[Deploy on Vercel](#deploy-on-vercel) · [Run locally](#run-locally) · [Reminders](#missed-day-reminders) · [Verification](VERIFICATION.md)

![Hiyori welcome screen with a desk in a field at sunset](docs/screenshots/home.jpg)

## Your year in pixels

Select a square to revisit a day or fill in a gap. Switch to month view for larger dates. The dashboard counts consecutive entries through today or yesterday and compares adjacent days only when both have a value.

![Dashboard with streaks, color-coded ratings, daily trends and habit check-ins](docs/screenshots/overview.jpg)

| Write a reflection | Check off habits | Explore trends |
| --- | --- | --- |
| ![Journal editor with a rating and a short note](docs/screenshots/journal.jpg) | ![Weekly habit tracker](docs/screenshots/habits.jpg) | ![Dark mode rating chart](docs/screenshots/insights.jpg) |

- **Journal** · Rate a day from 1 to 10, add notes and track sleep, focus and exercise. Search by date, text or rating.
- **Habits** · Set your own routines and review check-ins one week at a time.
- **Insights** · Compare 7, 30 or 90 days and revisit your highest and lowest ratings.
- **Privacy** · Entries are private by default. A revocable link under **Insights → Share** exposes dates, scores and streaks across all years. Notes, habits and other metrics remain private.
- **Portability** · Download your journal and habit history as JSON from the account menu.

All screenshots use the built-in demo. **Try demo** works without an account. Changes in the demo last for the browser tab and stay separate from your private journal.

## Deploy on Vercel

1. [Import Hiyori from GitHub](https://vercel.com/new/import?s=https%3A%2F%2Fgithub.com%2Fneeleshkr22%2FHiyori). Select **Next.js** and **Node.js 24.x**. Keep the repository root and the default output directory. The build command is `npm run build`.
2. Add the variables in the table below to Vercel’s **Production** environment. For an existing installation, copy the values from its private `.env.local`. Keep the same signing keys across deployments. For a new database, follow the local setup and apply migrations first.
3. Deploy. Register the exact HTTPS origin of the live site in [Neon Auth trusted domains](https://neon.com/docs/auth/guides/configure-domains). Include the scheme and omit the trailing slash. Review the [Neon Auth production checklist](https://neon.com/docs/auth/production-checklist) before inviting users.
4. Open the live site and register an account. Save an entry and reload. For reminders, enable notifications on that origin and check the scheduled job in Vercel. Changes to environment variables need a new deployment.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Pooled Neon Postgres URL for application queries |
| `DATABASE_URL_UNPOOLED` | Direct Neon URL for Prisma configuration and migrations |
| `NEON_AUTH_BASE_URL` | Managed Auth endpoint for this Neon branch |
| `NEON_AUTH_COOKIE_SECRET` | Stable random signing secret of at least 32 characters |
| `VAPID_PUBLIC_KEY` | Browser subscription key |
| `VAPID_PRIVATE_KEY` | Server-only key for signing Web Push requests |
| `VAPID_SUBJECT` | Public HTTPS contact URL or a `mailto:` contact |
| `CRON_SECRET` | Random secret authenticating the daily Vercel job |

The last four variables enable push. Without them, the in-app reminder still works. Keep `.env.local` out of Git. Use a separate Neon branch and separate keys for previews. The build generates Prisma Client and does not run migrations against your database.

## Missed-day reminders

After your first journal entry, leaving yesterday empty brings up **Log yesterday** on the dashboard. You can dismiss the prompt for the current tab or save an entry to clear it.

To get a notification when Hiyori is closed, sign in and choose **Account → Missed-day reminders → Enable on this device**. Allow notifications in the browser. Use **Preview notification** to check local display. You can turn off one device or all devices from the same menu. Signing out attempts to unsubscribe the current browser.

- The service worker uses [Web Push](https://nextjs.org/docs/app/guides/progressive-web-apps) over HTTPS or localhost. On [iPhone and iPad with iOS or iPadOS 16.4 or newer](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/), add the site to the Home Screen and launch it from there before enabling notifications.
- [Vercel Cron](https://vercel.com/docs/cron-jobs/manage-cron-jobs) calls `/api/cron/reminders` with a bearer secret once daily at **03:00 UTC**. On [Vercel Hobby](https://vercel.com/docs/cron-jobs/usage-and-pricing), execution can occur anywhere within the scheduled hour, roughly 8:30–9:29 AM in India. Other regions receive the same global schedule.
- The job checks the previous calendar day in each device’s saved time zone. It skips completed days and days before enrollment, prevents duplicate sends for a device and date, and removes expired subscriptions. Only the missed date goes into the push payload. Delivery depends on the browser and OS.
- Local development does not schedule the job. The production deployment runs it automatically when configured.

## Run locally

Use Node 24, npm, and a Neon project with Postgres and managed Auth. The [Neon CLI](https://neon.com/docs/reference/cli-install) can link this checkout to a branch. For the existing connected workspace, keep the private environment file.

```sh
npm ci
```

For a fresh checkout, create `.env.local` and fill in the first four variables from the table. A new cookie secret can be generated locally with `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"`. Then run the following commands against the intended database.

```sh
npm run reminders:setup
npm run db:deploy
npm run dev
```

The setup command adds missing Web Push settings and a cron secret to the private file. It preserves existing keys. Visit [localhost:3000](http://localhost:3000).

For the production build, run `npm run build` followed by `npm start`.

## Project structure

| Path | Responsibility |
| --- | --- |
| `app/` | Next.js App Router, React and TypeScript UI, Neon Auth routes and cron handler |
| `pages/api/life/[[...path]].ts` | Node API route mounting Express on Vercel and locally |
| `server/` | Session checks, user-scoped journal API, Prisma with the pg adapter and reminder delivery |
| `prisma/` | PostgreSQL schema and migrations |
| `public/sw.js` | Notification display and click handling |
| `public/` | [Scene artwork and icons](ARTWORK.md) |

## Tests and screenshots

```sh
npm test
node tests/preview.mjs
node tests/responsive.mjs
npm run screenshots
```

The browser checks and screenshots use installed Chrome with Hiyori running at localhost:3000. Screenshots are written to `docs/screenshots/`.

For integration tests use a dedicated Neon branch. `npx tsx tests/delivery.ts` creates temporary rows and exercises the reminder logic with a simulated push transport. `npm run test:e2e` creates a disposable Auth account and requires immediate email/password sessions. It removes the test journal data on success. Use the printed test user ID with `neon neon-auth user delete <id>` to remove the disposable login afterward.
