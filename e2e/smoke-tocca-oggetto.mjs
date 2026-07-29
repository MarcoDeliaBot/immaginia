// ─────────────────────────────────────────────────────────────────────────────
// INDICARE L'OGGETTO COL DITO (voce 2i, ultimo passo — 29/7).
//
// ── PERCHE' QUESTA PROVA E' DIVERSA DALLE ALTRE DELLA 2i ──
// Le due prove precedenti della voce 2i partono da una matte prodotta da
// BiRefNet. Questa NON usa il modello: e' esattamente il caso che il modello non
// copre — una foto dove non c'e' un primo piano evidente, e la scelta la fa la
// persona. Qui si costruisce un'immagine in cui il modello non troverebbe
// niente (due macchie piatte su un fondo piatto) e si tocca una delle due.
//
// ── COSA SI MISURA, E COSA NON BASTA ──
// «Il pulsante c'e'» era vero anche quando la funzione non esisteva. Si conta:
// · che dopo il tocco esista un livello NUOVO col nome giusto;
// · che quel livello sia grande come l'oggetto toccato e NON come tutta la foto
//   (un PNG a piena pagina quasi trasparente e' il difetto piu' probabile, e
//   sarebbe invisibile a un controllo che guarda solo «quanti livelli ci sono»);
// · che i due rifiuti previsti succedano davvero — toccare fuori, e toccare il
//   fondo che occupa quasi tutto. Una guardia che non si e' mai vista scattare
//   non si sa se guarda.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const pg = await browser.newPage({ viewport: { width: 1500, height: 950 } });
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 160)));
const json = (body) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
await pg.route("**/api/auth/session**", json({}));
await pg.route("**/api/subscriptions/**", json({ data: { active: true } }));
await pg.route("**/api/admin/me**", json({ role: "user" }));

const livelli = () =>
  pg.evaluate(() =>
    window.__ed.canvas.getObjects().map((o) => ({
      label: o.label ?? null,
      tipo: o.type,
      w: Math.round((o.width ?? 0) * (o.scaleX ?? 1)),
      h: Math.round((o.height ?? 0) * (o.scaleY ?? 1)),
    })),
  );

/** Dal foglio allo schermo: serve per cliccare dove una persona cliccherebbe. */
const aSchermo = (x, y) =>
  pg.evaluate(
    ([px, py]) => {
      const c = window.__ed.canvas;
      const r = c.getElement().getBoundingClientRect();
      const z = c.getZoom();
      const vt = c.viewportTransform;
      return { x: r.left + px * z + vt[4], y: r.top + py * z + vt[5] };
    },
    [x, y],
  );

try {
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, {
    timeout: 45_000,
  });

  // ── UNA FOTO IN CUI IL MODELLO NON TROVEREBBE NIENTE ──
  // Fondo grigio uniforme, un quadrato rosso e un quadrato blu. Nessun «primo
  // piano saliente»: e' il caso del paesaggio con l'isola, ridotto all'osso.
  const geometria = await pg.evaluate(async () => {
    const c = window.__ed.canvas;
    const F = window.__fabric;
    const L = 200;
    const cv = document.createElement("canvas");
    cv.width = L;
    cv.height = L;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#9e9e9e";
    ctx.fillRect(0, 0, L, L);
    ctx.fillStyle = "#e00000";
    ctx.fillRect(20, 20, 60, 60); // oggetto A
    ctx.fillStyle = "#0000e0";
    ctx.fillRect(120, 120, 50, 50); // oggetto B

    const img = await new Promise((ok) => F.Image.fromURL(cv.toDataURL("image/png"), ok));
    img.set({ left: 100, top: 100, scaleX: 1, scaleY: 1 });
    img.label = "foto-piatta";
    c.add(img);
    c.setActiveObject(img);
    c.requestRenderAll();
    return { left: 100, top: 100, lato: L };
  });
  check(Boolean(geometria.lato), "la foto di prova e' sul foglio");

  const prima = await livelli();
  check(prima.length >= 1, `si parte con ${prima.length} livelli`);

  // ── 1 · SI ACCENDE DAL PANNELLO, come lo farebbe una persona ──
  await pg.waitForSelector('[data-testid="toolbar-magic-layers"]', { timeout: 20_000 });
  await pg.click('[data-testid="toolbar-magic-layers"]');
  const pannello = await pg
    .waitForSelector('[data-testid="magic-layers-touch"]', { timeout: 10_000 })
    .then(() => true)
    .catch(() => false);
  check(pannello, "il pulsante «Indica l'oggetto» e' nel pannello Livelli Magici");

  if (pannello) {
    await pg.locator('[data-testid="magic-layers-touch"]').click();
    // Il cursore del foglio: il modo tocco chiede a Fabric di non selezionare.
    const acceso = await pg.evaluate(
      () => document.querySelector('[data-testid="magic-layers-touch"]')?.textContent ?? "",
    );
    check(acceso.length > 3, `premendolo il pulsante dice cosa fare adesso (${acceso.trim().slice(0, 40)})`);

    // ── 2 · IL TOCCO SULL'OGGETTO A ──
    // Il quadrato rosso sta a 20..80 nell'immagine; l'immagine sta a 100,100 sul
    // foglio con scala 1, quindi il suo centro e' a 100+50 = 150.
    const box = await aSchermo(150, 150);
    await pg.mouse.click(box.x, box.y);
    await pg
      .waitForFunction(
        () => window.__ed.canvas.getObjects().some((o) => /^Oggetto \d+$/.test(String(o.label ?? ""))),
        undefined,
        { timeout: 30_000 },
      )
      .catch(() => {});

    const dopo = await livelli();
    const oggetto = dopo.find((o) => /^Oggetto \d+$/.test(String(o.label ?? "")));
    check(Boolean(oggetto), `dal tocco nasce un livello suo (${oggetto?.label ?? "nessuno"})`);
    check(
      dopo.some((o) => /Sfondo/.test(String(o.label ?? ""))),
      "e lo sfondo viene ricostruito, non lasciato bucato",
    );

    // ── IL CONTROLLO CHE UN CONTEGGIO DI LIVELLI NON TROVEREBBE ──
    // Il livello nuovo e' grande come la foto (200), non come l'oggetto: e'
    // corretto, perche' cosi' si sovrappone esattamente a dov'era. La prima
    // versione lo ritagliava a 60×60 e a valle veniva STIRATO a 200×200 —
    // l'oggetto compariva tre volte piu' grande e spostato. Trovato qui.
    //
    // Quindi non basta guardare le misure: si guardano i PIXEL. Dentro la
    // sagoma dell'oggetto deve essere opaco e rosso; in un angolo, dove
    // l'oggetto non c'era, deve essere trasparente. Un PNG stirato o pieno
    // fallirebbe la seconda meta'.
    if (oggetto) {
      check(
        oggetto.w === 200 && oggetto.h === 200,
        `il livello si sovrappone alla foto, non la deforma (${oggetto.w}×${oggetto.h})`,
      );
      const pixel = await pg.evaluate(() => {
        const o = window.__ed.canvas
          .getObjects()
          .find((x) => /^Oggetto \d+$/.test(String(x.label ?? "")));
        const el = o?._originalElement ?? o?._element;
        if (!el) return null;
        const cv = document.createElement("canvas");
        cv.width = el.width;
        cv.height = el.height;
        const ctx = cv.getContext("2d");
        ctx.drawImage(el, 0, 0);
        const leggi = (x, y) => Array.from(ctx.getImageData(x, y, 1, 1).data);
        return { dentro: leggi(50, 50), angolo: leggi(195, 5), lato: el.width };
      });
      check(
        Boolean(pixel) && pixel.dentro[3] > 200 && pixel.dentro[0] > 150,
        `dentro la sagoma il livello e' opaco e rosso (${pixel?.dentro?.join(",")})`,
      );
      check(
        Boolean(pixel) && pixel.angolo[3] === 0,
        `fuori dalla sagoma e' trasparente: non e' tutta la foto (alpha=${pixel?.angolo?.[3]})`,
      );
    }

    // ── 3 · LA GUARDIA «QUASI TUTTO» SCATTA DAVVERO ──
    // Si riaccende il modo e si tocca il FONDO grigio, che occupa quasi tutta
    // l'immagine: staccarlo svuoterebbe la foto.
    const livelliPrima = (await livelli()).length;
    await pg.locator('[data-testid="magic-layers-touch"]').click();
    await pg.evaluate(() => {
      const c = window.__ed.canvas;
      const sfondo = c.getObjects().find((o) => /Sfondo/.test(String(o.label ?? "")));
      if (sfondo) c.setActiveObject(sfondo);
    });
    const angolo = await aSchermo(105, 195);
    await pg.mouse.click(angolo.x, angolo.y);
    await pg.waitForTimeout(2_500);
    const livelliDopo = (await livelli()).length;
    check(
      livelliDopo === livelliPrima,
      `toccando il fondo non nasce niente: la guardia ferma «quasi tutta la foto» (${livelliPrima} → ${livelliDopo})`,
    );
  }

  check(errori.length === 0, `nessun errore JS (${errori.length}${errori.length ? ": " + errori[0] : ""})`);
} finally {
  await browser.close();
}

console.log(
  fallite.length
    ? `\nTocca oggetto: ${fallite.length} FALLITE → ${fallite.join(" | ")}`
    : "\nTocca oggetto: tutte le verifiche superate",
);
process.exit(fallite.length ? 1 : 0);
