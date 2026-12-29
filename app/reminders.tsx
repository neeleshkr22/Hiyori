import { useState, useEffect } from "react";
import { Bell, BellOff, CalendarPlus, X, Check } from "lucide-react";
import { hasGap } from "../lib/reminders";
import { shift, display, type Entry } from "../lib/life";

type Settings = {
  publicKey: string | null;
  devices: { p256dh: string; timeZone: string }[];
};
async function settings(
  method = "GET",
  data?: unknown,
): Promise<Settings | null> {
  const result = await fetch("/api/life/reminders", {
    method,
    headers: { "Content-Type": "application/json", "X-Hiyori": "1" },
    body: data ? JSON.stringify(data) : undefined,
    cache: "no-store",
  });
  if (result.status === 204) return null;
  if (!result.ok)
    throw new Error(
      (await result.json()).error || "Could not update reminders.",
    );
  return result.json();
}

export async function forgetDevice() {
  const registration = await navigator.serviceWorker?.getRegistration("/");
  const current = await registration?.pushManager?.getSubscription();
  if (current) {
    try {
      await settings("DELETE", { endpoint: current.endpoint });
    } finally {
      await current.unsubscribe();
    }
  }
}

export function MissedDay({
  days,
  today,
  edit,
  owner,
}: {
  days: Entry[];
  today: string;
  edit: (date: string) => void;
  owner: string;
}) {
  const date = shift(today, -1);
  const key = "dismiss:" + owner + ":" + date;
  const [hidden, setHidden] = useState("");
  if (!hasGap(days, today) || hidden === key || sessionStorage.getItem(key))
    return null;
  return (
    <aside className="catchUp panel" aria-label="Missed day">
      <CalendarPlus />
      <div>
        <b>How was yesterday?</b>
        <p>
          There’s no entry for{" "}
          {display(date, { month: "long", day: "numeric" })} yet.
        </p>
      </div>
      <button className="sub" onClick={() => edit(date)}>
        Log yesterday
      </button>
      <button
        className="icon"
        aria-label="Dismiss reminder"
        onClick={() => {
          sessionStorage.setItem(key, "1");
          setHidden(key);
        }}
      >
        <X />
      </button>
    </aside>
  );
}

export function Reminders() {
  const [config, setConfig] = useState<Settings | null>(null);
  const [device, setDevice] = useState<PushSubscription | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [working, setWorking] = useState(false);
  const supported =
    typeof window !== "undefined" &&
    window.isSecureContext &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window;
  const current = config?.devices.find(
    (item) => item.p256dh === device?.toJSON().keys?.p256dh,
  );
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  async function refresh() {
    const data = await settings();
    setConfig(data);
    if (supported) {
      const registration = await navigator.serviceWorker.register("/sw.js");
      setDevice(await registration.pushManager.getSubscription());
    }
  }
  useEffect(() => {
    refresh().catch((e) => setError(e.message));
  }, []);
  async function change(action: () => Promise<void>, done: string) {
    setWorking(true);
    setError("");
    setMessage("");
    try {
      await action();
      await refresh();
      setMessage(done);
    } catch (e) {
      setError(
        (e as Error).message || "Could not update reminders. Please try again.",
      );
    } finally {
      setWorking(false);
    }
  }
  async function enable() {
    if (!config?.publicKey) return;
    const permission = await Notification.requestPermission();
    if (permission !== "granted")
      throw new Error(
        "Notifications are off. Allow them in this site’s browser settings to continue.",
      );
    const registration = await navigator.serviceWorker.ready;
    const applicationServerKey = Uint8Array.from(
      atob(config.publicKey.replace(/-/g, "+").replace(/_/g, "/")),
      (c) => c.charCodeAt(0),
    );
    const subscription =
      device ??
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey,
      }));
    try {
      await settings("PUT", { ...subscription.toJSON(), timeZone: zone });
    } catch (e) {
      if (!device) await subscription.unsubscribe();
      throw e;
    }
  }
  const checkTime = new Intl.DateTimeFormat(undefined, {
    timeZone: zone,
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date().setUTCHours(3, 0, 0, 0));
  return (
    <div className="stack reminderSettings">
      <h2 id="dialog-title">
        <Bell />
        Missed-day reminders
      </h2>
      <p>
        Get a notification if you leave yesterday blank. You’ll see a reminder
        in your journal even if push is off.
      </p>
      <div className="notice">
        Daily check around {checkTime} ({zone}). Notifications never include
        your writing or ratings.
      </div>
      {!config && !error && <p role="status">Checking this device…</p>}
      {config &&
        (!supported ? (
          <p>
            Open Hiyori over HTTPS in a browser with Web Push. On iPhone or
            iPad, add Hiyori to the Home Screen and open it from there.
          </p>
        ) : !config.publicKey ? (
          <p>Push notifications aren’t configured on this server.</p>
        ) : current ? (
          <>
            <b>
              <Check size={16} /> Enabled on this device
            </b>
            {current.timeZone !== zone && (
              <button
                className="sub"
                disabled={working}
                onClick={() => change(enable, "Time zone updated.")}
              >
                Use {zone} instead of {current.timeZone}
              </button>
            )}
            <button
              className="sub"
              disabled={working}
              onClick={() =>
                change(async () => {
                  const sw = await navigator.serviceWorker.ready;
                  await sw.showNotification("Hiyori", {
                    body: "Your test reminder is here.",
                    icon: "/icon-192.png",
                    tag: "hiyori-test",
                  });
                }, "Test notification requested.")
              }
            >
              Preview notification
            </button>
            <button
              className="sub"
              disabled={working}
              onClick={() =>
                change(forgetDevice, "Reminders off on this device.")
              }
            >
              <BellOff />
              Turn off on this device
            </button>
          </>
        ) : (
          <button
            disabled={working}
            className="primary"
            onClick={() => change(enable, "Reminders enabled.")}
          >
            <Bell />
            Enable on this device
          </button>
        ))}
      {config && config.devices.length > (current ? 1 : 0) && (
        <button
          className="link danger"
          disabled={working}
          onClick={() =>
            change(async () => {
              await settings("DELETE", { all: true });
              await device?.unsubscribe();
            }, "All reminders turned off.")
          }
        >
          Turn off on all devices ({config.devices.length})
        </button>
      )}
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
