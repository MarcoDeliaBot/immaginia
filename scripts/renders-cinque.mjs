// Rendering dei cinque modelli nati nel database (voce 233) nell'editor VERO,
// via /demo e window.__ed — stessa macchina di renders-seed.mjs e
// renders-ristorazione.mjs. Per ognuno: loadJson (normalizzazione vera),
// attesa che sulla tela ci siano GLI oggetti del nostro json (non «qualcosa»:
// il demo monta il suo progetto di partenza, e l'ultimo che scrive vince),
// ritaglio del canvas renderizzato -> public/templates/<slug>.jpg.
//
// Il render è insieme la miniatura e la PROVA che le coordinate esistono
// davvero: queste cinque tele arrivano dall'export della tabella `project` di
// produzione, e nessuno su questa macchina le aveva mai viste rendere.
// Le tele vengono caricate intere: in particolare Storia · Saldi -40% deve
// conservare l'oggetto foto della voce 258. Il marker viene verificato prima
// del render, così una regressione non può produrre una miniatura senza foto.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "../e2e/e2e-base.mjs";

const TEMPLATES = [
  { slug: "storia-saldi-40", file: "src/features/editor/data/templates/storia-saldi-40.json" },
  { slug: "volantino-grande-apertura", file: "src/features/editor/data/templates/volantino-grande-apertura.json" },
  { slug: "slide-pitch-16-9", file: "src/features/editor/data/templates/slide-pitch-16-9.json" },
  { slug: "copertina-podcast", file: "src/features/editor/data/templates/copertina-podcast.json" },
  { slug: "menu-del-giorno-a4", file: "src/features/editor/data/templates/menu-del-giorno-a4.json" },
];

const esegui = async () => {
  mkdirSync("public/templates", { recursive: true });
  mkdirSync("/tmp/cinque-ispezione", { recursive: true });
  const browser = await chromium.launch(launchOptions);
  const esiti = [];
  for (const t of TEMPLATES) {
    const json = readFileSync(t.file, "utf-8");
    if (
      t.slug === "storia-saldi-40" &&
      !json.includes("obj_foto258-storia-saldi-40")
    ) {
      throw new Error("Storia · Saldi -40% ha perso la foto della voce 258");
    }
    const attesi = JSON.parse(json).objects.length;
    let esito = null;
    // due tentativi con una pagina nuova: il dev server sotto carico può
    // cadere a metà (successo a renders-seed: 7 fatte, poi CONNECTION_REFUSED)
    for (let tentativo = 1; tentativo <= 2 && !esito; tentativo++) {
      const page = await browser.newPage({ viewport: { width: 2100, height: 1500 } });
      try {
        await page.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
        await page.waitForSelector('[data-testid="navbar-export"]', { timeout: 60_000 });
        await page.evaluate(async (j) => {
          await window.__ed.loadJson(j);
        }, json);
        await page.evaluate(() => document.fonts.ready);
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
        // Formula fissata in renders-ristorazione.mjs, copiata da lì.
        const ritaglio = (L) =>
          page.evaluate((larghezza) => {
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
          }, L);
        const shot = Buffer.from((await ritaglio(506)).split(",")[1], "base64");
        writeFileSync(`public/templates/${t.slug}.jpg`, shot);
        writeFileSync(`/tmp/cinque-ispezione/${t.slug}.jpg`, shot);
        writeFileSync(
          `/tmp/cinque-ispezione/${t.slug}-intero.jpg`,
          Buffer.from((await ritaglio(1080)).split(",")[1], "base64"),
        );
        esito = { slug: t.slug, attesi, ...conta, byte: shot.length };
      } catch (errore) {
        if (tentativo === 2) {
          esito = { slug: t.slug, errore: String(errore).slice(0, 300) };
        }
      } finally {
        await page.close();
      }
    }
    esiti.push(esito);
  }
  await browser.close();
  let falliti = 0;
  for (const e of esiti) {
    // sotto gli oggetti attesi o sotto i 5 KB non è un modello renderizzato:
    // è un foglio vuoto col vestito buono, e deve fallire qui
    const male =
      e.errore || typeof e.oggetti !== "number" || e.oggetti !== e.attesi || (e.byte ?? 0) < 5000;
    if (male) {
      falliti++;
      console.error(`RENDER ${e.slug}: PROBLEMA ${JSON.stringify(e)}`);
    } else {
      console.log(
        `RENDER ${e.slug}: ok, ${e.oggetti}/${e.attesi} oggetti (${e.testi} testi), miniatura ${e.byte} byte`,
      );
    }
  }
  process.exit(falliti > 0 ? 1 : 0);
};

await esegui();
