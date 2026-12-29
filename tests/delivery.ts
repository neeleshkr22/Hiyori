// Integration check with isolated records and a simulated push provider.
// Nothing is sent to the internet by the push transport during this test.
import { config } from "dotenv";
import { strict as assert } from "node:assert";
import { randomUUID } from "node:crypto";
config({ path: [".env.local", ".env"], quiet: true });
const { db } = await import("../server/db");
const { dispatch } = await import("../server/push");
const owner = "test-" + randomUUID();
const now = new Date("2026-12-29T03:00:00Z");
let sent = 0;
async function send() {
  sent++;
}
try {
  const device = await db.reminder.create({
    data: {
      owner,
      endpoint: "https://example.invalid/" + owner,
      p256dh: "fixture",
      auth: "fixture",
      enabledAt: new Date("2026-12-20"),
      timeZone: "Asia/Kolkata",
    },
  });
  const logged = await db.day.create({
    data: { owner, date: "2026-12-28", score: 9, notes: "test" },
  });
  assert.equal(await dispatch(device, now, send), "skipped");
  await db.day.deleteMany({ where: { owner, date: logged.date } });
  const results = await Promise.all([
    dispatch(device, now, send),
    dispatch(device, now, send),
  ]);
  assert.deepEqual(results.sort(), ["sent", "skipped"]);
  assert.equal(sent, 1);
  const next = new Date("2026-12-30T03:00:00Z");
  const latest = await db.reminder.findUniqueOrThrow({
    where: { id: device.id },
  });
  assert.equal(
    await dispatch(latest, next, async () => {
      throw { statusCode: 503 };
    }),
    "failed",
  );
  assert.equal(
    await dispatch(latest, next, async () => {
      throw { statusCode: 410 };
    }),
    "expired",
  );
  assert.equal(await db.reminder.count({ where: { owner } }), 0);
  console.log(
    "PASS Neon reminder eligibility, concurrent deduplication, failed send retry, expired device removal (simulated transport)",
  );
} finally {
  await db.day.deleteMany({ where: { owner } });
  await db.reminder.deleteMany({ where: { owner } });
  await db.$disconnect();
}
