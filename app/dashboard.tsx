"use client";
import { useState, useEffect } from "react";
import {
  Sun,
  Bell,
  Moon,
  Feather,
  LayoutDashboard,
  BookOpen,
  ChartSpline,
  CircleCheck,
  LogOut,
  Share2,
  Download,
  CalendarDays,
  Check,
  Plus,
  Trash2,
  Search,
  Pause,
  Play,
  ArrowRight,
  UserRound,
  ChevronRight,
  ChevronLeft,
  Flame,
  Sparkles,
  Link2,
} from "lucide-react";
import {
  display,
  localDate,
  shift,
  sample,
  empty,
  streaks,
  type Life,
  type Entry,
  type Habit,
} from "../lib/life";
import { Heatmap, Stats, Trend, palette } from "./charts";
import { Editor, Modal, AuthForm, auth } from "./forms";
import { Landing, Fireflies } from "./landing";
import { MissedDay, Reminders, forgetDevice } from "./reminders";

const nav = [
  ["Overview", LayoutDashboard],
  ["Journal", BookOpen],
  ["Habits", CircleCheck],
  ["Insights", ChartSpline],
] as const;
type Tab = (typeof nav)[number][0];
type User = { id: string; name: string; email: string };
type Popup =
  "auth" | "entry" | "account" | "share" | "habit" | "reminders" | null;
async function api(path = "", method = "GET", body?: unknown) {
  const response = await fetch("/api/life" + path, {
    method,
    headers: { "Content-Type": "application/json", "X-Hiyori": "1" },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  if (!response.ok)
    throw new Error((await response.json()).error || "Request failed.");
  return response.status === 204 ? null : response.json();
}
function Brand() {
  return (
    <a href="/" className="brand">
      <img src="/sun.svg" alt="" />
      Hiyori
    </a>
  );
}
function Journal({
  days,
  edit,
  preview = false,
}: {
  days: Entry[];
  edit: (date: string) => void;
  preview?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(15);
  const [rating, setRating] = useState("All ratings");
  const filtered = days.filter(
    (d) =>
      (!search ||
        (
          d.date +
          " " +
          display(d.date, { month: "long", day: "numeric", year: "numeric" }) +
          " " +
          d.notes
        )
          .toLowerCase()
          .includes(search.toLowerCase())) &&
      (rating === "All ratings" ||
        (rating === "8–10"
          ? d.score >= 8
          : rating === "1–4"
            ? d.score <= 4
            : d.score >= 5 && d.score <= 7)),
  );
  return (
    <section className="panel journal">
      <div className="row wrap">
        <h2>
          <BookOpen />
          {preview ? "Recent entries" : "All entries"}
        </h2>
        {!preview && (
          <div className="tools">
            <label>
              <Search />
              <input
                placeholder="Search entries"
                aria-label="Search entries"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <select
              aria-label="Rating filter"
              onChange={(e) => setRating(e.target.value)}
            >
              {["All ratings", "8–10", "5–7", "1–4"].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </div>
        )}
      </div>
      {!filtered.length && (
        <p className="empty">
          {days.length
            ? "No matching entries."
            : "Your first reflection will appear here."}
        </p>
      )}
      {filtered.slice(0, preview ? 3 : limit).map((d) => (
        <button
          className="journalRow"
          key={d.date}
          onClick={() => edit(d.date)}
        >
          <div className="row">
            <b>
              {display(d.date, {
                weekday: "short",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </b>
            <span className="badge" style={{ background: palette[d.score] }}>
              {d.score}/10
            </span>
          </div>
          <p>{d.notes || "Rating only"}</p>
          {!preview && (
            <small>
              {[
                d.sleep !== null && d.sleep + " h sleep",
                d.focus !== null && d.focus + " min focus",
                d.movement !== null && d.movement + " min exercise",
              ]
                .filter(Boolean)
                .join(" · ")}
            </small>
          )}
        </button>
      ))}
      {!preview && filtered.length > limit && (
        <button className="link" onClick={() => setLimit(limit + 20)}>
          Show more <ArrowRight />
        </button>
      )}
    </section>
  );
}
function Habits({
  habits,
  today,
  full,
  add,
  toggle,
  remove,
  busy,
}: {
  habits: Habit[];
  today: string;
  full: boolean;
  add: () => void;
  toggle: (h: Habit, date: string) => void;
  remove: (h: Habit) => void;
  busy: boolean;
}) {
  const [week, setWeek] = useState(0);
  const dates = Array.from({ length: 7 }, (_, i) =>
    shift(today, i - 6 - week * 7),
  );
  const complete = habits.filter((h) => h.checks.includes(today)).length;
  return (
    <section className="panel habits">
      <div className="row">
        <h2>
          <CircleCheck />
          {full ? "Habit tracker" : "Today’s habits"}
        </h2>
        <button className="icon" aria-label="Add habit" onClick={add}>
          <Plus />
        </button>
      </div>
      {full ? (
        <div className="row week">
          <button
            className="icon"
            aria-label="Previous week"
            onClick={() => setWeek(week + 1)}
          >
            <ChevronLeft />
          </button>
          {display(dates[0])} –{" "}
          {display(dates[6], {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
          <button
            className="icon"
            aria-label="Next week"
            disabled={!week}
            onClick={() => setWeek(week - 1)}
          >
            <ChevronRight />
          </button>
        </div>
      ) : (
        <div className="progress">
          <progress max={habits.length || 1} value={complete} />
          {complete}/{habits.length}
        </div>
      )}
      {!habits.length && (
        <button className="link empty" onClick={add}>
          Add your first habit <ArrowRight />
        </button>
      )}
      {habits.map((h) => (
        <div className={"habit " + (full ? "full" : "")} key={h.id}>
          {full ? (
            <>
              <div className="row">
                <b>{h.name}</b>
                <span className="hint">
                  <Flame size={16} />{" "}
                  {new Intl.NumberFormat("en", {
                    style: "unit",
                    unit: "day",
                    unitDisplay: "long",
                  }).format(streaks(h.checks, today).current)}
                </span>
                <button
                  className="icon"
                  aria-label={"Remove " + h.name}
                  disabled={busy}
                  onClick={() => remove(h)}
                >
                  <Trash2 />
                </button>
              </div>
              <div className="days">
                {dates.map((date) => (
                  <div key={date}>
                    {display(date, { weekday: "short" })} {date.slice(-2)}
                    <button
                      aria-label={h.name + " " + date}
                      disabled={busy}
                      aria-pressed={h.checks.includes(date)}
                      onClick={() => toggle(h, date)}
                    >
                      {h.checks.includes(date) && <Check />}
                    </button>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <button
              disabled={busy}
              onClick={() => toggle(h, today)}
              aria-pressed={h.checks.includes(today)}
            >
              <i>{h.checks.includes(today) && <Check />}</i>
              {h.name}
            </button>
          )}
        </div>
      ))}
    </section>
  );
}

export default function Dashboard({
  initialDate,
  hour,
  hasSession,
  shared,
}: {
  initialDate: string;
  hour: number;
  hasSession: boolean;
  shared: boolean;
}) {
  const [today, setToday] = useState(initialDate);
  const [time, setTime] = useState(hour);
  const [life, setLife] = useState<Life>(empty);
  const [preview, setPreview] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [tab, setTab] = useState<Tab>("Overview");
  const [modal, setModal] = useState<Popup>(null);
  const [date, setDate] = useState(today);
  const [dark, setDark] = useState(false);
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [copied, setCopied] = useState(false);
  const [problem, setProblem] = useState("");
  const { days, habits } = life;
  const demo = !user && !shared;
  const overview = tab === "Overview";
  const logged = days.some((d) => d.date === today);
  const greeting =
    time < 12 ? "Good morning" : time < 17 ? "Good afternoon" : "Good evening";
  const name = user?.name?.split(" ")[0] || "Yuki";
  useEffect(() => {
    let ignore = false;
    const clock = () => {
      setToday(localDate());
      setTime(new Date().getHours());
    };
    clock();
    const timer = setInterval(clock, 30000);
    setDark(localStorage.getItem("theme") === "dark");
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () =>
      setPaused(
        localStorage.getItem("motion")
          ? localStorage.getItem("motion") === "off"
          : preference.matches,
      );
    syncMotion();
    preference.addEventListener("change", syncMotion);
    const route = () => {
      const active = nav.find(([k]) => location.hash === "#" + k.toLowerCase());
      setPreview(Boolean(active));
      setTab(active?.[0] || "Overview");
    };
    route();
    window.addEventListener("hashchange", route);
    async function load() {
      const token = new URLSearchParams(location.search).get("share");
      if (token) {
        const result = await api("/shared/" + encodeURIComponent(token));
        if (!ignore) setLife({ ...empty, days: result.days });
      } else {
        const { data, error } = hasSession
          ? await auth.getSession()
          : { data: null, error: null };
        if (error)
          throw new Error("Unable to verify your session. Please reload.");
        if (ignore) return;
        if (data?.user) {
          setLife(empty);
          setUser(data.user);
          const result = await api();
          if (!ignore) {
            setLife(result);
            const reminder = new URLSearchParams(location.search).get(
              "reminder",
            );
            if (
              reminder &&
              /^\d{4}-\d{2}-\d{2}$/.test(reminder) &&
              reminder >= "1900-01-01" &&
              reminder <= localDate() &&
              Number.isFinite(Date.parse(reminder)) &&
              shift(reminder, 0) === reminder
            ) {
              history.replaceState(null, "", "/");
              if (!result.days.some((item: Entry) => item.date === reminder))
                edit(reminder);
            }
          }
        }
      }
      if (!ignore) setReady(true);
    }
    load().catch((e) => {
      if (!ignore) setProblem(e.message);
    });
    return () => {
      ignore = true;
      clearInterval(timer);
      preference.removeEventListener("change", syncMotion);
      window.removeEventListener("hashchange", route);
    };
  }, [hasSession]);
  useEffect(() => {
    if (!preview || !demo || !ready) return;
    const guest = sessionStorage.getItem("hiyori-demo");
    setLife(guest ? JSON.parse(guest) : sample(localDate()));
  }, [preview, demo, ready]);
  function toggleMotion() {
    localStorage.setItem("motion", paused ? "on" : "off");
    setPaused(!paused);
  }
  function open(p: Popup) {
    setError("");
    setModal(p);
  }
  function edit(d: string) {
    setDate(d);
    open("entry");
  }
  function navigate(t: Tab) {
    location.hash = t.toLowerCase();
    setPreview(true);
    setTab(t);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setError(
        (e as Error).message || "Something went wrong. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  function update(
    path: string,
    method: string,
    body: unknown,
    apply: (result: { id: string; token: string }) => Life,
    close = false,
  ) {
    return run(async () => {
      const result = demo
        ? { id: crypto.randomUUID() }
        : await api(path, method, body);
      const next = apply(result);
      if (demo) sessionStorage.setItem("hiyori-demo", JSON.stringify(next));
      setLife(next);
      if (close) open(null);
    });
  }
  function save(day: Entry, remove: boolean) {
    const rest = days.filter((d) => d.date !== day.date);
    update(
      remove ? "/day/" + day.date : "/day",
      remove ? "DELETE" : "PUT",
      remove ? undefined : day,
      () => ({
        ...life,
        days: remove
          ? rest
          : [day, ...rest].sort((a, b) => b.date.localeCompare(a.date)),
      }),
      true,
    );
  }
  const habitProps = {
    habits,
    today,
    add: () => open("habit"),
    busy,
    toggle: (h: Habit, d: string) => {
      const done = !h.checks.includes(d);
      update("/habits/" + h.id, "PUT", { date: d, done }, () => ({
        ...life,
        habits: habits.map((item) =>
          item === h
            ? {
                ...h,
                checks: done
                  ? [...h.checks, d]
                  : h.checks.filter((c) => c !== d),
              }
            : item,
        ),
      }));
    },
    remove: (h: Habit) => {
      if (confirm("Remove “" + h.name + "” and its entire check-in history?"))
        update("/habits/" + h.id, "DELETE", undefined, () => ({
          ...life,
          habits: habits.filter((item) => item !== h),
        }));
    },
  };
  const primary = (
    <button className="primary" disabled={!ready} onClick={() => edit(today)}>
      <Feather />
      {logged ? "Edit today" : "Log today"}
    </button>
  );
  const map = (
    <Heatmap days={days} today={today} edit={shared ? undefined : edit} />
  );
  const stats = <Stats days={days} today={today} />;
  const shareUrl = life.token ? location.origin + "/?share=" + life.token : "";
  if (demo && !preview && (!hasSession || ready) && !problem) {
    return (
      <Landing
        paused={paused}
        toggleMotion={toggleMotion}
        tryDemo={() => navigate("Overview")}
      />
    );
  }
  return (
    <div className={"site " + (dark ? "dark " : "") + (paused ? "paused" : "")}>
      <header>
        <div className="container top">
          <Brand />
          {!shared && (
            <nav>
              {nav.map(([label, Icon]) => (
                <button
                  key={label}
                  aria-current={label === tab ? "page" : undefined}
                  onClick={() => navigate(label)}
                >
                  <Icon />
                  {label}
                </button>
              ))}
            </nav>
          )}
          <div className="actions">
            <button
              className="icon"
              aria-label="Toggle theme"
              onClick={() => {
                localStorage.setItem("theme", dark ? "light" : "dark");
                setDark(!dark);
              }}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            {shared ? (
              <a href="/" className="login">
                Open Hiyori
              </a>
            ) : user ? (
              <button className="login" onClick={() => open("account")}>
                <UserRound />
                {name.slice(0, 12)}
              </button>
            ) : (
              <button className="login" onClick={() => open("auth")}>
                <UserRound />
                Log in
              </button>
            )}
          </div>
        </div>
      </header>
      {problem ? (
        <div className="container panel empty">
          <p role="alert">{problem}</p>
          <a className="link" href="/">
            Return to Hiyori
          </a>
        </div>
      ) : !ready && (hasSession || shared) ? (
        <div className="hero">
          <div className="container intro" role="status">
            <h1>Loading {shared ? "yearbook" : "your journal"}…</h1>
          </div>
        </div>
      ) : shared ? (
        <main className="container content">
          <h1>Shared yearbook</h1>
          {stats}
          {map}
        </main>
      ) : (
        <>
          {overview && (
            <div className={"hero " + (paused ? "paused" : "")}>
              <Fireflies />
              <div className="container intro">
                <div className="date">
                  <CalendarDays />
                  {display(today, {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </div>
                <h1>
                  {greeting}, {name.slice(0, 15)}
                  <span>.</span>
                </h1>
                <p>
                  {logged
                    ? "Your entry is saved. How does today compare?"
                    : "Take a moment to reflect on your day."}
                </p>
                <div className="heroActions">
                  {primary}
                  {demo && (
                    <button
                      className="demo"
                      onClick={() => open("auth")}
                      title="Try sample data or log in to save your own journal"
                    >
                      <i />
                      Demo mode
                    </button>
                  )}
                </div>
              </div>
              <button
                className="motion"
                title={paused ? "Play animation" : "Pause animation"}
                aria-label={paused ? "Play animation" : "Pause animation"}
                onClick={toggleMotion}
              >
                {paused ? <Play /> : <Pause />}
              </button>
            </div>
          )}
          <main
            key={tab}
            className={"container content " + (overview ? "overlap" : "")}
          >
            {!overview && (
              <div className="row">
                <h1>{tab}</h1>
                {demo && (
                  <button className="demo" onClick={() => open("auth")}>
                    <i />
                    Demo mode
                  </button>
                )}
                {tab === "Journal" && primary}
                {tab === "Insights" && (
                  <button
                    className="sub"
                    onClick={() => open(user ? "share" : "auth")}
                  >
                    <Share2 /> Share
                  </button>
                )}
              </div>
            )}
            {error && !modal && <p role="alert">{error}</p>}
            {overview && (
              <>
                {stats}
                {user && (
                  <MissedDay
                    owner={user.id}
                    today={today}
                    days={days}
                    edit={edit}
                  />
                )}
                {map}
                <div className="cols">
                  <Trend days={days} today={today} />
                  <Habits {...habitProps} full={false} />
                </div>
                <Journal days={days} edit={edit} preview />
              </>
            )}
            {tab === "Journal" && <Journal days={days} edit={edit} />}
            {tab === "Habits" && <Habits {...habitProps} full />}
            {tab === "Insights" && (
              <>
                {stats}
                <div className="cols equal">
                  {(["score", "sleep", "focus", "movement"] as const).map(
                    (k) => (
                      <Trend key={k} initial={k} days={days} today={today} />
                    ),
                  )}
                </div>
                <div className="cols equal">
                  {["Best days", "Hardest days"].map((title, i) => (
                    <section className="panel" key={title}>
                      <h2>
                        <Sparkles />
                        {title}
                      </h2>
                      {[...days]
                        .sort((a, b) =>
                          i ? a.score - b.score : b.score - a.score,
                        )
                        .slice(0, 3)
                        .map((d) => (
                          <button
                            className="journalRow"
                            key={d.date}
                            onClick={() => edit(d.date)}
                          >
                            <div className="row">
                              {display(d.date, { dateStyle: "medium" })}
                              <span
                                className="badge"
                                style={{ background: palette[d.score] }}
                              >
                                {d.score}/10
                              </span>
                            </div>
                            <p>{d.notes}</p>
                          </button>
                        ))}
                      {!days.length && <p className="empty">No entries yet.</p>}
                    </section>
                  ))}
                </div>
                {map}
              </>
            )}
          </main>
        </>
      )}
      {modal && (
        <Modal
          close={() => {
            if (!busy) open(null);
          }}
        >
          {modal === "auth" && <AuthForm onSuccess={() => location.reload()} />}
          {modal === "entry" && (
            <Editor
              key={date}
              {...{ date, today, days, busy, demo }}
              choose={setDate}
              submit={save}
              login={() => open("auth")}
            />
          )}
          {modal === "reminders" && <Reminders />}
          {modal === "account" && (
            <div className="stack">
              <h2 id="dialog-title">Your account</h2>
              <p>{user?.email}</p>
              <button className="sub" onClick={() => open("reminders")}>
                <Bell />
                Missed-day reminders
              </button>
              <button className="sub" onClick={() => open("share")}>
                <Share2 />
                Share yearbook
              </button>
              <button
                className="sub"
                onClick={() => {
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(
                    new Blob([JSON.stringify({ days, habits }, null, 2)], {
                      type: "application/json",
                    }),
                  );
                  a.download = "hiyori-" + today + ".json";
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
                }}
              >
                <Download />
                Export my data
              </button>
              <button
                className="primary"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    await forgetDevice().catch(() => {});
                    const { error } = await auth.signOut();
                    if (error) throw error;
                    location.assign("/");
                  })
                }
              >
                <LogOut />
                Log out
              </button>
            </div>
          )}
          {modal === "share" && (
            <div className="stack">
              <h2 id="dialog-title">Share yearbook</h2>
              <p>
                Anyone with this link can see all your past and future dates,
                ratings and streaks. Your notes, habits and other metrics stay
                private.
              </p>
              {life.token ? (
                <>
                  <input aria-label="Share link" readOnly value={shareUrl} />
                  <button
                    className="sub"
                    onClick={() =>
                      run(async () => {
                        await navigator.clipboard.writeText(shareUrl);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 1800);
                      })
                    }
                  >
                    {copied ? "Copied!" : "Copy link"}
                  </button>
                  <button
                    className="link danger"
                    disabled={busy}
                    onClick={() =>
                      update("/share", "DELETE", undefined, () => ({
                        ...life,
                        token: null,
                      }))
                    }
                  >
                    Revoke link
                  </button>
                </>
              ) : (
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() =>
                    update("/share", "POST", {}, ({ token }) => ({
                      ...life,
                      token,
                    }))
                  }
                >
                  <Link2 />
                  Create link
                </button>
              )}
            </div>
          )}
          {modal === "habit" && (
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                const name = String(
                  new FormData(e.currentTarget).get("name"),
                ).trim();
                if (!name || habits.some((h) => h.name === name))
                  return setError("Enter a unique habit name.");
                update(
                  "/habits",
                  "POST",
                  { name },
                  ({ id }) => ({
                    ...life,
                    habits: [...habits, { id, name, checks: [] }],
                  }),
                  true,
                );
              }}
            >
              <h2 id="dialog-title">Add a daily habit</h2>
              <label>
                Habit name
                <input
                  required
                  maxLength={60}
                  name="name"
                  placeholder="e.g. Practice guitar"
                />
              </label>
              {demo && (
                <div className="notice">Demo habits stay in this tab only.</div>
              )}
              <button disabled={busy} className="primary">
                Add habit
              </button>
            </form>
          )}
          {error && <p role="alert">{error}</p>}
        </Modal>
      )}
    </div>
  );
}
