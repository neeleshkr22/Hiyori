import { shift } from "./life";

export function dateInZone(now: Date, timeZone: string) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
export function dueDate(
  device: { timeZone: string; enabledAt: Date; lastDate: string | null },
  now: Date,
) {
  const date = shift(dateInZone(now, device.timeZone), -1);
  if (
    date < dateInZone(device.enabledAt, device.timeZone) ||
    (device.lastDate && device.lastDate >= date)
  )
    return null;
  return date;
}
export function hasGap(days: { date: string }[], today: string) {
  const yesterday = shift(today, -1);
  return (
    days.some((d) => d.date < yesterday) &&
    !days.some((d) => d.date === yesterday)
  );
}
