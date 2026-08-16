// Misura #4 (audit Work, corretta): undo/redo/riapertura RI-CONGELANO?
//
// Tutte e tre passano da `canvas.loadFromJSON`, che ri-vivifica le immagini →
// `setElement` → `applyFilters()` SINCRONO (fabric riga 21069). Qui si misura il
// buco piu' lungo fra due fotogrammi, con le correzioni chieste in revisione:
//   · un canvas NUOVO per ogni caso (niente cache che salta il ri-filtro);
//   · piu' ripetizioni, si tiene il MASSIMO;
//   · il monitor rAF resta vivo ALMENO due fotogrammi DOPO la callback di
//     loadFromJSON — cosi' lo stallo sincrono che cade appena dopo la callback
//     (o al primo render) viene registrato, non perso.
//
// ⚠️ MISURA diagnostica del comportamento intrinseco di Fabric al caricamento.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

const REPS = Number(process.env.REPS || 4);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const pg = await browser.newPage();
const j = (x) => (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(x) });
await pg.route("**/api/auth/session**", j({}));
await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 120_000 });
await pg.waitForFunction(() => Boolean(window.__fabric), undefined, { timeout: 90_000 });

for (const [W, H] of [[1600, 1200], [3200, 2400], [4000, 3000]]) {
  const max = await pg.evaluate(async ({ W, H, REPS }) => {
    const f = window.__fabric;

    // JSON di riferimento: un'immagine grande con un emboss (Convolute, CPU).
    const cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const x = cv.getContext("2d");
    x.fillStyle = "#888"; x.fillRect(0, 0, W, H);
    for (let i = 0; i < W; i += 17) { x.fillStyle = "rgba(0,0,0,.4)"; x.fillRect(i, 0, 7, H); }
    const dataURL = cv.toDataURL("image/png");

    const imgTmpl = await new Promise((ok) => f.Image.fromURL(dataURL, (im) => ok(im)));
    imgTmpl.filters = [new f.Image.filters.Convolute({ matrix: [1, 1, 1, 1, 0.7, -1, -1, -1, -1] })];
    imgTmpl.applyFilters();
    const tmpEl = document.createElement("canvas");
    const tmp = new f.Canvas(tmpEl, { width: 400, height: 300, renderOnAddRemove: false });
    imgTmpl.set({ left: 0, top: 0 });
    tmp.add(imgTmpl);
    const json = tmp.toJSON();
    tmp.dispose();

    let maxGap = 0;
    for (let r = 0; r < REPS; r++) {
      const el = document.createElement("canvas");
      const c = new f.Canvas(el, { width: 400, height: 300, renderOnAddRemove: false });
      const hb = { last: performance.now(), max: 0, running: true };
      const tick = () => {
        const now = performance.now();
        const gap = now - hb.last; hb.last = now;
        if (gap > hb.max) hb.max = gap;
        if (hb.running) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      await new Promise((rr) => setTimeout(rr, 150));
      hb.max = 0; hb.last = performance.now();

      await new Promise((done) => c.loadFromJSON(json, done));
      c.renderAll(); // il primo render dopo il load: e' qui che alcuni filtri mordono

      // Tieni il monitor vivo oltre la callback: due fotogrammi pieni.
      await new Promise((rr) => requestAnimationFrame(() => requestAnimationFrame(() => rr())));
      hb.running = false;
      if (hb.max > maxGap) maxGap = hb.max;
      c.dispose();
    }
    return Math.round(maxGap);
  }, { W, H, REPS });
  console.log(`  emboss ${`${W}x${H}`.padEnd(10)} loadFromJSON stallo max (${REPS} rip.) = ${String(max).padStart(5)} ms   (budget 150)`);
}

await browser.close();
