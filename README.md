# Hiyori · 日和

A private journal for answering a simple question. **What makes a good day for you?**

Rate your day, write down what happened, and track the habits that matter to you. As the days add up, your calendar and charts make it easier to look back.

[Run locally](#run-locally) · [Reminders](#missed-day-reminders)

![Hiyori welcome screen with a desk in a field at sunset](docs/screenshots/home.jpg)

## Your year in pixels

Select a square to revisit a day or fill in a gap. Switch to month view for larger dates. The dashboard counts consecutive entries through today or yesterday and compares adjacent days only when both have a value.

![Dashboard with streaks, color-coded ratings, daily trends and habit check-ins](docs/screenshots/overview.jpg)

| Write a reflection | Check off habits | Explore trends |
| --- | --- | --- |
| ![Journal editor with a rating and a short note](docs/screenshots/journal.jpg) | ![Weekly habit tracker](docs/screenshots/habits.jpg) | ![Dark mode rating chart](docs/screenshots/insights.jpg) |

- **Journal** · Write a note and track sleep, focus and exercise. Search by date, text or rating.
- **Day rating** · New entries start in **Auto**. As you type, your browser estimates a score from 1 to 10 using words, emoji and nearby negations. Pick any number to switch to **Manual**, even without a note. Tap **Auto** to resume suggestions. Each entry remembers your choice. Older ratings stay manual.
- **Habits** · Set your own routines and review check-ins one week at a time.
- **Insights** · Compare 7, 30 or 90 days and revisit your highest and lowest ratings.
- **Privacy** · Entries are private by default. A revocable link under **Insights → Share** exposes dates, scores and streaks across all years. Notes, habits and other metrics remain private.
- **Portability** · Download your journal and habit history as JSON from the account menu.

Scoring runs locally without an external AI service. It works best in English, recognizes some Hinglish, and can miss sarcasm or context. Text without a clear signal starts at 5. Only the score you save counts toward your charts.

All screenshots use the built-in demo. **Try demo** works without an account. Changes in the demo last for the browser tab and stay separate from your private journal.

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

For a fresh checkout, copy `.env.example` to `.env.local` and fill in the database and Neon Auth values. Then run the setup and development commands against the intended database.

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
| `public/` | Scene artwork, icons and static assets |
