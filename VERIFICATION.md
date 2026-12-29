# Hiyori verification

The local production build used Node 24, Next.js 16.5.3, Prisma 7.10.1 and the connected Neon Postgres and Auth services. The web deployment and a real phone notification have yet to be verified.

## Database and deployment routes

```text
npm run db:deploy
Applying migration `202612290002_reminders`
All migrations have been successfully applied.

npm run build
Route (app)
┌ ƒ /
├ ○ /_not-found
├ ƒ /api/auth/[...path]
├ ƒ /api/cron/reminders
└ ○ /manifest.webmanifest

Route (pages)
─ ƒ /api/life/[[...path]]

npm start
> next start
✓ Ready in 1025ms
```

Requests without credentials returned 401 from the journal API and cron route. The manifest and service worker returned 200.

## Automated checks

```text
npm test
ℹ tests 6
ℹ pass 6
ℹ fail 0

npx tsx tests/delivery.ts
PASS Neon reminder eligibility, concurrent deduplication, failed send retry, expired device removal (simulated transport)

npm run test:e2e
PASS anonymous GET /api/life -> 401
PASS Neon Auth signup and fresh private journal
PASS Neon Postgres entry, metrics and habit survived reload
PASS service worker registration, provider validation and reminder opt-in/out API (test subscription)
PASS missed-day prompt and backfill
PASS rating update, public scores only, revoked link -> 404
PASS logout, protected GET -> 401
PASS sign-in restores saved journal
PASS deleted test data and signed out
```

The live browser test used a disposable account, which was removed after the run. The service worker was registered in Chrome and a synthetic subscription exercised database storage. The sender was simulated to avoid delivering a real notification. Password recovery and verification emails were not tested.

## Browser coverage

The demo and responsive tests exercised widths from 320 to 1920 pixels, touch input, scene changes, pausing and resuming, reduced motion, calendar navigation, journal edits, search, habit checks and chart controls in Chrome. The mobile layouts were tested with browser emulation. The [README screenshots](docs/screenshots) were captured from the demo.

## After hosting

1. Sign in over HTTPS on the permanent production domain. Confirm the domain is trusted in Neon Auth.
2. In the account menu, enable missed-day reminders on a supported device. Use **Preview notification** to check device permissions and display.
3. Leave a full day unlogged after enrollment. Check the next production cron invocation in Vercel and confirm the notification arrives once and opens the missed date.
4. Fill in the missed entry and verify the dashboard prompt clears. Turn off reminders when finished.
