import express from "express";
import { db } from "./db";
import { reminderRouter } from "./reminders";
import {
  createAuthServer,
  NEON_AUTH_SESSION_COOKIE_NAME,
} from "@neon/auth/server";
import { z } from "zod";

const app = express();
app.disable("x-powered-by");
const api = express.Router();
app.use("/api/life", api);
api.use((_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});
api.get("/shared/:token", async (req, res) => {
  const share = await db.share.findUnique({
    where: { token: req.params.token },
  });
  if (!share)
    return res.status(404).json({ error: "This link is unavailable." });
  const days = await db.day.findMany({
    where: { owner: share.owner },
    select: { date: true, score: true },
    orderBy: { date: "desc" },
  });
  res.json({ days });
});

api.use(async (req, res, next) => {
  if (
    req.method !== "GET" &&
    (req.get("X-Hiyori") !== "1" || req.get("Sec-Fetch-Site") === "cross-site")
  ) {
    return res
      .status(403)
      .json({ error: "Please use the journal to make changes." });
  }
  // Only forward the session token. Recheck it with Neon for every private request.
  const token = req.headers.cookie
    ?.split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith(NEON_AUTH_SESSION_COOKIE_NAME + "="));
  if (!token)
    return res.status(401).json({ error: "Sign in to access your journal." });
  const auth = createAuthServer({
    baseUrl: process.env.NEON_AUTH_BASE_URL!,
    cookieSecret: process.env.NEON_AUTH_COOKIE_SECRET!,
    context: () => ({
      getCookies: () => token,
      getHeader: (name) => req.get(name) ?? null,
      getOrigin: () => req.get("origin") ?? "",
      getFramework: () => "express",
      setCookie: (name, value, opts) => {
        res.cookie(name, value, {
          ...opts,
          encode: String,
          maxAge: opts.maxAge === undefined ? undefined : opts.maxAge * 1000,
        });
      },
    }),
  });
  const { data, error } = await auth.getSession();
  if (error || !data?.user)
    return res.status(401).json({ error: "Session expired. Sign in again." });
  res.locals.owner = data.user.id;
  next();
});
api.use(express.json({ limit: "64kb" }));
api.use("/reminders", reminderRouter);
const date = z.iso
  .date()
  .refine(
    (d) =>
      d >= "1900-01-01" &&
      d <= new Date(Date.now() + 14 * 3600000).toISOString().slice(0, 10),
  );
const entry = z.object({
  date,
  score: z.int().min(1).max(10),
  autoRated: z.boolean().default(false),
  notes: z.string().max(10000),
  sleep: z.number().min(0).max(24).nullable(),
  focus: z.int().min(0).max(1440).nullable(),
  movement: z.int().min(0).max(1440).nullable(),
});
api.get("/", async (_req, res) => {
  const owner: string = res.locals.owner;
  const [days, habits, share] = await Promise.all([
    db.day.findMany({
      where: { owner },
      orderBy: { date: "desc" },
      omit: { owner: true, updatedAt: true },
    }),
    db.habit.findMany({
      where: { owner },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, checks: { select: { date: true } } },
    }),
    db.share.findUnique({ where: { owner } }),
  ]);
  res.json({
    days,
    habits: habits.map((h) => ({ ...h, checks: h.checks.map((c) => c.date) })),
    token: share?.token ?? null,
  });
});
api.put("/day", async (req, res) => {
  const owner: string = res.locals.owner;
  const day = entry.parse(req.body);
  await db.day.upsert({
    where: { owner_date: { owner, date: day.date } },
    create: { owner, ...day },
    update: day,
  });
  res.sendStatus(204);
});
api.delete("/day/:date", async (req, res) => {
  await db.day.deleteMany({
    where: { owner: res.locals.owner, date: date.parse(req.params.date) },
  });
  res.sendStatus(204);
});
api.post("/habits", async (req, res) => {
  const { name } = z
    .object({ name: z.string().trim().min(1).max(60) })
    .parse(req.body);
  const habit = await db.habit.create({
    data: { owner: res.locals.owner, name },
  });
  res.json({ id: habit.id });
});
api.delete("/habits/:id", async (req, res) => {
  await db.habit.deleteMany({
    where: { owner: res.locals.owner, id: req.params.id },
  });
  res.sendStatus(204);
});
api.put("/habits/:id", async (req, res) => {
  const input = z.object({ date, done: z.boolean() }).parse(req.body);
  const habitId = req.params.id;
  const habit = await db.habit.findFirst({
    where: { id: habitId, owner: res.locals.owner },
  });
  if (!habit) return res.status(404).json({ error: "Habit unavailable." });
  const key = { habitId, date: input.date };
  if (input.done)
    await db.checkIn.upsert({
      where: { habitId_date: key },
      create: key,
      update: {},
    });
  else await db.checkIn.deleteMany({ where: key });
  res.sendStatus(204);
});
api.post("/share", async (_req, res) => {
  const owner: string = res.locals.owner;
  const { token } = await db.share.upsert({
    where: { owner },
    create: { owner },
    update: {},
  });
  res.json({ token });
});
api.delete("/share", async (_req, res) => {
  await db.share.deleteMany({ where: { owner: res.locals.owner } });
  res.sendStatus(204);
});
api.use(((err, _req, res, _next) => {
  if (err instanceof z.ZodError || err.status === 400)
    return res
      .status(400)
      .json({ error: "Check your date, rating, and metric limits." });
  if (err.code === "P2002")
    return res.status(409).json({ error: "That habit already exists." });
  console.error("Journal operation failed", err.code || err.name);
  res
    .status(500)
    .json({ error: "Could not reach your journal. Please try again." });
}) satisfies express.ErrorRequestHandler);
app.use((_req, res) =>
  res.status(404).json({ error: "Unknown journal route." }),
);
export default app;
