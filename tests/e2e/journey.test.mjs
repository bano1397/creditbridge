// Browser end-to-end checks against the four local sites (run `npm run serve` first).
// No model is needed: these cover the deterministic page flows, privacy of the share preview,
// upload errors, the desk sites, and the published files' CORS headers.
import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";

const LIVE = process.env.CB_ENV === "prod";
const PLANNER = LIVE ? "https://creditbridge-planner.pages.dev/" : "http://127.0.0.1:8080/";
const DESKS = LIVE
  ? { aldermoor: "https://aldermoor-transfer-desk.pages.dev/", brightwater: "https://brightwater-transfer-desk.pages.dev/", larchfield: "https://larchfield-transfer-desk.pages.dev/" }
  : { aldermoor: "http://localhost:8081/", brightwater: "http://[::1]:8082/", larchfield: "http://localhost:8083/" };
const ART = new URL("./.artifacts/", import.meta.url).pathname;

let browser;
test.before(async () => { browser = await chromium.launch().catch(() => chromium.launch({ channel: "chrome" })); });
test.after(async () => { await browser?.close(); });

async function open(url, viewport = { width: 1280, height: 900 }) {
  const page = await browser.newPage({ viewport });
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(url, { waitUntil: "networkidle" });
  return { page, errors };
}

test("planner: sample transcript, desk choice and an identity-free share preview", async () => {
  const { page, errors } = await open(PLANNER);
  await page.click("#load-sample");
  await page.locator("#desk-cards input").first().waitFor();
  assert.equal(await page.locator("#desk-cards input").count(), 3);
  await page.locator("#transcript").filter({ hasText: "CS110" }).waitFor({ timeout: 5000 });
  const preview = await page.locator("#share-preview").innerText();
  assert.match(preview, /^Assess transfer from WMC: ENG101 A-/);
  for (const s of ["Demo Student", "WMC-000000", "2005-01-01"]) assert.ok(!preview.includes(s), `preview leaks ${s}`);
  await page.screenshot({ path: `${ART}planner-desktop.png`, fullPage: true });
  assert.deepEqual(errors, []);
  await page.close();
});

test("planner: a bad upload shows an error and keeps the page usable", async () => {
  const { page, errors } = await open(PLANNER);
  await page.setInputFiles("#upload", { name: "bad.json", mimeType: "application/json", buffer: Buffer.from('{"courses":[{"code":"<b>x</b>","grade":"Z","credits":3}]}') });
  await page.locator("#upload-error").filter({ hasText: /./ }).waitFor({ timeout: 5000 });
  assert.ok((await page.locator("#upload-error").innerText()).length > 0);
  assert.equal(await page.locator("#transcript b").count(), 0, "HTML from the file must not render");
  assert.deepEqual(errors, []);
  await page.close();
});

test("planner: mobile layout has no horizontal overflow", async () => {
  const { page } = await open(PLANNER, { width: 375, height: 812 });
  await page.click("#load-sample");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(overflow <= 1, `overflow ${overflow}px`);
  await page.screenshot({ path: `${ART}planner-mobile.png`, fullPage: true });
  await page.close();
});

for (const [slug, url] of Object.entries(DESKS)) {
  test(`desk ${slug}: renders its policy and runs the course check locally`, async () => {
    const { page, errors } = await open(url);
    await page.locator("#rule-cards *").first().waitFor();
    assert.ok(await page.locator("#clauses *").count() > 0);
    await page.fill("#check-input", "CS110 A, PE105 A");
    await page.locator("#check-form").evaluate((f) => f.requestSubmit());
    await page.locator("#check-result").filter({ hasText: /CS110/ }).waitFor({ timeout: 5000 });
    assert.match(await page.locator("#network-url").innerText(), new RegExp(`${slug}_transfer_desk$`));
    await page.screenshot({ path: `${ART}desk-${slug}.png`, fullPage: true });
    assert.deepEqual(errors, []);
    await page.close();
  });
}

test("published agent files and policies carry CORS for other origins", async () => {
  const checks = [
    `${DESKS.aldermoor}agent-manifest.json`, `${DESKS.aldermoor}aldermoor_transfer_desk.network.json`,
    `${DESKS.aldermoor}policy.json`, `${PLANNER}agent-manifest.json`, `${PLANNER}links.json`,
  ];
  for (const u of checks) {
    const r = await fetch(u, { headers: { Origin: "https://example.org" } });
    assert.equal(r.status, 200, u);
    assert.equal(r.headers.get("access-control-allow-origin"), "*", u);
    assert.equal(r.headers.get("x-content-type-options"), "nosniff", u);
  }
});

test("results: recomputed assessments, ranking, disagreements and the evidence drawer", async () => {
  const { page, errors } = await open(PLANNER);
  await page.click("#load-sample");
  // Drive the same path the consent card takes, without a model: record consent, then recompute from each policy.json.
  await page.evaluate(async () => {
    const { App } = await import("/js/planner.js");
    const { DESKS } = await import("/js/desks.js");
    for (const d of DESKS) { App.page.recordConsent(new URL(d.origin).host, "allow"); App.page.status.set(d.slug, { state: "waiting", detail: "" }); }
    for (const d of DESKS) await App.page.recompute(d.slug);
  });
  await page.locator(".summary-card").nth(2).waitFor();
  const cards = await page.locator(".summary-card .big").allInnerTexts();
  assert.deepEqual(cards.sort(), ["30 credits", "45 credits", "57 credits"]);
  assert.match(await page.locator(".pathways li.best").innerText(), /Larchfield College 57 credits/);
  assert.ok(await page.locator(".disagreements details").count() > 0);
  await page.locator("tr", { has: page.locator("th", { hasText: "PHYS101" }) }).locator(".cell-btn").first().click();
  await page.locator("#evidence[open]").waitFor();
  const ev = await page.locator("#evidence-body").innerText();
  assert.match(ev, /PHYS101/);
  assert.match(ev, /ALD-3\.4/);
  await page.screenshot({ path: `${ART}evidence-drawer.png` });
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#evidence[open]").count(), 0);
  await page.locator("#results").screenshot({ path: `${ART}results.png` });
  assert.deepEqual(errors, []);
  await page.close();
});
