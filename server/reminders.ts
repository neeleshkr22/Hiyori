import express from "express";
import { z } from "zod";
import { db } from "./db";
import { endpoint, pushConfig } from "./push";
import { dateInZone } from "../lib/reminders";

const subscription = z.object({
  endpoint,
  keys: z.object({
    p256dh: z.string().regex(/^B[A-Za-z0-9_-]{86}$/),
    auth: z.string().regex(/^[A-Za-z0-9_-]{22}$/),
  }),
  timeZone: z
    .string()
    .max(100)
    .refine((zone) => {
      try {
        dateInZone(new Date(), zone);
        return true;
      } catch {
        return false;
      }
    }),
});
export const reminderRouter = express.Router();
reminderRouter.get("/", async (_req, res) => {
  const devices = await db.reminder.findMany({
    where: { owner: res.locals.owner },
    select: { p256dh: true, timeZone: true },
  });
  res.json({ publicKey: pushConfig()?.publicKey ?? null, devices });
});
reminderRouter.put("/", async (req, res) => {
  if (!pushConfig())
    return res.status(503).json({ error: "Reminders are not configured." });
  const parsed = subscription.safeParse(req.body);
  if (!parsed.success)
    return res
      .status(400)
      .json({ error: "This push subscription or time zone is unsupported." });
  const owner: string = res.locals.owner;
  const { endpoint, keys, timeZone } = parsed.data;
  const existing = await db.reminder.findUnique({ where: { endpoint } });
  if (existing && existing.owner !== owner)
    return res
      .status(409)
      .json({
        error:
          "This browser is registered to another journal. Reset notification permissions and try again.",
      });
  if (!existing && (await db.reminder.count({ where: { owner } })) >= 10)
    return res
      .status(409)
      .json({ error: "Remove your old devices before adding more." });
  await db.reminder.upsert({
    where: { endpoint, owner },
    create: { owner, endpoint, timeZone, ...keys },
    update: { timeZone, ...keys },
  });
  res.sendStatus(204);
});
reminderRouter.delete("/", async (req, res) => {
  const input = z
    .union([z.object({ all: z.literal(true) }), z.object({ endpoint })])
    .safeParse(req.body);
  if (!input.success)
    return res.status(400).json({ error: "Select a device." });
  await db.reminder.deleteMany({
    where: {
      owner: res.locals.owner,
      ...("endpoint" in input.data ? { endpoint: input.data.endpoint } : {}),
    },
  });
  res.sendStatus(204);
});
