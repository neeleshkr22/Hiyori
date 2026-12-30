import { useState, useEffect, useRef } from "react";
import {
  X,
  Feather,
  Sparkles,
  Trash2,
  Moon,
  Timer,
  Footprints,
  Check,
  ChevronRight,
} from "lucide-react";
import { createAuthClient } from "@neon/auth/next";
import { shift, type Entry } from "../lib/life";
import { suggestRating } from "../lib/rating";
import { palette } from "./charts";
export const auth = createAuthClient();

export function Modal({
  close,
  children,
}: {
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = ref.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="modal">
        <button className="icon close" aria-label="Close" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}
export function AuthForm({
  onSuccess,
  signup = false,
}: {
  onSuccess: () => void;
  signup?: boolean;
}) {
  const [mode, setMode] = useState<
    "login" | "signup" | "verify" | "forgot" | "reset"
  >(signup ? "signup" : "login");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const title = {
    login: "Welcome back",
    signup: "Start your journal",
    verify: "Verify your email",
    forgot: "Reset your password",
    reset: "Choose a new password",
  }[mode];
  const change = (m: typeof mode) => {
    setError("");
    setMode(m);
  };
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        const values = new FormData(e.currentTarget);
        const password = String(values.get("password")),
          otp = String(values.get("otp"));
        setBusy(true);
        setError("");
        try {
          if (mode === "forgot") {
            const { error } = await auth.emailOtp.sendVerificationOtp({
              email,
              type: "forget-password",
            });
            if (error) throw error;
            change("reset");
          } else if (mode === "reset") {
            const { error } = await auth.emailOtp.resetPassword({
              email,
              otp,
              password,
            });
            if (error) throw error;
            change("login");
          } else if (mode === "verify") {
            const { error } = await auth.emailOtp.verifyEmail({ email, otp });
            if (error) throw error;
            const session = await auth.getSession();
            if (session.data?.user) onSuccess();
            else change("login");
          } else {
            const { data, error } =
              mode === "login"
                ? await auth.signIn.email({ email, password })
                : await auth.signUp.email({
                    name: String(values.get("name")).trim(),
                    email,
                    password,
                  });
            if (error?.code === "EMAIL_NOT_VERIFIED") {
              const result = await auth.emailOtp.sendVerificationOtp({
                email,
                type: "email-verification",
              });
              if (result.error) throw result.error;
              change("verify");
            } else if (error) throw error;
            else if (!data?.token) change("verify");
            else onSuccess();
          }
        } catch (err) {
          setError(
            (err as Error).message || "Could not sign in. Please try again.",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2 id="dialog-title">{title}</h2>
      {mode === "signup" && (
        <label>
          First name
          <input
            name="name"
            autoComplete="given-name"
            required
            pattern=".*\S.*"
            maxLength={40}
          />
        </label>
      )}
      <label>
        Email
        <input
          type="email"
          name="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value.trim())}
          required
          readOnly={mode === "verify" || mode === "reset"}
        />
      </label>
      {(mode === "verify" || mode === "reset") && (
        <label>
          Code from your email
          <input
            name="otp"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
          />
        </label>
      )}
      {mode !== "verify" && mode !== "forgot" && (
        <label>
          Password
          <input
            name="password"
            type="password"
            placeholder="At least 8 characters"
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
            required
            minLength={8}
            maxLength={128}
          />
        </label>
      )}
      {mode === "login" && (
        <button type="button" className="link" onClick={() => change("forgot")}>
          Forgot password?
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={busy}>
        {busy
          ? "Please wait…"
          : {
              login: "Log in",
              signup: "Create account",
              verify: "Verify email",
              forgot: "Send code",
              reset: "Update password",
            }[mode]}{" "}
        <ChevronRight />
      </button>
      <button
        type="button"
        className="link"
        disabled={busy}
        onClick={() => change(mode === "login" ? "signup" : "login")}
      >
        {mode === "login" ? "New to Hiyori? Create account" : "Back to log in"}
      </button>
    </form>
  );
}
export function Editor({
  date,
  today,
  days,
  choose,
  submit,
  busy,
  demo,
  login,
}: {
  date: string;
  today: string;
  days: Entry[];
  choose: (d: string) => void;
  submit: (d: Entry, remove: boolean) => void;
  busy: boolean;
  demo: boolean;
  login: () => void;
}) {
  const day = days.find((d) => d.date === date);
  const [notes, setNotes] = useState(day?.notes ?? "");
  const [automatic, setAutomatic] = useState(day ? !!day.autoRated : true);
  const [manual, setManual] = useState(day && !day.autoRated ? day.score : 0);
  const suggestion =
    day?.autoRated && notes.trim() === day.notes
      ? day.score
      : suggestRating(notes);
  const score = automatic ? (suggestion ?? 0) : manual;
  function rate(value: number) {
    setManual(value);
    setAutomatic(false);
  }
  const [confirm, setConfirm] = useState(false);
  const previous = days.find((d) => d.date === shift(date, -1));
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        if (!score || busy) return;
        const data = new FormData(e.currentTarget);
        const number = (key: string) =>
          data.get(key) ? Number(data.get(key)) : null;
        submit(
          {
            date,
            notes: notes.trim(),
            autoRated: automatic,
            score,
            sleep: number("sleep"),
            focus: number("focus"),
            movement: number("movement"),
          },
          false,
        );
      }}
    >
      <h2 id="dialog-title">
        <Feather />
        {day ? "Edit entry" : "New entry"}
      </h2>
      {demo && (
        <div className="notice">
          Demo edits stay in this tab.{" "}
          <button type="button" className="link" onClick={login}>
            Log in
          </button>{" "}
          for a private journal.
        </div>
      )}
      <label>
        Entry date
        <input
          type="date"
          name="date"
          defaultValue={date}
          min="1900-01-01"
          max={today}
          required
          onBlur={(e) => {
            if (e.target.validity.valid) choose(e.target.value);
          }}
          onChange={(e) => {
            if (e.target.validity.valid && e.target.value.length === 10)
              choose(e.target.value);
          }}
        />
      </label>
      <label>
        Journal
        <textarea
          name="notes"
          rows={4}
          placeholder="What happened today? How did it feel?"
          maxLength={10000}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </label>
      <div>
        <div className="row">
          <b>Day rating{score ? " · " + score + "/10" : ""}</b>
          <div className="switch" role="group" aria-label="Rating mode">
            <button
              type="button"
              aria-pressed={automatic}
              onClick={() => setAutomatic(true)}
            >
              <Sparkles size={14} aria-hidden /> Auto
            </button>
            <button
              type="button"
              aria-pressed={!automatic}
              onClick={() => rate(manual || score)}
            >
              Manual
            </button>
          </div>
        </div>
        <div
          className="rating"
          role="group"
          aria-label="Day rating from 1 to 10"
        >
          {palette.slice(1).map((color, i) => (
            <button
              type="button"
              key={color}
              style={{ background: color }}
              aria-pressed={score === i + 1}
              onClick={() => rate(i + 1)}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <div className="ratingHint hint" role="status">
          <span>
            {automatic
              ? suggestion
                ? "Tone suggests " + suggestion + "/10 · Tap to override"
                : "Write for an auto rating or pick a number."
              : suggestion
                ? "Tone suggests " + suggestion + "/10"
                : "1 is difficult · 10 is wonderful"}
          </span>
          {!!score && previous && (
            <span>
              {score > previous.score ? "+" : ""}
              {score - previous.score} vs. yesterday
            </span>
          )}
        </div>
      </div>
      <div className="metrics">
        {(
          [
            ["sleep", "Sleep", "hours", Moon],
            ["focus", "Focus", "min", Timer],
            ["movement", "Exercise", "min", Footprints],
          ] as const
        ).map(([key, label, unit, Icon]) => (
          <label key={key}>
            <Icon size={15} /> {label}
            <input
              type="number"
              name={key}
              min={0}
              max={key === "sleep" ? 24 : 1440}
              step={key === "sleep" ? 0.1 : 1}
              placeholder={unit}
              defaultValue={day?.[key] ?? ""}
            />
          </label>
        ))}
      </div>
      <div className="row">
        {day && (
          <button
            type="button"
            className="link danger"
            disabled={busy}
            onClick={() => (confirm ? submit(day, true) : setConfirm(true))}
          >
            <Trash2 />
            {confirm ? "Confirm delete" : "Delete"}
          </button>
        )}
        <button className="primary" disabled={!score || busy}>
          <Check />
          {busy ? "Saving…" : "Save entry"}
        </button>
      </div>
    </form>
  );
}
