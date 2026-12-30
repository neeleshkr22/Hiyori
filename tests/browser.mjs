import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { randomUUID, randomBytes } from "node:crypto";
import { generateVAPIDKeys } from "web-push";
import { mkdirSync } from "node:fs";
const url = "http://localhost:3000";
mkdirSync(".test-output", { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage();
const button = (name) => page.getByRole("button", { name, exact: true });
const email = "hiyori-" + randomUUID() + "@example.com";
const password = randomUUID() + "Az1!";
const text =
  "An amazing walk to the sea. I felt happy and grateful! " + randomUUID();
const request = page.request;
page.setDefaultTimeout(25000);
page.on("pageerror", (e) => console.error(e.message.slice(0, 200)));
page.on("response", (r) => {
  if (r.status() >= 400 && r.url().includes("/api/"))
    console.log("HTTP", r.status(), new URL(r.url()).pathname);
});
async function openLogin() {
  await page.goto(url, { waitUntil: "networkidle" });
  await button("Log in").click();
}
async function credentials() {
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.locator('input[name="password"]').fill(password);
}
async function getData() {
  const r = await request.get(url + "/api/life");
  assert.equal(r.status(), 200);
  return r.json();
}
async function signOut() {
  await page.locator(".login").click();
  await button("Log out").click();
  await page.waitForLoadState("networkidle");
  await button("Log in").waitFor();
  assert.equal((await request.get(url + "/api/life")).status(), 401);
}
try {
  assert.equal((await request.get(url + "/api/life")).status(), 401);
  console.log("PASS anonymous GET /api/life -> 401");
  await openLogin();
  await page.getByText("New to Hiyori?", { exact: false }).click();
  await page.locator('input[name="name"]').fill("Tester");
  await credentials();
  const response = page.waitForResponse((r) =>
    r.url().includes("sign-up/email"),
  );
  await button("Create account").click();
  const signup = await response;
  assert.ok(signup.ok());
  await button("Tester").waitFor();
  await button("Log today").click();
  const session = await (
    await request.get(url + "/api/auth/get-session")
  ).json();
  assert.equal(session.user.email, email);
  console.log("Neon disposable auth user ID for cleanup", session.user.id);
  assert.equal((await getData()).days.length, 0);
  console.log("PASS Neon Auth signup and fresh private journal");
  assert.equal(await button("Auto").getAttribute("aria-pressed"), "true");
  assert.ok(await button("Save entry").isDisabled());
  await page.locator("textarea").fill(text);
  assert.equal(await button("10").getAttribute("aria-pressed"), "true");
  await page.locator("[name=sleep]").fill("7.5");
  await page.locator("[name=focus]").fill("90");
  await page.locator("[name=movement]").fill("45");
  await button("Save entry").click();
  await button("Edit today").waitFor();
  await button("Add habit").click();
  await page.locator("[name=name]").fill("Walk");
  await page
    .locator("dialog")
    .getByRole("button", { name: "Add habit" })
    .click();
  await button("Walk").click();
  await page
    .locator("button[aria-pressed=true]")
    .filter({ hasText: "Walk" })
    .waitFor();
  await page.reload({ waitUntil: "networkidle" });
  await button("Edit today").waitFor();
  const data = await getData();
  const day = data.days[0];
  assert.deepEqual(day, {
    date: day.date,
    notes: text,
    score: 10,
    autoRated: true,
    sleep: 7.5,
    focus: 90,
    movement: 45,
  });
  assert.deepEqual(data.habits[0].checks, [day.date]);
  console.log(
    "PASS Neon Postgres automatic rating, metrics and habit survived reload",
  );
  await button("Tester").click();
  await button("Missed-day reminders").click();
  await page
    .locator(".reminderSettings")
    .getByText("Checking this device…")
    .waitFor({ state: "hidden" });
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await button("Close").click();
  const apiURL = url + "/api/life/reminders";
  const headers = { "X-Hiyori": "1" };
  const endpoint = "https://fcm.googleapis.com/fcm/send/test-" + randomUUID();
  const fixture = {
    timeZone: "Asia/Kolkata",
    endpoint,
    keys: {
      p256dh: generateVAPIDKeys().publicKey,
      auth: randomBytes(16).toString("base64url"),
    },
  };
  try {
    assert.equal(
      (
        await request.put(apiURL, {
          headers,
          data: { ...fixture, endpoint: "https://example.invalid/not-push" },
        })
      ).status(),
      400,
    );
    assert.equal(
      (await request.put(apiURL, { headers, data: fixture })).status(),
      204,
    );
    const result = await (await request.get(apiURL)).json();
    assert.ok(result.publicKey);
    assert.equal(result.devices[0].p256dh, fixture.keys.p256dh);
  } finally {
    await request.delete(apiURL, { headers, data: { endpoint } });
  }
  assert.equal((await (await request.get(apiURL)).json()).devices.length, 0);
  console.log(
    "PASS service worker registration, provider validation and reminder opt-in/out API (test subscription)",
  );
  const past = new Date(day.date + "T12:00Z");
  past.setUTCDate(past.getUTCDate() - 2);
  const earlier = past.toISOString().slice(0, 10);
  assert.equal(
    (
      await request.put(url + "/api/life/day", {
        headers,
        data: { ...day, date: earlier },
      })
    ).status(),
    204,
  );
  await page.reload({ waitUntil: "networkidle" });
  await button("Log yesterday").click();
  await button("6").click();
  await button("Save entry").click();
  await button("Log yesterday").waitFor({ state: "hidden" });
  const saved = await getData();
  assert.equal(saved.days.length, 3);
  for (const extra of saved.days.filter((d) => d.date !== day.date)) {
    assert.equal(
      (
        await request.delete(url + "/api/life/day/" + extra.date, { headers })
      ).status(),
      204,
    );
  }
  console.log("PASS missed-day prompt and backfill");
  await button("Edit today").click();
  assert.equal(await button("Auto").getAttribute("aria-pressed"), "true");
  await button("9").click();
  assert.equal(await button("Manual").getAttribute("aria-pressed"), "true");
  await button("Save entry").click();
  await page.locator("dialog").waitFor({ state: "hidden" });
  const edited = (await getData()).days[0];
  assert.equal(edited.score, 9);
  assert.equal(edited.autoRated, false);
  await button("Insights").click();
  await button("Share").click();
  await button("Create link").click();
  await page.getByLabel("Share link").waitFor();
  const link = await page.getByLabel("Share link").inputValue();
  const publicUrl =
    url + "/api/life/shared/" + new URL(link).searchParams.get("share");
  const guest = await browser.newPage();
  const shared = await guest.request.get(publicUrl);
  assert.deepEqual(await shared.json(), {
    days: [{ date: day.date, score: 9 }],
  });
  await guest.goto(link, { waitUntil: "networkidle" });
  await guest.locator(".heat").waitFor();
  await guest.close();
  await button("Revoke link").click();
  await button("Create link").waitFor();
  assert.equal((await request.get(publicUrl)).status(), 404);
  console.log("PASS rating update, public scores only, revoked link -> 404");
  await button("Close").click();
  await signOut();
  console.log("PASS logout, protected GET -> 401");
  await openLogin();
  await credentials();
  await page
    .locator("dialog")
    .getByRole("button", { name: "Log in", exact: true })
    .click();
  await button("Edit today").waitFor();
  assert.equal((await getData()).days[0].notes, text);
  console.log("PASS sign-in restores saved journal");
  await button("Edit today").click();
  assert.equal(await button("Manual").getAttribute("aria-pressed"), "true");
  assert.equal(await button("9").getAttribute("aria-pressed"), "true");
  console.log("PASS manual override survived sign-out and sign-in");
  await button("Delete").click();
  await button("Confirm delete").click();
  await button("Log today").waitFor();
  await button("Habits").click();
  page.once("dialog", (d) => d.accept());
  await button("Remove Walk").click();
  await page.getByText("Add your first habit").waitFor();
  assert.deepEqual(await getData(), { days: [], habits: [], token: null });
  await signOut();
  console.log("PASS deleted test data and signed out");
} catch (e) {
  console.log(
    "Visible errors:",
    await page.getByRole("alert").allTextContents(),
  );
  await page.screenshot({ path: ".test-output/error.png" });
  throw e;
} finally {
  await browser.close();
}
