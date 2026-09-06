import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { BASE_URL, launchOptions, scattoDiagnostico } from "./smoke-env.mjs";
const token = "test-review-receipts-opaque-token";
const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
let revision = "a".repeat(64), decisions = [], requests = [];
const browser = await chromium.launch(launchOptions);
const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
const errors = []; page.on("pageerror", (e) => errors.push(e.message));
await page.addInitScript(() => localStorage.setItem("immaginia.lang", "en"));
await page.route("**/api/**", async (route) => {
  const request = route.request(), path = new URL(request.url()).pathname;
  const json = (body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  if (path === `/api/collaboration/review/${token}`) return json({ project: { id: "p", name: "Versioned review", width: 900, height: 900, thumbnailUrl: png, updatedAt: "2026-09-06T10:00:00Z" }, role: "approver", expiresAt: "2030-01-01T00:00:00Z", comments: [], versions: [], review: { status: decisions[0]?.revision === revision ? decisions[0].status : "in_review", revision, changedSinceDecision: !!decisions.length && decisions[0].revision !== revision, receipts: decisions } });
  if (path.endsWith("/status")) {
    const body = request.postDataJSON(); requests.push(body);
    if (body.revision !== revision) return json({ error: "review-changed" }, 409);
    decisions.unshift({ v: 1, id: "decision-1", projectId: "p", shareId: "share", revision, status: body.status, actorName: body.guestName, createdAt: "2026-09-06T10:01:00Z", scope: "displayed-preview", thumbnailUrl: png });
    return json({ data: decisions[0] });
  }
  return json({ data: [] });
});
try {
  await page.goto(`${BASE_URL}/review/${token}`, { waitUntil: "domcontentloaded", timeout: 90000 });
  await page.getByTestId("review-name").fill("Client");
  revision = "b".repeat(64);
  await page.getByTestId("review-approve").click();
  await page.getByText("The project has changed.", { exact: false }).waitFor();
  assert.equal(requests[0].revision, "a".repeat(64)); assert.equal(decisions.length, 0);
  await page.getByTestId("review-approve").click();
  await page.waitForFunction(() => document.querySelector('[data-testid="review-receipts"]')?.textContent?.includes("Previous decisions"));
  assert.equal(decisions.length, 1); assert.equal(decisions[0].revision, "b".repeat(64));
  revision = "c".repeat(64);
  await page.getByRole("button", { name: "Refresh review", exact: true }).click();
  await page.getByText("The current version needs a new review.", { exact: false }).waitFor();
  await page.getByText("Previous decisions", { exact: false }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download decision receipt" }).click();
  const receipt = JSON.parse(await readFile(await (await download).path(), "utf8"));
  assert.equal(receipt.decisions[0].revision, "b".repeat(64)); assert.equal(receipt.projectRevision, "c".repeat(64));
  assert.equal(receipt.identity, "self-declared");
  assert.deepEqual(errors, []);
  if (process.env.IMMAGINIA_E2E_ARTIFACTS) await scattoDiagnostico(page, { path: `${process.env.IMMAGINIA_E2E_ARTIFACTS}/review-receipts.png` });
  console.log("PASS: stale approval refused; refreshed decision retained; later changes require new review");
} finally { await browser.close(); }
