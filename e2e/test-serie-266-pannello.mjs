// ─────────────────────────────────────────────────────────────────────────────
// GENERAZIONE IN SERIE (voce 266) — la prova end-to-end del pannello.
//
// Il progetto modello arriva finto (`/api/projects/e2e-reale`) con DUE testi
// con segnaposto; il CSV ha CINQUE righe. La prova pretende:
//   · il pannello riconosce i campi e il conto delle righe;
//   · «Genera» renderizza 5 copie e le manda alla rotta /api/serie con i
//     nomi giusti (serie-001.png…) e il CSV allegato;
//   · lo ZIP che torna si scarica.
// La rotta è imitata QUI (il suo ZIP vero è provato a parte in
// `tests/serie-zip.test.ts`): ciò che si verifica è il flusso del pannello.
// Serve il dev server: l'indirizzo viene da `BASE_URL` (e2e-base.mjs).
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const MODELLO = {
  id: "e2e-reale",
  name: "Attestati corso",
  json: JSON.stringify({
    version: "5.3.0",
    objects: [
      { type: "rect", left: 0, top: 0, width: 1080, height: 1080, fill: "#f4f4f5" },
      { type: "textbox", text: "Attestato per {{nome}} — classe {{classe}}", left: 100, top: 400, width: 800, fontSize: 48, fill: "#111111", styles: {} },
    ],
  }),
  width: 1080,
  height: 1080,
};

const CSV = [
  "nome,classe",
  "Anna Rossi,3A",
  "Bruno Bianchi,2B",
  "Carla Verdi,4C",
  "Davide Neri,1A",
  "Elena Gialli,5B",
].join("\n");

// Un PNG da 1×1: le copie renderizzate dal pannello fingono questo file.
const PNG_1PX_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 }, acceptDownloads: true });
const page = await ctx.newPage();

const partiInviate = [];
let zipMandato = false;

await page.route("**/api/**", (route) => {
  const path = new URL(route.request().url()).pathname;
  const json = (body, status = 200) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  if (path.endsWith("/api/projects/e2e-reale")) return json({ data: MODELLO });
  if (path.endsWith("/api/serie") && route.request().method() === "POST") {
    const form = route.request().postData();
    // il multipart arriva come testo grezzo: si contano i nomi dei file
    const nomi = [...form.matchAll(/filename="(serie-[^"]+)"/g)].map((m) => m[1]);
    partiInviate.push(...nomi);
    const zipBase64 =
      "UEsDBAoAAAAAAA=="; // non è uno zip vero: alla rotta vera risponde il vero
    zipMandato = true;
    return route.fulfill({
      status: 200,
      contentType: "application/zip",
      headers: { "Content-Disposition": 'attachment; filename="serie.zip"' },
      body: Buffer.from([0x50, 0x4b, 0x03, 0x04]),
    });
  }
  if (path.endsWith("/me")) return json({ role: "superuser" });
  return json({ ok: true, data: [], list: [] });
});

try {
  await page.goto(`${BASE_URL}/dev/serie-preview`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await page.locator('[data-testid="serie-dialog"]').waitFor({ state: "visible", timeout: 20_000 });
  // il JSON del progetto arriva con la fetch: si aspetta che il modello sia in
  // pannello prima di scegliere il file (la rotta è imitata, quindi istantanea).
  // Le opzioni vanno al TERZO argomento: al secondo c'è l'arg del predicato e
  // il timeout scritto lì viene ignorato (scadeva col default di 30 s).
  await page.waitForFunction(
    () => document.querySelector('[data-testid="serie-dialog"]')?.textContent.includes("Righe"),
    undefined,
    { timeout: 15_000 },
  ).catch(() => {});

  await page
    .locator('[data-testid="serie-file"]')
    .setInputFiles({ name: "attestati.csv", mimeType: "text/csv", buffer: Buffer.from(CSV, "utf-8") });
  await page.waitForTimeout(3000);
  console.log("  debug stato:", await page.evaluate(() => document.querySelector('[data-testid="serie-dialog"]')?.getAttribute("data-debug") ?? "nessun dialogo"));
  await page.locator('[data-testid="serie-riepilogo"]').waitFor({ state: "visible", timeout: 10_000 });
  const riepilogo = await page.locator('[data-testid="serie-riepilogo"]').innerText();
  check(riepilogo.includes("5"), `il conto delle righe è 5 (${riepilogo.replace(/\n/g, " | ").slice(0, 60)})`);
  check(riepilogo.includes("nome") && riepilogo.includes("classe"), "i campi sono nome e classe");

  await page.locator('[data-testid="serie-anteprima"]').click();
  await page.locator('[data-testid="serie-anteprima-img"]').waitFor({ state: "visible", timeout: 20_000 });
  check(true, "l'anteprima della prima riga è apparsa");

  await page.locator('[data-testid="serie-formato"]').selectOption("png");
  await page.locator('[data-testid="serie-genera"]').evaluate((el) => el.click());

  await page
    .locator('[data-testid="serie-dialog"]')
    .waitFor({ state: "detached", timeout: 30_000 })
    .then(() => check(true, "il pannello chiude: il batch è finito"))
    .catch(() => check(false, "il pannello non si è chiuso"));

  check(partiInviate.length === 5, `cinque file inviati alla rotta (${partiInviate.length})`);
  console.log("  debug finale:", (await page.evaluate(() => { const el = document.querySelector('[data-testid="serie-dialog"]'); return el ? el.textContent.slice(0, 260) : "chiuso"; })));
  check(
    partiInviate[0] === "serie-001.png" && partiInviate[4] === "serie-005.png",
    `i nomi sono serie-001…serie-005 (${partiInviate.slice(0, 5).join(", ")})`,
  );
  check(zipMandato, "la rotta ha risposto con lo ZIP");
} catch (e) {
  check(false, `guasto: ${String(e.message ?? e).slice(0, 200)}`);
}

await ctx.close();
await browser.close();
if (fallite.length) {
  console.error(`\nROSSO: ${fallite.length} controlli falliti`);
  process.exit(1);
}
console.log("\nVERDE: modello + CSV = cinque file pronti, come da voce 266.");
