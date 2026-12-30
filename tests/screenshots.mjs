import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const destination = "docs/screenshots";
mkdirSync(destination, { recursive: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 960 },
  });
  await page.goto("http://localhost:3000", {
    waitUntil: "networkidle",
    timeout: 60000,
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const capture = async (file) => {
    if (process.argv[2] && file !== process.argv[2]) return;
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1200);
    await page.screenshot({
      path: destination + "/" + file + ".jpg",
      quality: 90,
    });
  };
  await button("Try demo").waitFor();
  await capture("home");
  await button("Try demo").click();
  await button("Log today").waitFor();
  await page.setViewportSize({ width: 1440, height: 1300 });
  await capture("overview");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: "networkidle" });
  await button("Log today").click();
  await page
    .locator("textarea")
    .fill(
      "Read outside before work, then took the long way home. I felt happy watching the sunset from the bridge.",
    );
  await page.locator("[name=sleep]").fill("7.5");
  await page.locator("[name=focus]").fill("90");
  await page.locator("[name=movement]").fill("40");
  await page.locator("[name=movement]").blur();
  await capture("journal");
  await button("Save entry").click();
  await button("Habits").click();
  await capture("habits");
  await button("Toggle theme").click();
  await button("Insights").click();
  await page.locator(".trend").first().getByText("7D").click();
  await capture("insights");
  console.log("Saved demo screenshots in " + destination);
} finally {
  await browser.close();
}
