import { test } from "node:test";
import assert from "node:assert/strict";
import { dateInZone, dueDate, hasGap } from "../lib/reminders";

test("previous calendar day is local, including DST and year boundaries", () => {
  const date = new Date("2027-01-01T03:00:00Z");
  assert.equal(dateInZone(date, "Asia/Kolkata"), "2027-01-01");
  assert.equal(dateInZone(date, "America/Los_Angeles"), "2026-12-31");
  const device = {
    timeZone: "America/Los_Angeles",
    enabledAt: new Date("2026-06-15"),
    lastDate: null,
  };
  assert.equal(dueDate(device, date), "2026-12-30");
  assert.equal(
    dueDate({ ...device, timeZone: "Asia/Kolkata" }, date),
    "2026-12-31",
  );
  assert.equal(dueDate(device, new Date("2027-03-15T07:05:00Z")), "2027-03-14");
});
test("do not notify before enrollment or twice for a date", () => {
  const now = new Date("2026-12-29T03:00Z");
  const device = { enabledAt: now, timeZone: "Asia/Kolkata", lastDate: null };
  assert.equal(dueDate(device, now), null);
  assert.equal(
    dueDate(
      { ...device, enabledAt: new Date("2026-12-01"), lastDate: "2026-12-28" },
      now,
    ),
    null,
  );
});
test("in-app nudge requires earlier history and goes away when yesterday is filled", () => {
  const today = "2026-12-29";
  assert.equal(hasGap([], today), false);
  assert.equal(hasGap([{ date: today }], today), false);
  const old = { date: "2026-12-27" };
  assert.equal(hasGap([old], today), true);
  assert.equal(hasGap([old, { date: "2026-12-28" }], today), false);
});
