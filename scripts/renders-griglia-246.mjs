// ─────────────────────────────────────────────────────────────────────────────
// IL RENDER-VERIFY DEI 20 TEMPLATE DELLA GRIGLIA (voce 246 §3, Fase 3) —
// la macchina di renders-seed.mjs: /demo, window.__ed, loadJson (normalizzazione
// vera), attesa dei font, ritaglio in pixel dell'oggetto «clip».
//
//   npx tsx scripts/renders-griglia-246.mjs   (server locale: BASE_URL)
//
// Fa due cose in un colpo solo: produce le MINIATURE vere
// (public/templates/griglia-*.png) ed è la PROVA che le coordinate del
// generatore esistono rendute — un ritaglio quasi vuoto o un oggetto fuori
// foglio fallisce qui invece di finire nel catalogo.
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from "node:fs";
import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "../e2e/e2e-base.mjs";

const RIFAI = process.argv.includes("--rifai");
const giaBuona = (id) => {
  const f = `public/templates/${id}.png`;
  return existsSync(f) && statSync(f).size >= 5000;
};

const SPECIFICHE = JSON.parse(
  readFileSync("scripts/griglia-246-specifiche.json", "utf8"),
);

const esegui = async () => {
  mkdirSync("public/templates", { recursive: true });
  const browser = await chromium.launch(launchOptions);
  let falliti = 0;
  for (const s of SPECIFICHE) {
    if (!RIFAI && giaBuona(s.id)) continue;
    const json = readFileSync(
      `src/features/editor/data/templates/${s.id}.json`,
      "utf8",
    );
    const attesi = JSON.parse(json).objects.length;
    let esito = null;
    for (let tentativo = 1; tentativo <= 2 && !esito; tentativo++) {
      const page = await browser.newPage({ viewport: { width: 2100, height: 1500 } });
      try {
        await page.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
        await page.waitForSelector('[data-testid="navbar-export"]', { timeout: 60_000 });
        await page.evaluate(async (j) => {
          // ⚠️ loadJson vuole la STRINGA JSON, non l'oggetto: la normalizzazione
          // fa lei il parse (stesso contratto del seed e dei built-in).
          await window.__ed.loadJson(j);
        }, json);
        await page.evaluate(() => document.fonts.ready);
        await page.waitForFunction(
          (n) => {
            const c = window.__ed?.canvas ?? window.__ed?.getCanvas?.();
            return c && c.getObjects().length >= n;
          },
          attesi,
          { timeout: 20_000 },
        );
        await page.waitForTimeout(1200);

        // ── LA PROVA GEOMETRICA: nessun oggetto fuori dal foglio ──
        const fuori = await page.evaluate(() => {
          const c = window.__ed?.canvas ?? window.__ed?.getCanvas?.();
          const clip = c.getObjects().find((o) => o.name === "clip");
          const bordi = { x: clip.left, y: clip.top, w: clip.getScaledWidth(), h: clip.getScaledHeight() };
          return c
            .getObjects()
            .filter((o) => o !== clip && o.visible !== false)
            .filter((o) => {
              const r = o.getBoundingRect();
              return (
                r.left < bordi.x - 1 ||
                r.top < bordi.y - 1 ||
                r.left + r.width > bordi.x + bordi.w + 1 ||
                r.top + r.height > bordi.y + bordi.h + 1
              );
            })
            .map((o) => o.type);
        });
        if (fuori.length > 0) {
          esito = { id: s.id, errore: `oggetti fuori foglio: ${fuori.join(",")}` };
          continue;
        }

        const dataUrl = await page.evaluate(() => {
          const c = window.__ed?.canvas ?? window.__ed?.getCanvas?.();
          const clip = c.getObjects().find((o) => o.name === "clip");
          const zoom = c.getZoom();
          const vp = c.viewportTransform;
          const width = clip.getScaledWidth() * zoom;
          const height = clip.getScaledHeight() * zoom;
          return c.toDataURL({
            format: "png",
            left: vp[4] + clip.left * zoom,
            top: vp[5] + clip.top * zoom,
            width,
            height,
            multiplier: 506 / width,
          });
        });
        const shot = Buffer.from(dataUrl.split(",")[1], "base64");
        writeFileSync(`public/templates/${s.id}.png`, shot);
        esito = { id: s.id, byte: shot.length };
      } catch (errore) {
        if (tentativo === 2) esito = { id: s.id, errore: String(errore).slice(0, 240) };
      } finally {
        await page.close();
      }
    }
    if (esito?.errore || (esito?.byte ?? 0) < 5000) {
      falliti += 1;
      console.error(`RENDER ${s.id}: PROBLEMA ${JSON.stringify(esito)}`);
    } else {
      console.log(`RENDER ${s.id}: ok, miniatura ${esito.byte} byte`);
    }
  }
  await browser.close();
  console.log(`falliti: ${falliti}`);
  process.exit(falliti > 0 ? 1 : 0);
};

await esegui();
