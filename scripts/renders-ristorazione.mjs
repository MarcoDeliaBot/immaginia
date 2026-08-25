// Rendering dei tre modelli ristorazione (voce 227) nell'editor VERO, via /demo
// e window.__ed — stessa tecnica di renders-hero.mjs. Per ognuno: loadJson
// (normalizzazione vera), attesa dei font e della foto, conta oggetti, ritaglio
// del canvas renderizzato -> public/templates/<id>.jpg.
//
// Serve a due cose insieme: la miniatura e' un ritaglio del render vero (mai un
// disegno finto), e il render stesso e' la PROVA che le coordinate esistono
// davvero — un JSON scritto a mano ha coordinate che nessuno ha mai visto
// rendere, e il primo che lo apre trova il testo fuori dal foglio.
//
// ── PERCHE' LA FOTO VIENE INFILATA COME data: URI SOLO QUI ──────────────────
// Nel JSON versionato il `src` della foto e' un percorso della NOSTRA origine
// (`/templates/foto/...`), ed e' cosi' che deve restare: e' la lezione di
// davronov-car-sale, la cui foto stava su un host di terzi e non era
// affidabile. Ma questo script puo' girare contro un server che non ha ancora
// quel file (una copia di staging costruita prima), e un'immagine servita da
// un'altra origine senza CORS o sporca la tela — `toDataURL` esplode — o non
// carica affatto. Quindi il percorso viene risolto QUI, leggendo il file da
// `public/`, e infilato come data: URI nel solo JSON iniettato. Il file su
// disco non viene toccato. Che quel percorso esista davvero non e' affidato a
// questo script: lo fissa `tests/modelli-ristorazione.test.ts`, che controlla
// ogni `src` di ogni built-in.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { chromium } from "playwright";

import { BASE_URL } from "../e2e/e2e-base.mjs";

const TEMPLATES = [
  { id: "margherita-spiegata", file: "src/features/editor/data/templates/margherita-spiegata.json" },
  { id: "offerta-martedi", file: "src/features/editor/data/templates/offerta-martedi.json" },
  { id: "spaghetti-pomodoro", file: "src/features/editor/data/templates/spaghetti-pomodoro.json" },
];

const TIPO = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

const conFotoIncorporate = (testo) => {
  const doc = JSON.parse(testo);
  for (const o of doc.objects ?? []) {
    if (o.type !== "image" || typeof o.src !== "string" || !o.src.startsWith("/")) continue;
    const percorso = `public${o.src}`;
    if (!existsSync(percorso)) throw new Error(`foto assente su disco: ${percorso}`);
    const est = o.src.split(".").pop().toLowerCase();
    o.src = `data:${TIPO[est] ?? "image/jpeg"};base64,${readFileSync(percorso).toString("base64")}`;
    o.crossOrigin = null;
  }
  return JSON.stringify(doc);
};

const esegui = async () => {
  mkdirSync("public/templates", { recursive: true });
  mkdirSync("/tmp/ristorazione-ispezione", { recursive: true });
  const browser = await chromium.launch();
  const esiti = [];
  for (const t of TEMPLATES) {
    const page = await browser.newPage({ viewport: { width: 2100, height: 1500 } });
    try {
      await page.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await page.waitForSelector('[data-testid="navbar-export"]', { timeout: 60_000 });
      const json = conFotoIncorporate(readFileSync(t.file, "utf-8"));
      await page.evaluate(async (j) => {
        await window.__ed.loadJson(j);
      }, json);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(3000);
      const conta = await page.evaluate(() => {
        const c = window.__ed?.canvas ?? window.__ed?.getCanvas?.();
        if (!c) return { oggetti: -1, foto: -1, fotoPronte: -1, testi: -1, tondi: -1 };
        const objs = c.getObjects();
        const imgs = objs.filter((o) => o.type === "image");
        return {
          oggetti: objs.length,
          testi: objs.filter((o) => o.type === "textbox").length,
          foto: imgs.length,
          // un'immagine senza elemento caricato disegna il vuoto: e' il difetto
          // silenzioso da cui questa prova protegge
          fotoPronte: imgs.filter((o) => {
            const el = o.getElement?.();
            return !!el && (el.naturalWidth ?? el.width ?? 0) > 0;
          }).length,
          tondi: imgs.filter((o) => o.clipPath?.type === "circle").length,
        };
      });
      // ── IL RITAGLIO E' IN PIXEL DELLO SCHERMO, NON DEL FOGLIO ──────────────
      // `toDataURL` interpreta left/top/width/height nello spazio della VISTA
      // (viewportTransform gia' applicata), non in quello della scena. Passare
      // `clip.left`/`clip.top` cosi' come stanno vale solo se lo zoom e' 1 e la
      // tela non e' spostata: nell'editor vero la pagina e' centrata e adattata
      // alla finestra, quindi il ritaglio parte da un altro punto e il risultato
      // e' un foglio storto, con la fascia nera da un lato e il contenuto
      // tagliato dall'altro. Qui la posizione della pagina viene convertita in
      // pixel della vista prima di chiedere il ritaglio.
      const ritaglio = (larghezzaFinale) =>
        page.evaluate((L) => {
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
        }, larghezzaFinale);
      const shot = Buffer.from((await ritaglio(506)).split(",")[1], "base64");
      writeFileSync(`public/templates/${t.id}.jpg`, shot);
      writeFileSync(`/tmp/ristorazione-ispezione/${t.id}.jpg`, shot);
      writeFileSync(
        `/tmp/ristorazione-ispezione/${t.id}-intero.jpg`,
        Buffer.from((await ritaglio(1080)).split(",")[1], "base64"),
      );
      esiti.push({ id: t.id, ...conta, byte: shot.length });
    } catch (errore) {
      esiti.push({ id: t.id, errore: String(errore).slice(0, 300) });
    } finally {
      await page.close();
    }
  }
  await browser.close();
  let falliti = 0;
  for (const e of esiti) {
    const male =
      e.errore ||
      typeof e.oggetti !== "number" ||
      e.oggetti < 8 ||
      e.testi < 4 ||
      e.foto !== 1 ||
      e.fotoPronte !== e.foto ||
      (e.byte ?? 0) < 5000;
    if (male) {
      falliti++;
      console.error(`RENDER ${e.id}: PROBLEMA ${JSON.stringify(e)}`);
    } else {
      console.log(
        `RENDER ${e.id}: ok, ${e.oggetti} oggetti (${e.testi} testi, ${e.fotoPronte}/${e.foto} foto caricate, ${e.tondi} ritagli tondi), miniatura ${e.byte} byte`,
      );
    }
  }
  process.exit(falliti > 0 ? 1 : 0);
};

await esegui();
