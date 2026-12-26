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

for (const [id, target, text] of [["#hero-sample", "#transcript", "CS110"], ["#hero-recorded", "#results-body", "Brightwater"]]) {
  test(`slow connection: a click on ${id} before the code loads still works`, async () => {
    const page = await browser.newPage();
    let release;
    const held = new Promise((resolve) => { release = resolve; });
    await page.route("**/js/*.js", async (route) => { await held; await route.continue(); });
    await page.goto(PLANNER, { waitUntil: "commit" });
    await page.click(id);
    assert.equal(await page.locator(target).filter({ hasText: text }).count(), 0, "the code must not have run yet");
    release();
    await page.locator(target).filter({ hasText: text }).waitFor({ timeout: 15000 });
    await page.close();
  });
}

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
    await page.locator("#check-result").filter({ hasText: /from 2 courses/ }).waitFor({ timeout: 5000 });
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
  await page.locator("#results .bridge-row").nth(2).waitFor();
  const kept = await page.locator("#results .bridge-row").allInnerTexts();
  assert.match(kept[0], /Larchfield College\s+57\s+of 60/);
  assert.match(kept[1], /Brightwater Institute of Technology\s+45\s+of 60/);
  assert.match(kept[2], /Aldermoor University\s+30\s+of 60/);
  assert.match(await page.locator("#results h2").innerText(), /Larchfield keeps the most: 57 of your 60 credits/);
  assert.equal(await page.locator("#courses .chip").count(), 14);
  assert.equal(await page.locator(".matrix tbody tr").count(), 14, "the table starts with the disagreements");
  await page.click(".seg >> nth=1");
  assert.equal(await page.locator(".matrix tbody tr").count(), 20);
  await page.click('.chip[data-code="PHYS101"]');
  assert.match(await page.locator(".spotlight").innerText(), /ALD-3\.4/);
  await page.locator("tr", { has: page.locator("th", { hasText: "PHYS101" }) }).locator(".cell-btn").last().click(); // Aldermoor keeps the least, so it is the last column
  await page.locator("#evidence[open]").waitFor();
  const ev = await page.locator("#evidence-body").innerText();
  assert.match(ev, /Aldermoor University/);
  assert.match(ev, /PHYS101/);
  assert.match(ev, /ALD-3\.4/);
  await page.screenshot({ path: `${ART}evidence-drawer.png` });
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#evidence[open]").count(), 0);
  await page.locator("#results").screenshot({ path: `${ART}results.png` });
  assert.deepEqual(errors, []);
  await page.close();
});


test("recorded result: labelled, contacts no institution, and clears before a live run", async () => {
  const { page, errors } = await open(PLANNER);
  const asked = [];
  const hosts = Object.values(DESKS).map((u) => new URL(u).host);
  page.on("request", (r) => { if (hosts.includes(new URL(r.url()).host)) asked.push(r.url()); });
  await page.click("#hero-recorded");
  await page.locator("#results .bridge-row").nth(1).waitFor();
  assert.match(await page.locator("#results .recorded").innerText(), /Recorded on 22 December 2026/);
  const kept = await page.locator("#results .bridge-row").allInnerTexts();
  assert.match(kept[0], /45\s+of 60/); assert.match(kept[1], /30\s+of 60/);
  assert.match(await page.locator(".not-asked").innerText(), /Larchfield College Declined/);
  assert.deepEqual(asked, []);
  await page.getByRole("button", { name: "Run it live with the sample" }).click();
  await page.locator("#results .results-empty").waitFor();
  assert.equal(await page.locator("#courses").isHidden(), true);
  assert.match(await page.locator("#share-preview").innerText(), /^Assess transfer from WMC/);
  assert.deepEqual(errors, []);
  await page.close();
});

test("without an AI model, Ask explains what to do and contacts nobody", async () => {
  const { page, errors } = await open(PLANNER);
  await page.click("#hero-sample");
  await page.locator("#compare:enabled").click();
  await page.locator("#compare-hint").filter({ hasText: /connect an AI model/ }).waitFor();
  await page.getByRole("button", { name: "Open AI model settings" }).click();
  assert.equal(await page.locator("#agent-app details.ns-settings").evaluate((d) => d.open), true);
  assert.equal(await page.locator(".ns-consent").count(), 0);
  assert.deepEqual(errors, []);
  await page.close();
});

test("a failed university shows at once and can be asked again alone", async () => {
  const { page, errors } = await open(PLANNER);
  await page.click("#hero-sample");
  await page.locator("#compare:enabled").waitFor();
  // Stand in for the runtime: Larchfield fails first, the others answer only when released.
  await page.evaluate(async () => {
    const { App } = await import("/js/planner.js");
    window.calls = [];
    const held = new Promise((r) => { window.release = r; });
    App.needsKey = () => false;
    App.ask = async (desks) => {
      const first = window.calls.push(desks.map((d) => d.slug)) === 1;
      await Promise.all(desks.map(async (d) => {
        App.page.recordConsent(new URL(d.origin).host, "allow");
        if (first && d.slug === "larchfield") return App.page.setStatus(d.slug, "error", "The connection to this institution's site failed.");
        if (first) await held;
        await App.page.recompute(d.slug);
      }));
    };
  });
  await page.click("#compare");
  await page.locator('#progress [data-retry="larchfield"]').waitFor();
  assert.equal(await page.locator("#progress .track.asking").count(), 2, "the failure shows while the others are still working");
  assert.equal(await page.locator("#compare").isDisabled(), true);
  await page.evaluate(() => window.release());
  await page.locator("#results .bridge-row").nth(1).waitFor();
  await page.locator('#results [data-retry="larchfield"]').click();
  await page.locator("#results .bridge-row").nth(2).waitFor();
  assert.deepEqual(await page.evaluate(() => window.calls), [["aldermoor", "brightwater", "larchfield"], ["larchfield"]]);
  assert.match(await page.locator("#results h2").innerText(), /57 of your 60/);
  assert.equal(await page.locator("[data-retry]").count(), 0);
  assert.equal(await page.locator("#compare").isEnabled(), true);
  assert.deepEqual(errors, []);
  await page.close();
});

test("a CSV upload replaces the transcript", async () => {
  const { page } = await open(PLANNER);
  await page.setInputFiles("#upload", { name: "t.csv", mimeType: "text/csv", buffer: Buffer.from("code,title,credits,grade,term\nCS110,Intro,3,A,Fall 2025\nMATH151,Calculus,4,B,Fall 2025") });
  await page.locator(".sheet-summary").filter({ hasText: "2 courses, 7 credits" }).waitFor();
  assert.match(await page.locator("#share-preview").innerText(), /CS110 A, MATH151 B/);
  await page.close();
});

test("official review: the dialog must be confirmed, and declining runs nothing", async () => {
  const { page } = await open(PLANNER);
  await page.click("#hero-recorded");
  await page.locator("#results .bridge-row").first().waitFor();
  const ask = () => page.evaluate(async () => {
    const { AssistantMount } = await import("/site.js");
    window.__answer = undefined;
    AssistantMount.review([{ action: "request_official_review", origin: location.origin, effect: "irreversible", arguments: { institution: "Aldermoor University" } }]).then((a) => { window.__answer = a; });
  });
  for (const [name, expected] of [["Don't request", false], ["Request the review (demo)", true]]) {
    await ask();
    const dialog = page.locator("dialog.assistant-review");
    await dialog.waitFor();
    const text = await dialog.innerText();
    assert.match(text, /nothing is sent/i); assert.match(text, /CS295/);
    assert.equal(await page.evaluate(() => window.__answer), undefined, "nothing is decided before the click");
    await dialog.getByRole("button", { name }).click();
    await page.waitForFunction(() => window.__answer !== undefined);
    assert.equal(await page.evaluate(() => window.__answer), expected);
  }
  await page.close();
});

test("a clause link opens the university's policy at that clause", async () => {
  const { page } = await open(`${DESKS.aldermoor}#clause-ALD-3.4`);
  await page.locator("#clauses li.linked").filter({ hasText: /laboratory/i }).waitFor();
  await page.waitForTimeout(700);
  assert.equal(await page.locator("#clauses li.linked").evaluate((n) => { const r = n.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), true);
  await page.close();
});

for (const [name, width, height] of [["laptop", 1280, 720], ["tablet", 820, 1180], ["small phone", 360, 740]]) {
  test(`no sideways scrolling on a ${name}, on every site`, async () => {
    for (const url of [PLANNER, ...Object.values(DESKS)]) {
      const { page } = await open(url, { width, height });
      if (url === PLANNER) { await page.click("#hero-recorded"); await page.locator("#results .bridge-row").first().waitFor(); }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth) <= 1, `${url} at ${width}px`);
      await page.close();
    }
  });
}

test("Connect with OpenRouter uses the same free model as the network", async () => {
  const { page } = await open(PLANNER);
  await page.locator("#agent-app .ns-settings").waitFor({ state: "attached" });
  const { connect, site, network } = await page.evaluate(async () => ({
    connect: (await import("/runtime/openrouter-connect.js")).OpenRouterConnect.MODEL,
    site: (await import("/site.js")).AssistantMount.MODEL,
    network: JSON.stringify(await (await fetch("/creditbridge_planner.network.json")).json()),
  }));
  assert.equal(connect, site);
  assert.ok(network.includes(`"model_name":"${connect}"`), "the network default differs");
  assert.match(connect, /:free$/);
  await page.close();
});
