import { sendNotification } from "web-push";
import { z } from "zod";
import { dueDate } from "../lib/reminders";
import { db } from "./db";
import type { Reminder } from "../generated/prisma/client";

// Subscriptions are user input. Only send to HTTPS Web Push service hosts.
export const endpoint = z
  .string()
  .max(2048)
  .url()
  .refine((raw) => {
    try {
      const url = new URL(raw);
      return (
        url.protocol === "https:" &&
        !url.port &&
        !url.username &&
        !url.password &&
        !url.hash &&
        url.pathname.length > 1 &&
        ([
          "fcm.googleapis.com",
          "updates.push.services.mozilla.com",
          "web.push.apple.com",
          "push.services.mozilla.com",
        ].includes(url.hostname) ||
          /^[a-z0-9-]+\.notify\.windows\.com$/.test(url.hostname))
      );
    } catch {
      return false;
    }
  });
export function pushConfig() {
  const {
    VAPID_PUBLIC_KEY: publicKey,
    VAPID_PRIVATE_KEY: privateKey,
    VAPID_SUBJECT: subject,
    CRON_SECRET,
  } = process.env;
  return publicKey && privateKey && subject && CRON_SECRET
    ? { publicKey, privateKey, subject }
    : null;
}

export async function notify(device: Reminder, date: string) {
  const vapidDetails = pushConfig();
  if (!vapidDetails) throw new Error("Push configuration missing");
  await sendNotification(
    {
      endpoint: endpoint.parse(device.endpoint),
      keys: { p256dh: device.p256dh, auth: device.auth },
    },
    JSON.stringify({ date }),
    { vapidDetails, TTL: 21600, timeout: 6500, urgency: "normal" },
  );
}

// Claim a date atomically so concurrent invocations cannot both send it.
export async function dispatch(device: Reminder, now: Date, send = notify) {
  const date = dueDate(device, now);
  if (!date) return "skipped";
  const key = { id: device.id, owner: device.owner };
  const logged = await db.day.findUnique({
    where: { owner_date: { owner: device.owner, date } },
    select: { date: true },
  });
  if (logged) return "skipped";
  const claimed = await db.reminder.updateMany({
    where: { ...key, lastDate: device.lastDate },
    data: { lastDate: date },
  });
  if (!claimed.count) return "skipped";
  try {
    await send(device, date);
    return "sent";
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) {
      await db.reminder.deleteMany({ where: key });
      return "expired";
    }
    await db.reminder.updateMany({
      where: { ...key, lastDate: date },
      data: { lastDate: device.lastDate },
    });
    return "failed";
  }
}
export async function deliverReminders(now: Date) {
  const results = { sent: 0, skipped: 0, expired: 0, failed: 0 };
  let cursor = "";
  for (;;) {
    const batch = await db.reminder.findMany({
      where: { id: { gt: cursor } },
      orderBy: { id: "asc" },
      take: 100,
    });
    if (!batch.length) break;
    for (let i = 0; i < batch.length; i += 8) {
      const states = await Promise.all(
        batch.slice(i, i + 8).map((device) => dispatch(device, now)),
      );
      for (const state of states) results[state]++;
    }
    cursor = batch.at(-1)!.id;
  }
  return results;
}
