import { test } from "node:test";
import assert from "node:assert/strict";
import { streaks, shift, mean, localDate, sample } from "../lib/life";
test("streak spans year, includes yesterday and skips duplicates", () => {
  const dates = ["2026-12-31", "2027-01-01", "2026-12-31", "2026-12-29"];
  assert.deepEqual(streaks(dates, "2027-01-02"), { current: 2, best: 2 });
  assert.equal(streaks(dates, "2027-01-03").current, 0);
  assert.equal(streaks([], "2027-01-03").best, 0);
});
test("local date and leap day", () => {
  assert.equal(localDate(new Date(2024, 1, 29, 0, 15)), "2024-02-29");
  assert.equal(shift("2024-03-01", -1), "2024-02-29");
  assert.equal(shift("2026-02-28", 1), "2026-03-01");
});
test("averages and guest example", () => {
  assert.equal(mean([]), null);
  assert.equal(mean([1, 5, 9]), 5);
  const day = "2026-12-29";
  assert.equal(sample(day).days[0].date, shift(day, -1));
  assert.equal(
    streaks(
      sample(day).days.map((d) => d.date),
      day,
    ).current,
    14,
  );
});
