import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const url = "http://localhost:3000";
mkdirSync(".test-output", { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
    viewport: { width: 390, height: 844 },
  });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400)
      errors.push(r.status() + " " + new URL(r.url()).pathname);
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const shot = (name) =>
    page.screenshot({ path: ".test-output/" + name + ".png" });
  const sizes = [
    [320, 568],
    [360, 740],
    [430, 932],
    [844, 390],
    [768, 1024],
    [1024, 768],
    [1366, 768],
    [1920, 980],
    [390, 844],
  ];
  async function fits(label) {
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    assert.ok(overflow <= 1, label + " overflowed by " + overflow);
  }
  await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(250);
    await page.locator(".scenery .visible img").evaluate((img) => img.decode());
    await fits("Welcome " + width);
    const box = async (selector) => page.locator(selector).boundingBox();
    const text = await box(".welcomeCopy");
    const header = await box(".welcomeBar");
    const controls = await box(".sceneBar");
    if (text.y < header.height - 4)
      errors.push("Header and title overlap at " + width);
    if (controls.y + controls.height > height)
      errors.push("Scene buttons below screen " + width);
    if ([320, 844, 768, 1920].includes(width)) await shot("landing-" + width);
  }
  console.log(
    "Checked responsive hero and actions at " +
      sizes.map(([w, h]) => w + "x" + h).join(", "),
    errors,
  );
  const frame = () =>
    page.locator("canvas").evaluate((node) => node.toDataURL().slice(-9000));
  const before = await frame();
  await page.waitForTimeout(280);
  assert.notEqual(before, await frame());
  await button("Pause animation").tap();
  await page.waitForTimeout(300);
  const still = await frame();
  await page.waitForTimeout(300);
  assert.equal(still, await frame());
  await button("Play animation").tap();
  await page.waitForTimeout(400);
  assert.notEqual(still, await frame());
  console.log("PASS live canvas moves, pauses, resumes");
  await button("Menu").tap();
  await page.keyboard.press("Escape");
  assert.equal(await button("Menu").getAttribute("aria-expanded"), "false");
  await page.locator("summary").first().tap();
  await page.locator("details[open] p").waitFor();
  await page.getByRole("link", { name: "Back to top ↑" }).tap();
  await page.waitForTimeout(950);
  await button("Try demo").tap();
  await button("Log today").waitFor();
  await page.waitForTimeout(700);
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(100);
    await fits("Dashboard " + width);
  }
  await button("Month view").tap();
  await page.locator(".monthly").waitFor();
  await button("Previous month").tap();
  await button("Next month").tap();
  await page.locator(".monthly").scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await shot("month");
  await page.locator(".monthly .today").tap();
  await button("7").tap();
  await page.locator("textarea").fill("A good afternoon");
  for (const [width, height] of [
    [320, 568],
    [844, 390],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(300);
    const overflow = await page
      .locator("dialog")
      .evaluate((d) => d.scrollWidth - d.clientWidth);
    if (overflow >= 2) {
      errors.push("Dialog overflow " + width + " by " + overflow);
      console.log(
        await page
          .locator("dialog")
          .evaluate((d) => [
            d.getBoundingClientRect(),
            ...[...d.querySelectorAll("*")]
              .filter(
                (el) =>
                  el.getBoundingClientRect().right >
                  d.getBoundingClientRect().right,
              )
              .map((el) => [
                el.tagName,
                el.className,
                el.getBoundingClientRect().right,
                el.clientWidth,
              ]),
          ]),
      );
      await shot("entry-" + width);
    }
    if (width === 390) await shot("entry");
  }
  await button("Save entry").tap();
  await button("Edit today").waitFor();
  await button("Year view").tap();
  await button("Journal").tap();
  await page.getByPlaceholder("Search entries").fill("A good afternoon");
  assert.equal(await page.locator(".journalRow").count(), 1);
  await button("Habits").tap();
  await button("Add habit").tap();
  await page.locator("input[name=name]").fill("Practice Japanese");
  await page.locator("dialog").getByRole("button", { name: "Add habit" }).tap();
  const today = page
    .locator(".habit.full")
    .last()
    .locator(".days button")
    .last();
  await today.tap();
  assert.equal(await today.getAttribute("aria-pressed"), "true");
  await button("Insights").tap();
  await page.locator(".trend").first().getByText("90D").tap();
  await page.locator(".plot svg").first().tap();
  await page.locator(".trend").first().getByText("7D").tap();
  for (const name of ["Insights", "Habits", "Journal"]) {
    await button(name).tap();
    for (const [width, height] of [
      [320, 568],
      [844, 390],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(120);
      await fits(name + " " + width);
    }
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => localStorage.removeItem("motion"));
  await page.goto(url + "/", { waitUntil: "networkidle" });
  await button("Play animation").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "PASS touch calendar, small dialogs, save, search, habit creation and checks, chart range changes, reduced motion and no browser errors",
  );
} finally {
  await browser.close();
}
