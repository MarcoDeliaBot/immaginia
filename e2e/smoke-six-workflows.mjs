import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import JSZip from "jszip";
import { encode } from "@auth/core/jwt";
import { BASE_URL, launchOptions, scattoDiagnostico } from "./smoke-env.mjs";

const browser = await chromium.launch(launchOptions);
const page = await browser.newPage({ viewport: { width: 1600, height: 1050 } });
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
await page.addInitScript(() => { localStorage.setItem("immaginia.lang", "en"); localStorage.setItem("immaginia.onboarding.v1", "1"); });
await page.route("**/api/**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(new URL(route.request().url()).pathname === "/api/auth/session" ? {} : { data: [] }) }));
const click = (id) => page.getByTestId(id).click();
const downloadBy = async (action) => { const event = page.waitForEvent("download"); await action(); return await event; };
try {
  await page.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90000 });
  await page.waitForFunction(() => !!window.__ed?.workflowSnapshot, { timeout: 60000 });
  const product = await page.evaluate(async () => {
    const c = document.createElement("canvas"); c.width = 250; c.height = 350;
    const x = c.getContext("2d"); x.fillStyle = "#bc2630"; x.fillRect(35, 50, 180, 275); x.fillStyle = "#fff"; x.font = "28px Arial"; x.fillText("PRODUCT", 48, 170);
    const image = await window.__ed.addImage(c.toDataURL());
    window.__ed.canvas.setActiveObject(image); window.__ed.save();
    return { src: image.getSrc(), id: image.objectId, width: image.width, height: image.height };
  });
  await click("workflow-open"); await click("photo-prepare");
  await page.getByTestId("workflow-preview").waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => { const dialog = document.querySelector('[role="dialog"]'); const rect = dialog?.getBoundingClientRect(); return !!rect && rect.left >= 0 && rect.right <= innerWidth; });
  assert.equal(await page.getByTestId("photo-prepare").evaluate((button) => { const r = button.getBoundingClientRect(); return button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }), true, "floating editor tools must not cover the dialog controls");
  if (process.env.IMMAGINIA_E2E_ARTIFACTS) await scattoDiagnostico(page, { path: `${process.env.IMMAGINIA_E2E_ARTIFACTS}/photo-workflow-mobile.png` });
  await page.setViewportSize({ width: 1600, height: 1050 });
  if (process.env.IMMAGINIA_E2E_ARTIFACTS) await scattoDiagnostico(page, { path: `${process.env.IMMAGINIA_E2E_ARTIFACTS}/photo-workflow.png` });
  await page.getByRole("checkbox").check(); await click("photo-apply");
  await page.waitForFunction(() => window.__ed.getPages().length === 2);
  const copied = await page.evaluate(() => JSON.parse(window.__ed.getPages()[1].json).objects.find((o) => o.type === "image"));
  assert.equal(copied.src, product.src); assert.equal(copied.width, product.width); assert.equal(copied.height, product.height);
  console.log("PASS: commercial photo copy preserves product pixels and dimensions");
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.evaluate(() => { window.__ed.addText("Original headline"); window.__ed.save(); });
  await click("workflow-open"); await click("workflow-ads");
  const headlines = page.getByLabel("Alternative headline", { exact: true });
  const hypotheses = page.getByLabel("What this variant tests", { exact: true });
  await headlines.nth(0).fill("Useful every day"); await hypotheses.nth(0).fill("Practical benefit");
  await headlines.nth(1).fill("Your new favourite"); await hypotheses.nth(1).fill("Emotional benefit");
  await click("ads-prepare"); await page.getByTestId("workflow-preview").waitFor();
  await page.getByRole("checkbox").check(); await click("ads-apply");
  await page.waitForFunction(() => window.__ed.getPages().length === 4);
  const pack = await downloadBy(() => click("ads-export"));
  const zip = await JSZip.loadAsync(await readFile(await pack.path()));
  const manifest = JSON.parse(await zip.file("manifest.json").async("string"));
  assert.equal(manifest.variants.length, 2);
  for (const variant of manifest.variants) {
    const bytes = await zip.file(variant.file).async("nodebuffer");
    assert.equal(createHash("sha256").update(bytes).digest("hex"), variant.sha256);
    assert.ok(variant.variantId.endsWith(variant.sha256.slice(0, 12)));
  }
  const csv = "variant_id,impressions,clicks,conversions,spend,currency,period_start,period_end\n" + manifest.variants.map((v) => `${v.variantId},1000,20,2,10,EUR,2026-09-01,2026-09-05`).join("\n");
  await page.getByLabel("Import actual results", { exact: false }).setInputFiles({ name: "results.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
  await page.getByRole("table").waitFor(); assert.match(await page.getByRole("table").innerText(), /2%/);
  console.log("PASS: exact exported assets have distinct hashes; actual results are attributed by asset ID");
  await click("workflow-study"); await click("study-read"); await click("study-prepare");
  await page.getByTestId("workflow-preview").waitFor();
  const text = await downloadBy(() => click("study-text"));
  const transcript = await readFile(await text.path(), "utf8");
  assert.match(transcript, /Original headline/); assert.match(transcript, /Useful every day/);
  const editable = await downloadBy(() => click("study-project"));
  assert.equal(JSON.parse(await readFile(await editable.path(), "utf8")).v, 2);
  await click("study-present"); await page.getByTestId("presenter-mode").waitFor();
  await page.keyboard.press("Escape");
  console.log("PASS: timed presentation exports editable pages and readable text; rehearsal opens");
  if (await page.getByRole("button", { name: "Close", exact: true }).isVisible()) await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.evaluate(() => { window.__ed.canvas.getObjects().find((o) => o.type === "textbox").set({ text: "Temporary edit" }); window.__ed.save(); });
  await click("navbar-file");
  const chooserEvent = page.waitForEvent("filechooser");
  await page.getByText("JSON", { exact: true }).click();
  await (await chooserEvent).setFiles({ name: "presentation.json", mimeType: "application/json", buffer: await readFile(await editable.path()) });
  await page.waitForFunction(() => window.__ed.canvas.getObjects().some((o) => o.text === "Original headline"));
  assert.equal((await page.evaluate(() => window.__ed.getPages())).length, 4);
  console.log("PASS: native file chooser reopens the downloaded editable presentation");
  const png = await downloadBy(() => page.evaluate(() => window.__ed.savePng("guest-result")));
  assert.match(png.suggestedFilename(), /guest-result\.png$/);
  assert.ok((await readFile(await png.path())).length > 1000);
  await page.evaluate(() => window.__ed.save());
  // The cloud-save action remains gated and offers registration with draft preservation.
  await page.keyboard.press("Control+s");
  await page.getByTestId("demo-registrazione-dialog").waitFor();
  await click("demo-registrati");
  await page.waitForURL(/sign-up/, { timeout: 30000 });
  const drafts = await page.evaluate(async () => {
    const db = await new Promise((resolve, reject) => { const r = indexedDB.open("immaginia-trial-drafts", 1); r.onsuccess = () => resolve(r.result); r.onerror = reject; });
    const rows = await new Promise((resolve, reject) => { const r = db.transaction("drafts").objectStore("drafts").getAll(); r.onsuccess = () => resolve(r.result); r.onerror = reject; });
    db.close(); return rows;
  });
  assert.equal(drafts.length, 1); assert.equal(JSON.parse(drafts[0].json).pages.length, 4); assert.match(drafts[0].json, /Original headline/);
  console.log("PASS: guest downloads a real PNG; registration preserves all pages in the browser");
  // Lo staging passa la propria chiave fittizia: il cookie deve usare quella
  // del server corrente, non soltanto quella del banco isolato dell'autore.
  const cookie = await encode({ token: { id: "local", sub: "local", name: "Local test" }, secret: process.env.AUTH_SECRET || "local-six-workflows-test-only", salt: "authjs.session-token", maxAge: 3600 });
  await page.context().addCookies([{ name: "authjs.session-token", value: cookie, url: BASE_URL, httpOnly: true }]);
  const saves = [];
  await page.route("**/api/**", (route) => {
    const request = route.request(), path = new URL(request.url()).pathname;
    const json = (body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (path === "/api/projects" && request.method() === "POST") {
      saves.push(request.postDataJSON());
      return saves.length === 1 ? json({ error: "temporarily-unavailable" }, 503) : json({ data: { id: "trial-restored" } });
    }
    if (path === "/api/projects/trial-restored") return json({ data: { ...drafts[0], id: "trial-restored", userId: "local", updatedAt: new Date().toISOString() } });
    if (path.endsWith("/ops")) return json({ data: { ops: [], cursore: 0, me: "local", presenti: [] } });
    if (path === "/api/auth/session") return json({ user: { id: "local", name: "Test" }, expires: "2030-01-01T00:00:00Z" });
    if (path === "/api/collaboration/projects/trial-local") return json({ project: { id: "trial-local", name: "Local test" }, links: [], comments: [], versions: [], review: { status: "draft", revision: "a".repeat(64), receipts: [] } });
    return json({ data: [] });
  });
  await page.goto(`${BASE_URL}/collaboration/trial-local`, { waitUntil: "domcontentloaded", timeout: 90000 });
  const banner = page.getByTestId("trial-draft-banner"); await banner.waitFor();
  await banner.getByRole("button", { name: "Save trial project to my account" }).click();
  await banner.getByRole("alert").waitFor();
  await banner.getByRole("button", { name: "Save trial project to my account" }).click();
  await page.waitForURL(/editor\/trial-restored/);
  await page.waitForFunction(() => window.__ed?.getPages().length === 4);
  await page.waitForFunction(() => window.__ed.canvas.getObjects().some((o) => o.text === "Original headline") && window.__ed.canvas.getObjects().some((o) => o.type === "image"));
  assert.equal(await page.evaluate(() => window.__ed.canvas.getObjects().find((o) => o.type === "image").getSrc()), product.src);
  assert.equal(saves.length, 2); assert.deepEqual(saves[0], saves[1]); assert.equal(saves[0].trialId, drafts[0].id);
  assert.match(saves[0].json, /Original headline/);
  console.log("PASS: account recovery keeps the draft on failure and restores all pages on retry");
  assert.deepEqual(errors, []);
  if (process.env.IMMAGINIA_E2E_ARTIFACTS) await scattoDiagnostico(page, { path: `${process.env.IMMAGINIA_E2E_ARTIFACTS}/six-workflows.png` });
} finally { await browser.close(); }
