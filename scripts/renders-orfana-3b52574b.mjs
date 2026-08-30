// Render della scheda reale 3b52574b nell'editor vero. Il backup conserva la
// riga esatta di produzione; qui si estrae la pagina senza riscriverla.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

import { chromium } from "playwright";

import { launchOptions } from "../e2e/e2e-base.mjs";

const ID = "3b52574b-17b1-4fb5-810e-f994f1ff5652";
const USCITA = "public/templates/progetto-senza-titolo-3b52574b.jpg";
const RENDER_BASE_URL = process.env.BASE_URL || "http://localhost:3107";
const backup = JSON.parse(
  readFileSync("docs/backup-template-3b52574b.json", "utf8"),
);
if (backup.row?.id !== ID) throw new Error("backup della riga sbagliata");

const busta = JSON.parse(backup.row.json);
if (busta.pages?.length !== 1) throw new Error("attesa una sola pagina");
const tela = JSON.parse(busta.pages[0].json);

const cammina = (oggetti) =>
  oggetti.flatMap((o) => [o, ...(Array.isArray(o.objects) ? cammina(o.objects) : [])]);
const oggettiBackup = cammina(tela.objects ?? []);
const fontiBackup = oggettiBackup
  .map((o) => o.src ?? o.fill?.source)
  .filter((x) => typeof x === "string");
if (oggettiBackup.length !== 12) {
  throw new Error(`il backup non contiene più 12 oggetti (${oggettiBackup.length})`);
}
if (!fontiBackup.some((x) => x.includes("images.unsplash.com/photo-1539634262233"))) {
  throw new Error("la fotografia Unsplash non è più nel contenuto");
}

mkdirSync("public/templates", { recursive: true });
const browser = await chromium.launch(launchOptions);
const page = await browser.newPage({ viewport: { width: 2100, height: 1500 } });
try {
  await page.goto(`${RENDER_BASE_URL}/demo`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await page.waitForSelector('[data-testid="navbar-export"]', { timeout: 60_000 });
  await page.evaluate(async (json) => window.__ed.loadJson(json), JSON.stringify(tela));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(
    (n) => {
      const c = window.__ed?.canvas ?? window.__ed?.getCanvas?.();
      return c?.getObjects().length === n;
    },
    tela.objects.length,
    { timeout: 20_000 },
  );
  await page.waitForFunction(() => {
    const c = window.__ed?.canvas ?? window.__ed?.getCanvas?.();
    const tutti = (xs) =>
      xs.flatMap((o) => [o, ...(Array.isArray(o._objects) ? tutti(o._objects) : [])]);
    return tutti(c?.getObjects() ?? []).some((o) => {
      const source = o.fill?.source;
      return source instanceof HTMLImageElement && source.complete && source.naturalWidth > 0;
    });
  }, null, { timeout: 30_000 });
  await page.waitForTimeout(1000);

  const prova = await page.evaluate(() => {
    const c = window.__ed?.canvas ?? window.__ed?.getCanvas?.();
    const tutti = (xs) =>
      xs.flatMap((o) => [o, ...(Array.isArray(o._objects) ? tutti(o._objects) : [])]);
    const oggetti = tutti(c.getObjects());
    return {
      topLevel: c.getObjects().length,
      totali: oggetti.length,
      fotoUnsplash: oggetti.some((o) => {
        const source = o.fill?.source;
        return source instanceof HTMLImageElement &&
          source.src.includes("images.unsplash.com/photo-1539634262233") &&
          source.naturalWidth > 0;
      }),
    };
  });
  if (prova.topLevel !== 6 || prova.totali !== 12 || !prova.fotoUnsplash) {
    throw new Error(`tela diversa dal backup: ${JSON.stringify(prova)}`);
  }

  const dataUrl = await page.evaluate((larghezza) => {
    const c = window.__ed?.canvas ?? window.__ed?.getCanvas?.();
    const clip = c.getObjects().find((o) => o.name === "clip");
    const zoom = c.getZoom();
    const vp = c.viewportTransform;
    const width = clip.getScaledWidth() * zoom;
    const height = clip.getScaledHeight() * zoom;
    return c.toDataURL({
      format: "jpeg",
      quality: 0.82,
      left: vp[4] + clip.left * zoom,
      top: vp[5] + clip.top * zoom,
      width,
      height,
      multiplier: larghezza / width,
    });
  }, 506);
  const jpeg = Buffer.from(dataUrl.split(",")[1], "base64");
  if (jpeg.length < 5000) throw new Error(`JPEG troppo piccola: ${jpeg.length} byte`);
  writeFileSync(USCITA, jpeg);
  console.log(
    `RENDER ${ID}: ok, 12/12 oggetti, foto Unsplash caricata, ${jpeg.length} byte`,
  );
} finally {
  await page.close();
  await browser.close();
}
