// ─────────────────────────────────────────────────────────────────────────────
// LE MINIATURE DELLA GRIGLIA DI MERCATO (voce 261) — renderizzate nell'editor
// VERO, stessa macchina di renders-seed.mjs: /demo, window.__ed, loadJson
// (normalizzazione vera), attesa dei font, ritaglio sull'oggetto «clip» in
// pixel della VISTA. Da qui escono JPEG a 506 px in public/templates/griglia/,
// che la semina (templates-semina.ts) cita come thumbnailUrl.
//
// Il render è insieme la miniatura e la PROVA che le coordinate del
// generatore esistono davvero: un ritaglio nero o quasi vuoto è un template
// che non renderizza, e qui fallisce invece di finire in produzione.
//
// Uso:
//   DATABASE_URL=... DB_LOCALE_FINTO=... npx next dev -p 3231   # un server
//   BASE_URL=http://localhost:3231 node --import file:///<tsx>/loader.mjs \
//     scripts/renders-griglia-mercato.mjs [--rifai]
// (già buone su disco si saltano; --rifai le rifà tutte)
import { existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "../e2e/e2e-base.mjs";

const esegui = async () => {
  // ⚠️ su Windows `import(percorso)` non esiste: serve l'URL file://
  const { GRIGLIA_MERCATO } = await import(
    pathToFileURL(
      fileURLToPath(new URL("../src/lib/griglia-mercato.ts", import.meta.url)),
    ).href
  );
  const RIFAI = process.argv.includes("--rifai");
  const giaBuona = (id) => {
    const f = `public/templates/griglia/${id}.jpg`;
    return existsSync(f) && statSync(f).size >= 4000;
  };

  mkdirSync("public/templates/griglia", { recursive: true });
  const browser = await chromium.launch(launchOptions);
  const esiti = [];
  for (const t of GRIGLIA_MERCATO) {
    if (!RIFAI && giaBuona(t.id)) {
      esiti.push({ id: t.id, saltata: true });
      continue;
    }
    const attesi = JSON.parse(t.json).objects.length;
    let esito = null;
    for (let tentativo = 1; tentativo <= 2 && !esito; tentativo++) {
      const page = await browser.newPage({ viewport: { width: 2100, height: 1500 } });
      try {
        await page.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
        await page.waitForSelector('[data-testid="navbar-export"]', { timeout: 60_000 });
        await page.evaluate(async (j) => {
          await window.__ed.loadJson(j);
        }, t.json);
        await page.evaluate(() => document.fonts.ready);
        // la tela del demo deve aver finito il suo caricamento: conta i
        // NOSTRI oggetti, non «qualcosa»
        await page.waitForFunction(
          (n) => {
            const c = window.__ed?.canvas ?? window.__ed?.getCanvas?.();
            return c && c.getObjects().length === n;
          },
          attesi,
          { timeout: 20_000 },
        );
        await page.waitForTimeout(1200);
        const dataUrl = await page.evaluate((L) => {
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
            multiplier: L / width,
          });
        }, 506);
        const shot = Buffer.from(dataUrl.split(",")[1], "base64");
        writeFileSync(`public/templates/griglia/${t.id}.jpg`, shot);
        const conta = await page.evaluate(() => {
          const c = window.__ed?.canvas ?? window.__ed?.getCanvas?.();
          const objs = c.getObjects();
          return {
            oggetti: objs.length,
            testi: objs.filter((o) => o.type === "textbox").length,
          };
        });
        esito = { id: t.id, ...conta, byte: shot.length };
      } catch (errore) {
        if (tentativo === 2) {
          esito = { id: t.id, errore: String(errore).slice(0, 300) };
        }
      } finally {
        await page.close();
      }
    }
    esiti.push(esito);
  }
  await browser.close();
  let falliti = 0;
  let saltate = 0;
  for (const e of esiti) {
    if (e.saltata) {
      saltate++;
      continue;
    }
    const male =
      e.errore || typeof e.oggetti !== "number" || e.oggetti < 4 || (e.byte ?? 0) < 4000;
    if (male) {
      falliti++;
      console.error(`RENDER ${e.id}: PROBLEMA ${JSON.stringify(e)}`);
    } else {
      console.log(`RENDER ${e.id}: ok (${e.oggetti} oggetti, ${e.byte} byte)`);
    }
  }
  console.log(
    `\nfine: ${esiti.length - falliti - saltate} rese, ${saltate} già buone, ${falliti} problemi`,
  );
  if (falliti > 0) process.exit(1);
};

esegui();
