import { generateVAPIDKeys } from "web-push";
import { randomBytes } from "node:crypto";
import { appendFileSync } from "node:fs";
import { config } from "dotenv";
config({ path: [".env.local", ".env"], quiet: true });
const additions = [];
const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, CRON_SECRET, VAPID_SUBJECT } =
  process.env;
if (Boolean(VAPID_PUBLIC_KEY) !== Boolean(VAPID_PRIVATE_KEY))
  throw new Error(
    "Restore the missing half of your existing VAPID key pair first.",
  );
if (!VAPID_PUBLIC_KEY) {
  const keys = generateVAPIDKeys();
  additions.push(
    "VAPID_PUBLIC_KEY=" + keys.publicKey,
    "VAPID_PRIVATE_KEY=" + keys.privateKey,
  );
}
if (!VAPID_SUBJECT)
  additions.push("VAPID_SUBJECT=https://github.com/neeleshkr22/Hiyori");
if (!CRON_SECRET)
  additions.push("CRON_SECRET=" + randomBytes(32).toString("base64url"));
if (additions.length)
  appendFileSync(".env.local", "\n" + additions.join("\n") + "\n", {
    mode: 0o600,
  });
console.log(
  "Reminder variables ready. Added " +
    additions.length +
    " local settings. Keep .env.local private.",
);
