import assert from "node:assert/strict";
import { chromium } from "playwright";
import { BASE_URL, launchOptions, scattoDiagnostico } from "./smoke-env.mjs";

const id = "campaign-local";
const clip = { type: "rect", name: "clip", width: 900, height: 900, left: 0, top: 0, fill: "white", selectable: false, hasControls: false };
const design = JSON.stringify({ version: "5.3.0", objects: [clip, { type: "textbox", objectId: "price", text: "{{name}}: €{{price}}", styles: [], left: 100, top: 300, width: 700, fontFamily: "Arial", fontSize: 64, fill: "black", editable: true, selectable: true, hasControls: true }] });
let project = { id, name: "Campaign test", json: JSON.stringify({ v: 2, activePageId: "template", pages: [{ id: "template", name: "Template", json: design }] }), width: 900, height: 900, userId: "local", updatedAt: "2026-09-06T00:00:00.000Z" };
const browser = await chromium.launch(launchOptions);
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
await page.addInitScript(() => {
  localStorage.setItem("immaginia.lang", "en");
  localStorage.setItem("immaginia.onboarding.v1", "1");
  localStorage.setItem("imm-rail-prefs", JSON.stringify({ bulk: true }));
});
await page.route("**/api/**", async (route) => {
  const request = route.request();
  const url = new URL(request.url());
  const json = (body) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  if (url.pathname === `/api/projects/${id}`) {
    if (request.method() === "PATCH") project = { ...project, ...request.postDataJSON(), updatedAt: new Date(Date.parse(project.updatedAt) + 1).toISOString() };
    return json({ data: project });
  }
  if (url.pathname.endsWith("/ops")) return json({ data: { ops: [], cursore: 0, me: "local", presenti: [] } });
  if (url.pathname === "/api/auth/session") return json({ user: { id: "local", name: "Test" }, expires: "2030-01-01T00:00:00Z" });
  return json({ data: [] });
});
const upload = async (csv) => page.locator('[data-testid="bulk-file"]').setInputFiles({ name: "products.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
const open = async () => {
  await page.goto(`${BASE_URL}/editor/${id}`, { waitUntil: "domcontentloaded", timeout: 90000 });
  await page.waitForFunction(() => !!window.__ed?.campaignCreate, { timeout: 60000 });
  await page.locator('[data-testid="sidebar-bulk"]').click();
};
const pages = () => page.evaluate(() => window.__ed.getPages());
try {
  await open();
  await upload("id,name,price\nA,Pizza,8\nB,Pasta,10");
  await page.locator('[data-testid="campaign-create"]').click();
  await page.waitForFunction(() => window.__ed.getPages().length === 3);
  const originalText = JSON.parse((await pages())[0].json).objects.find((o) => o.objectId === "price");
  assert.equal(originalText.text, "{{name}}: €{{price}}");
  assert.equal(originalText.left, 100);
  assert.equal(originalText.top, 300);
  assert.equal(originalText.campaignBinding, undefined);
  console.log("PASS: creates linked pages without changing the template");

  await page.evaluate(() => window.__ed.switchPage(window.__ed.getPages()[1].id));
  await page.waitForFunction(() => window.__ed.canvas.getObjects().some((o) => o.text === "Pizza: €8"));
  await page.evaluate(() => window.__ed.campaignUndo());
  assert.equal((await pages()).length, 1);
  assert.equal(await page.evaluate(() => window.__ed.getActivePageId()), "template");
  assert.equal(await page.evaluate(() => window.__ed.canvas.getObjects().find((o) => o.objectId === "price").text), "{{name}}: €{{price}}");
  await page.locator('[data-testid="campaign-create"]').click();
  await page.waitForFunction(() => window.__ed.getPages().length === 3);
  console.log("PASS: undo after visiting a new page restores the original active page");

  await page.evaluate(async () => {
    const editor = window.__ed;
    editor.switchPage(editor.getPages().find((p) => p.name === "B").id);
  });
  await page.waitForFunction(() => window.__ed.canvas.getObjects().some((o) => o.text === "Pasta: €10"));
  await page.evaluate(() => {
    const editor = window.__ed;
    editor.canvas.getObjects().find((o) => o.type === "textbox").set({ text: "Custom offer" });
    editor.save();
  });
  await upload("price,id,name\n12,B,Pasta\n9,A,Pizza");
  await page.locator('[data-testid="campaign-compare"]').click();
  await page.locator('[data-testid="campaign-plan"]').waitFor();
  assert.match(await page.locator('[data-testid="campaign-plan"]').innerText(), /1 updates · 1 manual edits preserved/);
  const select = page.locator('[data-testid="campaign-plan"] select');
  const choices = await select.locator("option").evaluateAll((options) => options.map((o) => o.value));
  for (const choice of choices) {
    await select.selectOption(choice);
    await page.getByRole("img", { name: "Proposed", exact: true }).waitFor();
  }
  await page.locator('[data-testid="campaign-apply"]').click();
  await page.waitForFunction(() => window.__ed.getPages().some((p) => p.name === "A" && p.json.includes("Pizza: €9")));
  assert.equal(await page.evaluate(() => window.__ed.canvas.getObjects().find((o) => o.type === "textbox").text), "Custom offer");
  console.log("PASS: update by stable ID; custom content preserved");
  await page.locator('[data-testid="campaign-undo"]').click();
  await page.waitForFunction(() => window.__ed.getPages().some((p) => p.name === "A" && p.json.includes("Pizza: €8")));
  console.log("PASS: restores the previous campaign");

  await page.evaluate(async () => {
    const e = window.__ed;
    const source = (await e.campaignSources())[0];
    const plan = await e.campaignPlan({ headers: ["id", "name", "price"], rows: [["A", "Pizza", "9"], ["B", "Pasta", "12"]] }, source.group);
    e.canvas.getObjects().find((o) => o.type === "textbox").set({ left: 150 });
    e.save();
    try { await e.campaignApply(plan); throw new Error("stale preview accepted"); }
    catch (error) { if (error.message !== "campaign.stale") throw error; }
  });
  console.log("PASS: refuses a preview after another edit");
  await page.waitForTimeout(1800);
  await open();
  const sources = await page.evaluate(() => window.__ed.campaignSources());
  assert.equal(sources.length, 1);
  assert.equal(sources[0].keyColumn, "id");
  assert.deepEqual(errors, []);
  await scattoDiagnostico(page, { path: process.env.IMMAGINIA_E2E_ARTIFACTS ? `${process.env.IMMAGINIA_E2E_ARTIFACTS}/campaign-updates.png` : undefined });
  console.log("PASS: source survives reopening; no page errors");
} finally { await browser.close(); }
