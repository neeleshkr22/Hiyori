import { useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Flame,
  BookOpen,
  Star,
  Trophy,
  ChartNoAxesCombined,
  TrendingUp,
  TrendingDown,
  Grid2x2,
} from "lucide-react";
import { display, shift, streaks, mean, type Entry } from "../lib/life";
type Rating = Pick<Entry, "score" | "date">;
export const palette = [
  "var(--blank)",
  "#ef817c",
  "#ff9d8c",
  "#ffb18a",
  "#ffc687",
  "#f9d57c",
  "#d7dd91",
  "#a9d6a2",
  "#79c49b",
  "#4eae89",
  "#27856e",
];
export function Stats({ days, today }: { days: Rating[]; today: string }) {
  const { current, best } = streaks(
    days.map((d) => d.date),
    today,
  );
  const avg = mean(days.map((d) => d.score));
  return (
    <div className="stats panel">
      {(
        [
          [
            Flame,
            "Current streak",
            current,
            current === 1 ? "day" : "days",
            "orange",
          ],
          [BookOpen, "Days logged", days.length, "", "blue"],
          [Star, "Average rating", avg?.toFixed(1) ?? "–", "/ 10", "gold"],
          [Trophy, "Best streak", best, best === 1 ? "day" : "days", "green"],
        ] as const
      ).map(([Icon, label, value, unit, color]) => (
        <div key={label} className="stat">
          <span className={"statIcon " + color}>
            <Icon />
          </span>
          <div>
            <div className="statLabel">{label}</div>
            <strong>{value}</strong> <span className="unit">{unit}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
export function Heatmap({
  days,
  today,
  edit,
}: {
  days: Rating[];
  today: string;
  edit?: (date: string) => void;
}) {
  const now = +today.slice(0, 4);
  const [year, setYear] = useState(now);
  const [monthly, setMonthly] = useState(false);
  const [month, setMonth] = useState(+today.slice(5, 7));
  const [hover, setHover] = useState("");
  const byDate = new Map(days.map((d) => [d.date, d.score]));
  const start =
    year + "-" + (monthly ? String(month).padStart(2, "0") : "01") + "-01";
  const offset = new Date(start + "T00:00:00Z").getUTCDay();
  const count = monthly
    ? new Date(Date.UTC(year, month, 0)).getUTCDate()
    : shift(year + "-02-28", 1).endsWith("29")
      ? 366
      : 365;
  const dates = Array.from({ length: count }, (_, i) => shift(start, i));
  const columns = Math.ceil((count + offset) / 7);
  const score = byDate.get(hover);
  const logged = dates.filter((d) => byDate.has(d)).length;
  function step(direction: number) {
    setHover("");
    if (!monthly) {
      setYear(year + direction);
      return;
    }
    const next = new Date(Date.UTC(year, month - 1 + direction, 1));
    setYear(next.getUTCFullYear());
    setMonth(next.getUTCMonth() + 1);
  }
  const lastDay = dates.includes(today) ? today : dates.at(-1);
  return (
    <section className={"panel heat" + (monthly ? " monthly" : "")}>
      <div className="row">
        <h2>
          <Grid2x2 />
          {monthly ? "Month in pixels" : "Year in pixels"}
        </h2>
        <div className="year">
          <button
            aria-label={monthly ? "Previous month" : "Previous year"}
            disabled={year <= 1900 && (!monthly || month === 1)}
            onClick={() => step(-1)}
          >
            <ChevronLeft />
          </button>
          {monthly ? display(start, { month: "short", year: "numeric" }) : year}
          <button
            aria-label={monthly ? "Next month" : "Next year"}
            disabled={year >= now && (!monthly || month >= +today.slice(5, 7))}
            onClick={() => step(1)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <div
        className="scrollMap"
        ref={(el) => {
          if (el && !monthly && !el.dataset.positioned) {
            el.scrollLeft =
              year === now
                ? (el.scrollWidth * Number(today.slice(5, 7))) / 12 -
                  el.clientWidth * 0.85
                : 0;
            el.dataset.positioned = "yes";
          }
        }}
        key={start + monthly}
      >
        <div
          className="map"
          style={{
            gridTemplateColumns: monthly
              ? "repeat(7,1fr)"
              : "30px repeat(" + columns + ",1fr)",
          }}
          onMouseLeave={() => setHover("")}
          onBlur={() => setHover("")}
        >
          {monthly
            ? ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <small key={d}>{d}</small>
              ))
            : ["Mon", "Wed", "Fri"].map((d, i) => (
                <small key={d} style={{ gridColumn: 1, gridRow: i * 2 + 3 }}>
                  {d}
                </small>
              ))}
          {dates.map((date, i) => {
            const x = Math.floor((i + offset) / 7) + 2,
              y = ((i + offset) % 7) + 2;
            const value = byDate.get(date);
            const label =
              display(date) +
              " · " +
              (value ? value + "/10" : date > today ? "Upcoming" : "No entry");
            return (
              <div key={date} style={{ display: "contents" }}>
                {!monthly && date.endsWith("-01") && (
                  <small style={{ gridRow: 1, gridColumn: x + " / span 3" }}>
                    {display(date, { month: "short" })}
                  </small>
                )}
                <button
                  aria-label={label}
                  aria-disabled={!edit || date > today}
                  tabIndex={date === lastDay ? 0 : -1}
                  data-date={date}
                  data-logged={value ? "yes" : undefined}
                  data-rating={value}
                  onKeyDown={(e) => {
                    const step: Record<string, number> = monthly
                      ? {
                          ArrowUp: -7,
                          ArrowDown: 7,
                          ArrowLeft: -1,
                          ArrowRight: 1,
                        }
                      : {
                          ArrowUp: -1,
                          ArrowDown: 1,
                          ArrowLeft: -7,
                          ArrowRight: 7,
                        };
                    if (!step[e.key]) return;
                    e.preventDefault();
                    const next = dates[i + step[e.key]];
                    if (next && next <= today)
                      e.currentTarget
                        .closest(".map")
                        ?.querySelector<HTMLButtonElement>(
                          '[data-date="' + next + '"]',
                        )
                        ?.focus();
                  }}
                  className={"pixel " + (date === today ? "today" : "")}
                  style={{
                    gridColumn: monthly ? y - 1 : x,
                    gridRow: monthly ? x : y,
                    background: palette[value ?? 0],
                  }}
                  onMouseEnter={() => setHover(date)}
                  onFocus={() => setHover(date)}
                  onClick={() => {
                    setHover(date);
                    if (date <= today) edit?.(date);
                  }}
                >
                  {monthly ? i + 1 : null}
                </button>
              </div>
            );
          })}
        </div>
      </div>
      <div className="row heatFoot">
        <button
          className="changeView"
          onClick={() => {
            if (!monthly) setMonth(year === now ? +today.slice(5, 7) : month);
            setHover("");
            setMonthly(!monthly);
          }}
        >
          {monthly ? <Grid2x2 /> : <CalendarDays />}
          {monthly ? "Year view" : "Month view"}
        </button>
        <span aria-live="polite">
          {hover
            ? display(hover) +
              " · " +
              (score ? score + "/10" : hover > today ? "Upcoming" : "No entry")
            : logged + " of " + count + " days logged"}
        </span>
        <div className="legend">
          Low{" "}
          {palette.slice(1).map((col) => (
            <i key={col} style={{ background: col }} />
          ))}{" "}
          High
        </div>
      </div>
    </section>
  );
}
const metrics = {
  score: ["Rating", "/10"],
  sleep: ["Sleep", " h"],
  focus: ["Focus", " min"],
  movement: ["Exercise", " min"],
};
type Metric = keyof typeof metrics;
export function Trend({
  days,
  today,
  initial = "score",
}: {
  days: Entry[];
  today: string;
  initial?: Metric;
}) {
  const [metric, setMetric] = useState<Metric>(initial);
  const [range, setRange] = useState(30);
  const [hover, setHover] = useState<number | null>(null);
  const end = days[0]?.date === today ? today : shift(today, -1);
  const dates = Array.from({ length: range }, (_, i) =>
    shift(end, i - range + 1),
  );
  const byDate = new Map(days.map((d) => [d.date, d[metric]]));
  const series = dates.map((d) => byDate.get(d) ?? null);
  const points = series.flatMap((v, i) => (v === null ? [] : [{ i, v }]));
  const max =
    metric === "score"
      ? 10
      : Math.max(metric === "sleep" ? 10 : 30, ...points.map((p) => p.v));
  const x = (i: number) => (i * 600) / (range - 1),
    y = (v: number) => 142 - (v / max) * 130;
  const path = points
    .map(
      ({ i, v }, n) =>
        (!n || points[n - 1].i !== i - 1 ? "M" : "L") + x(i) + "," + y(v),
    )
    .join(" ");
  const avg = mean(points.map((p) => p.v));
  const a = series.at(-1),
    b = series.at(-2);
  const delta = a != null && b != null ? a - b : null;
  const unit = metrics[metric][1];
  return (
    <section className="panel trend">
      <div className="row">
        <h2>
          <ChartNoAxesCombined />
          Daily trends
        </h2>
        <div className="switch">
          {[7, 30, 90].map((n) => (
            <button
              key={n}
              aria-pressed={n === range}
              onClick={() => {
                setHover(null);
                setRange(n);
              }}
            >
              {n}D
            </button>
          ))}
        </div>
      </div>
      <div className="row trendDetail">
        <select
          aria-label="Trend metric"
          value={metric}
          onChange={(e) => setMetric(e.target.value as Metric)}
        >
          {Object.entries(metrics).map(([k, [v]]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <span>
          {hover !== null
            ? display(dates[hover]) +
              " · " +
              (series[hover] === null ? "No data" : series[hover] + unit)
            : avg === null
              ? ""
              : "Avg. " + avg.toFixed(1) + unit}
        </span>
      </div>
      {avg !== null ? (
        <>
          <div className="plot">
            <div className="axis">
              <span>{max}</span>
              <span>{max / 2}</span>
              <span>0</span>
            </div>
            <svg
              key={metric + range}
              viewBox="0 0 600 154"
              preserveAspectRatio="none"
              role="img"
              aria-label={metrics[metric][0] + " over " + range + " days"}
              onPointerMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                setHover(
                  Math.min(
                    range - 1,
                    Math.max(
                      0,
                      Math.round(
                        ((e.clientX - r.left) / r.width) * (range - 1),
                      ),
                    ),
                  ),
                );
              }}
              onPointerDown={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                setHover(
                  Math.max(
                    0,
                    Math.min(
                      range - 1,
                      Math.round(
                        ((e.clientX - r.left) / r.width) * (range - 1),
                      ),
                    ),
                  ),
                );
              }}
              onPointerLeave={(e) => {
                if (e.pointerType !== "touch") setHover(null);
              }}
            >
              {[12, 77, 142].map((h) => (
                <path
                  key={h}
                  d={"M0 " + h + " H600"}
                  stroke="var(--line)"
                  strokeDasharray="5 4"
                />
              ))}
              <path
                d={path}
                className="trendLine"
                pathLength={1}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              {hover !== null && (
                <path
                  stroke="currentColor"
                  opacity=".3"
                  d={"M" + x(hover) + " 0 v144"}
                />
              )}
              {points.map(({ i, v }) => (
                <circle
                  key={i}
                  cx={x(i)}
                  cy={y(v)}
                  r={hover === i ? 6 : range === 90 ? 2 : 4}
                  fill="var(--accent)"
                  stroke="var(--card)"
                  strokeWidth="1.3"
                />
              ))}
            </svg>
          </div>
          <div className="row ticks">
            {[0, 0.33, 0.66, 1].map((n) => (
              <span key={n}>{display(dates[Math.round((range - 1) * n)])}</span>
            ))}
          </div>
        </>
      ) : (
        <p className="empty">
          Log {metrics[metric][0].toLowerCase()} to see your daily trend.
        </p>
      )}
      <p className="delta">
        {delta === null ? (
          <>
            <CalendarDays size={16} />
            Log two consecutive days to compare them.
          </>
        ) : (
          <>
            {delta >= 0 ? <TrendingUp size={17} /> : <TrendingDown size={17} />}{" "}
            {delta > 0 ? "+" : ""}
            {Number(delta.toFixed(2))}
            {metric === "score"
              ? Math.abs(delta) === 1
                ? " point"
                : " points"
              : unit}{" "}
            {end === today
              ? "vs. yesterday"
              : "on " + display(end) + " vs. " + display(shift(end, -1))}
          </>
        )}
      </p>
    </section>
  );
}
