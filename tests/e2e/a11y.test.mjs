// Accessibility: axe-core (WCAG 2.1 A/AA rules) on the planner and the three desks. Run `npm run serve` first.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const PAGES = process.env.CB_ENV === "prod"
  ? ["https://creditbridge-planner.pages.dev/", "https://aldermoor-transfer-desk.pages.dev/", "https://brightwater-transfer-desk.pages.dev/", "https://larchfield-transfer-desk.pages.dev/"]
  : ["http://127.0.0.1:8080/", "http://localhost:8081/", "http://[::1]:8082/", "http://localhost:8083/"];
let browser;
test.before(async () => { browser = await chromium.launch().catch(() => chromium.launch({ channel: "chrome" })); });
test.after(async () => { await browser?.close(); });

for (const url of [...PAGES, `${PAGES[0]}#recorded`]) {
  test(`no WCAG A/AA violations on ${url}`, async () => {
    const page = await browser.newPage();
    await page.goto(url, { waitUntil: "networkidle" });
    if (url === PAGES[0]) await page.click("#load-sample");
    if (url.endsWith("#recorded")) { await page.click("#hero-recorded"); await page.locator(".matrix").waitFor(); await page.waitForTimeout(1500); }
    await page.addScriptTag({ content: axeSource });
    const res = await page.evaluate(() => window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] }));
    const v = res.violations.map((x) => `${x.id} (${x.impact}): ${x.nodes.length}× e.g. ${x.nodes[0].target.join(" ")}`);
    await page.close();
    assert.deepEqual(v, []);
  });
}
