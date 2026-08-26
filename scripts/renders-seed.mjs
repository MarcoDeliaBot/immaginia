// ─────────────────────────────────────────────────────────────────────────────
// LE MINIATURE DEI 22 TEMPLATE DEL SEED (voce 191), RENDERIZZATE NELL'EDITOR
// VERO — stessa macchina di renders-ristorazione.mjs: /demo, window.__ed,
// loadJson (normalizzazione vera), attesa dei font, ritaglio sull'oggetto
// «clip» in pixel della VISTA.
//
// Perché: le miniature di questi 22 nel database di produzione sono
// `data:image/svg+xml,…` — un formato che le rotte di lettura rifiutano
// apposta (mai SVG servito dal nostro dominio), quindi in /modelli al loro
// posto c'è il rettangolo rotto. La strada scelta da Marco il 20/8: diventano
// immagini VERE, come i built-in che funzionano tutti. Da qui escono JPEG a
// 506 px versionati in public/templates/seed/, e la rotta di riparazione
// (`POST /api/templates/ripara-miniature-seed`) punta le righe del database
// su questi file.
//
// Il render è insieme la miniatura e la PROVA che le coordinate esistono
// davvero: un ritaglio nero o quasi vuoto è un modello che non renderizza, e
// qui fallisce invece di finire in produzione.
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from "node:fs";
import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "../e2e/e2e-base.mjs";

// Lo slug del file DEVE combaciare con quello calcolato dalla rotta di
// riparazione: stessa formula di `slugify` in features/templates/catalog.ts.
const slugify = (s) =>
  (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64) || "modello";

const SEED = JSON.parse(readFileSync("src/data/templates-seed.json", "utf-8"));

// Un giro può cadere a metà (il dev server sotto 22 render di fila muore di
// carico — successo al primo giro: 7 fatte, poi ERR_CONNECTION_REFUSED).
// Quindi: le miniature già buone su disco si saltano (con --rifai si rifanno
// tutte), e ogni modello ha due tentativi con una pagina nuova.
const RIFAI = process.argv.includes("--rifai");
const giaBuona = (slug) => {
  const f = `public/templates/seed/${slug}.jpg`;
  return existsSync(f) && statSync(f).size >= 5000;
};

const esegui = async () => {
  mkdirSync("public/templates/seed", { recursive: true });
  const browser = await chromium.launch(launchOptions);
  const esiti = [];
  for (const t of SEED) {
    const slug = slugify(t.name);
    if (!RIFAI && giaBuona(slug)) {
      esiti.push({ nome: t.name, slug, saltata: true });
      continue;
    }
    const attesi = JSON.parse(t.json).objects.length;
    let esito = null;
    for (let tentativo = 1; tentativo <= 2 && !esito; tentativo++) {
    const page = await browser.newPage({ viewport: { width: 2100, height: 1500 } });
    try {
      await page.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await page.waitForSelector('[data-testid="navbar-export"]', { timeout: 60_000 });
      await page.evaluate(async (j) => {
        await window.__ed.loadJson(j);
      }, t.json);
      await page.evaluate(() => document.fonts.ready);
      // Il demo monta il SUO progetto di partenza: se loadJson arriva mentre
      // quello sta ancora caricando, l'ultimo che scrive vince — al primo
      // giro «post-nuovo-arrivo» è uscito con 1 oggetto su 8. Qui si aspetta
      // che sulla tela ci siano gli oggetti del NOSTRO json, non «qualcosa».
      await page.waitForFunction(
        (n) => {
          const c = window.__ed?.canvas ?? window.__ed?.getCanvas?.();
          return c && c.getObjects().length === n;
        },
        attesi,
        { timeout: 20_000 },
      );
      await page.waitForTimeout(1500);
      const conta = await page.evaluate(() => {
        const c = window.__ed?.canvas ?? window.__ed?.getCanvas?.();
        if (!c) return { oggetti: -1, testi: -1 };
        const objs = c.getObjects();
        return {
          oggetti: objs.length,
          testi: objs.filter((o) => o.type === "textbox").length,
        };
      });
      // ── RITAGLIO IN PIXEL DELLO SCHERMO, NON DEL FOGLIO ──────────────────
      // `toDataURL` interpreta left/top/width/height nello spazio della VISTA
      // (viewportTransform già applicata): la posizione della pagina va
      // convertita col viewportTransform e lo zoom, o esce il foglio storto.
      // È la lezione fissata in renders-ristorazione.mjs, copiata da lì.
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
      writeFileSync(`public/templates/seed/${slug}.jpg`, shot);
      esito = { nome: t.name, slug, ...conta, byte: shot.length };
    } catch (errore) {
      if (tentativo === 2) {
        esito = { nome: t.name, slug, errore: String(errore).slice(0, 300) };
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
    // Sotto i 4 oggetti o sotto i 5 KB non è un modello renderizzato: è un
    // foglio vuoto col vestito buono, e deve fallire qui.
    const male =
      e.errore || typeof e.oggetti !== "number" || e.oggetti < 4 || (e.byte ?? 0) < 5000;
    if (male) {
      falliti++;
      console.error(`RENDER ${e.slug}: PROBLEMA ${JSON.stringify(e)}`);
    } else {
      console.log(
        `RENDER ${e.slug}: ok, ${e.oggetti} oggetti (${e.testi} testi), miniatura ${e.byte} byte`,
      );
    }
  }
  console.log(`totale: ${esiti.length}, saltate perche' gia' buone: ${saltate}, falliti: ${falliti}`);
  process.exit(falliti > 0 ? 1 : 0);
};

await esegui();
