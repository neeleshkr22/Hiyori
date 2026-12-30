export type Entry = {
  date: string;
  score: number;
  autoRated: boolean;
  notes: string;
  sleep: number | null;
  focus: number | null;
  movement: number | null;
};
export type Habit = { id: string; name: string; checks: string[] };
export type Life = { days: Entry[]; habits: Habit[]; token: string | null };
export const empty: Life = { days: [], habits: [], token: null };
export function localDate(now = new Date()) {
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
export function shift(date: string, n: number) {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function display(
  date: string,
  opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" },
) {
  return new Date(date + "T12:00:00").toLocaleDateString("en-US", opts);
}
export function streaks(dates: string[], today: string) {
  const sorted = [...new Set(dates)].sort();
  let best = 0,
    current = 0,
    previous = "";
  for (const date of sorted) {
    current = previous && shift(previous, 1) === date ? current + 1 : 1;
    best = Math.max(best, current);
    previous = date;
  }
  return {
    best,
    current: previous === today || previous === shift(today, -1) ? current : 0,
  };
}
export function mean(ns: number[]) {
  return ns.length ? ns.reduce((sum, n) => sum + n, 0) / ns.length : null;
}
export function sample(today: string): Life {
  const days: Entry[] = [];
  let seed = 375;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const notes = [
    "Caught the last light by the sea. I took the long way home and finally called my sister.",
    "A slow morning, a good book, and tea on the balcony. Finished the sketch I started last week.",
    "Got stuck on a project for hours. Tomorrow I’ll ask for help a little earlier.",
    "Tried the little ramen shop near the station with friends. We stayed until closing.",
    "Rain on the windows all afternoon. Cleared my desk and made a plan for the week.",
    "Up early for a run along the river. The cherry trees are starting to bloom.",
    "Took a break from my phone and cooked dinner from scratch.",
    "A tough day at work. A short walk after dinner helped clear my head.",
    "Finished a whole chapter and went swimming. Feeling proud of the small steps.",
  ];
  const habits: Habit[] = [
    "Morning walk",
    "Read 20 pages",
    "Meditate",
    "Drink 2L of water",
  ].map((name, i) => ({ id: String(i), name, checks: [] }));
  for (let n = 0; n < 410; n++) {
    const date = shift(today, -n);
    for (const habit of habits)
      if (n === 0 ? Number(habit.id) % 2 === 0 : random() > 0.27)
        habit.checks.push(date);
    if (!n || n === 15 || (n > 15 && random() < 0.2)) continue;
    const score = n === 1 ? 8 : n === 2 ? 6 : Math.ceil(1 + random() * 9);
    days.push({
      date,
      score,
      autoRated: false,
      notes:
        notes[
          n < 3
            ? n - 1
            : score <= 3
              ? random() > 0.5
                ? 2
                : 7
              : Math.floor(random() * notes.length)
        ],
      sleep: Math.round(10 + random() * 8) / 2,
      focus: Math.round(random() * 20) * 10,
      movement: Math.round(random() * 16) * 5,
    });
  }
  return { days, habits, token: null };
}
