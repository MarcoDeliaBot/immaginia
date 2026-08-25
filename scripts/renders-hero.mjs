// Rendering dei tre hero (voce 15) nell'editor vero, via /demo e window.__ed.
// Per ognuno: loadJson (normalizzazione vera), attesa, conta oggetti, ritaglio
// del canvas renderizzato -> public/templates/<id>.png + copia ispezionabile.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { chromium } from "playwright";

import { BASE_URL } from "../e2e/e2e-base.mjs";

const TEMPLATES = [
  { id: "hero-lancio", file: "src/features/editor/data/templates/hero-lancio.json" },
  { id: "hero-conferenza", file: "src/features/editor/data/templates/hero-conferenza.json" },
  { id: "hero-studio", file: "src/features/editor/data/templates/hero-studio.json" },
];

const esegui = async () => {
  mkdirSync("public/templates", { recursive: true });
  mkdirSync("/tmp/hero-ispezione", { recursive: true });
  const browser = await chromium.launch();
  const esiti = [];
  for (const t of TEMPLATES) {
    const page = await browser.newPage({ viewport: { width: 2100, height: 1500 } });
    try {
      await page.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await page.waitForSelector('[data-testid="navbar-export"]', { timeout: 30_000 });
      const json = readFileSync(t.file, "utf-8");
      await page.evaluate(async (j) => {
        await window.__ed.loadJson(j);
      }, json);
      await page.waitForTimeout(1200);
      const oggetti = await page.evaluate(() => {
        const c = window.__ed?.canvas ?? window.__ed?.getCanvas?.();
        return c ? c.getObjects().length : -1;
      });
      // La miniatura è un ritaglio ESATTO della pagina dal render vero, alla
      // convenzione del catalogo (506x632 per un 1080x1350): niente bordi
      // dell'editor. Il confine della pagina è l'oggetto "clip" che ogni
      // template porta; toDataURL ritaglia da quello.
      // La miniatura e' un ritaglio ESATTO della pagina dal render vero, alla
      // convenzione del catalogo (960 di larghezza per un 1920x1080): niente
      // bordi dell'editor. Il confine della pagina e' l'oggetto "clip" che ogni
      // template porta.
      //
      // ⚠️ `toDataURL` vuole left/top/width/height in pixel della VISTA, cioe'
      // con viewportTransform e zoom gia' applicati — non nello spazio della
      // scena, dove vivono `clip.left` e `clip.top`. Passarli come stavano
      // valeva solo con zoom 1 e tela ferma: nell'editor vero la pagina e'
      // centrata e adattata alla finestra, e il ritaglio usciva spostato — una
      // fascia vuota da un lato e il contenuto tagliato dall'altro. Si vedeva
      // in catalogo, dove i tre hero mostravano un frammento storto invece del
      // loro design (trovato il 25/8 confrontandoli coi modelli ristorazione).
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
          multiplier: 960 / width,
        });
      });
      const shot = Buffer.from(dataUrl.split(",")[1], "base64");
      writeFileSync(`public/templates/${t.id}.png`, shot);
      esiti.push({ id: t.id, oggetti, byte: shot.length });
    } catch (errore) {
      esiti.push({ id: t.id, errore: String(errore).slice(0, 300) });
    } finally {
      await page.close();
    }
  }
  await browser.close();
  let falliti = 0;
  for (const e of esiti) {
    if (e.errore || typeof e.oggetti !== "number" || e.oggetti < 6 || (e.byte ?? 0) < 5000) {
      falliti++;
      console.error(`RENDER ${e.id}: PROBLEMA ${JSON.stringify(e)}`);
    } else {
      console.log(`RENDER ${e.id}: ok, ${e.oggetti} oggetti, miniatura ${e.byte} byte`);
    }
  }
  process.exit(falliti > 0 ? 1 : 0);
};

await esegui();
