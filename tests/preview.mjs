import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
mkdirSync(".test-output", { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 960 },
  });
  page.on("pageerror", (e) => console.log(e.message.slice(0, 300)));
  page.on("console", (e) => {
    if (e.type() === "error") console.log(e.text().slice(0, 300));
  });
  await page.goto("http://localhost:3000", {
    waitUntil: "networkidle",
    timeout: 60000,
  });
  for (const [width, height] of [
    [1440, 960],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForTimeout(1250);
    const src = await page
      .locator(".scenery .visible img")
      .evaluate((img) => img.currentSrc);
    assert.ok(
      src.endsWith(
        width / height <= 0.75 ? "/dusk-portrait.webp" : "/dusk-hd.webp",
      ),
    );
    assert.equal(await page.locator(".stats").count(), 0);
    await page.screenshot({ path: ".test-output/" + width + ".png" });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
    console.log("PASS landing fits", width, "x", height);
  }
  const button = (name) => page.getByRole("button", { name, exact: true });
  await button("Open meadow").click();
  await button("Midnight desk").click();
  await button("Golden hour").click();
  await button("Menu").click();
  await page.getByText("How it works", { exact: true }).first().click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: ".test-output/walkthrough.png" });
  await page.getByRole("link", { name: "Back to top ↑" }).click();
  await page.waitForTimeout(1100);
  await button("Start journaling").first().click();
  await page.locator("input[name=name]").waitFor();
  await button("Close").click();
  await button("Log in").click();
  await page.getByText("Welcome back").waitFor();
  await button("Close").click();
  await button("Pause animation").click();
  await button("Try demo").click();
  await button("Play animation").waitFor();
  await page.screenshot({ path: ".test-output/demo.png" });
  console.log(
    "PASS scenes, mobile menu, walkthrough, signup, login, animation, demo",
  );
  await button("Toggle theme").click();
  await button("Log today").click();
  const pressed = async (name) =>
    assert.equal(await button(name).getAttribute("aria-pressed"), "true");
  const draft = page.locator("textarea");
  await pressed("Auto");
  await draft.fill("Amazing day, I felt happy and grateful!");
  await pressed("10");
  await draft.fill("Awful day. Stressed and exhausted.");
  await pressed("1");
  await page.screenshot({ path: ".test-output/ratings.png" });
  await button("7").click();
  await pressed("Manual");
  await draft.fill("Testing mobile demo journal");
  await pressed("7");
  await button("Auto").click();
  await pressed("5");
  await button("Manual").click();
  await pressed("7");
  console.log(
    "PASS mobile live ratings, manual override and switching back to Auto",
  );
  await button("Save entry").click();
  await button("Edit today").waitFor();
  await button("Journal").click();
  await page.getByPlaceholder("Search entries").fill("Testing mobile");
  assert.equal(await page.locator(".journalRow").count(), 1);
  await button("Insights").click();
  await page.locator(".trend").first().getByText("7D").click();
  await page.screenshot({ path: ".test-output/insights.png" });
  await button("Habits").click();
  await button("Previous week").click();
  await button("Next week").click();
  await button("Overview").click();
  await page.reload({ waitUntil: "networkidle" });
  await button("Edit today").waitFor();
  await button("Play animation").waitFor();
  assert.ok(await page.locator(".dark").count());
  console.log(
    "PASS mobile demo save, search, Insights, habit weeks, theme and motion settings",
  );
} finally {
  await browser.close();
}
