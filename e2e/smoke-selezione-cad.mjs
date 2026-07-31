// ─────────────────────────────────────────────────────────────────────────────
// SELEZIONE A RETTANGOLO, CONVENZIONE CAD (31/7) — richiesta di Marco.
//
// ── PERCHE' QUESTA PROVA CONTA GLI OGGETTI ──
// Una prova che leggesse `canvas.selectionFullyContained` sarebbe verde anche
// se Fabric smettesse di applicarlo: verificherebbe che abbiamo scritto una
// proprieta', non che la selezione prenda le cose giuste. Qui si trascina col
// mouse vero e si CONTA che cosa resta selezionato.
//
// Il disegno di prova ha due oggetti, ed e' scelto apposta:
//   · uno INTERAMENTE dentro il rettangolo
//   · uno A CAVALLO del bordo destro
// Verso destra («finestra») deve prenderne UNO. Verso sinistra
// («intersezione») deve prenderne DUE. Se le due strade fossero collegate male
// — o collegate alla stessa — i due numeri sarebbero uguali e questa prova
// diventa rossa.
//
// ── IL DIFETTO VERO CHE HA TROVATO ──
// La prima versione dell'aggancio usciva quando `event.target` esisteva.
// Sembrava ovvio, ed era sbagliato: `_checkTarget` di Fabric richiede
// `evented`, non `selectable`, quindi il PIANO DI LAVORO bianco sotto al
// disegno viene restituito come target. Ogni trascinamento che comincia sul
// foglio sarebbe uscito, e la funzione non si sarebbe accesa mai — mentre
// Fabric disegnava il suo rettangolo lo stesso, cioe' senza nessun sintomo.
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

try {
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, {
    timeout: 45_000,
  });

  // ── Il disegno di prova ────────────────────────────────────────────────────
  // Le misure sono in coordinate del FOGLIO. Il riquadro che tireremo va da
  // (400,300) a (620,440): «dentro» ci sta tutto, «a cavallo» sfora a destra.
  await pg.evaluate(() => {
    const c = window.__ed.canvas;
    const F = window.__fabric;
    // Si toglie ogni oggetto selezionabile gia' presente, cosi' i numeri di
    // questa prova sono i suoi e non quelli del contenuto della demo.
    c.getObjects()
      .filter((o) => o.selectable)
      .forEach((o) => c.remove(o));
    const dentro = new F.Rect({
      left: 430, top: 330, width: 60, height: 60, fill: "#7c3aed",
    });
    const aCavallo = new F.Rect({
      left: 560, top: 350, width: 200, height: 60, fill: "#0ea5e9",
    });
    c.add(dentro, aCavallo);
    c.discardActiveObject();
    c.requestRenderAll();
  });

  const geo = await pg.evaluate(() => {
    const c = window.__ed.canvas;
    const r = c.upperCanvasEl.getBoundingClientRect();
    return { left: r.left, top: r.top, vpt: [...c.viewportTransform] };
  });
  // Foglio → schermo. Serve perche' il mouse di Playwright parla in pixel della
  // finestra, mentre gli oggetti stanno in coordinate del foglio (che lo zoom e
  // lo scorrimento spostano).
  const su = (x, y) => ({
    x: geo.left + x * geo.vpt[0] + geo.vpt[4],
    y: geo.top + y * geo.vpt[3] + geo.vpt[5],
  });

  const trascina = async (da, a) => {
    const p1 = su(da.x, da.y);
    const p2 = su(a.x, a.y);
    await pg.mouse.move(p1.x, p1.y);
    await pg.mouse.down();
    // Piu' passi, come un mouse vero: il verso si decide al primo movimento
    // utile, e con un salto solo non si proverebbe quel percorso.
    for (let i = 1; i <= 6; i += 1) {
      await pg.mouse.move(p1.x + ((p2.x - p1.x) * i) / 6, p1.y + ((p2.y - p1.y) * i) / 6);
    }
    await pg.mouse.up();
    return pg.evaluate(() => {
      const c = window.__ed.canvas;
      return {
        quanti: c.getActiveObjects().length,
        pieni: c.selectionFullyContained,
      };
    });
  };

  const pulisci = () =>
    pg.evaluate(() => {
      const c = window.__ed.canvas;
      c.discardActiveObject();
      c.requestRenderAll();
    });

  // ── 1) Da sinistra a destra: FINESTRA ──────────────────────────────────────
  console.log("\n— da sinistra a destra: prende solo cio' che e' tutto dentro —");
  await pulisci();
  const finestra = await trascina({ x: 400, y: 300 }, { x: 620, y: 440 });
  check(finestra.quanti === 1, `un solo oggetto selezionato (${finestra.quanti})`);
  check(
    finestra.pieni === true,
    "la regola «interamente dentro» era accesa al rilascio",
  );

  // ── 2) Da destra a sinistra: INTERSEZIONE ──────────────────────────────────
  console.log("\n— da destra a sinistra: prende anche cio' che e' sfiorato —");
  await pulisci();
  const intersezione = await trascina({ x: 620, y: 440 }, { x: 400, y: 300 });
  check(intersezione.quanti === 2, `due oggetti selezionati (${intersezione.quanti})`);
  check(
    intersezione.pieni === false,
    "la regola «anche sfiorato» era accesa al rilascio",
  );

  // ── 3) Il confronto, che e' la prova vera ──────────────────────────────────
  console.log("\n— le due direzioni danno risultati DIVERSI —");
  check(
    finestra.quanti !== intersezione.quanti,
    `stesso rettangolo, due risultati (${finestra.quanti} vs ${intersezione.quanti})`,
  );

  // ── 4) Il rettangolo dice quale regola sta usando ──────────────────────────
  // Si guarda A META' TRASCINAMENTO: dopo il rilascio il rettangolo non c'e'
  // piu', quindi controllarlo alla fine non direbbe niente su cio' che la
  // persona ha visto mentre trascinava.
  console.log("\n— l'aspetto del rettangolo cambia col verso —");
  await pulisci();
  const pA = su(620, 440);
  await pg.mouse.move(pA.x, pA.y);
  await pg.mouse.down();
  const pB = su(400, 300);
  await pg.mouse.move(pB.x, pB.y);
  const durante = await pg.evaluate(() => [...window.__ed.canvas.selectionDashArray]);
  await pg.mouse.up();
  check(durante.length > 0, `verso sinistra il rettangolo e' tratteggiato (${durante})`);

  await pulisci();
  const pC = su(400, 300);
  await pg.mouse.move(pC.x, pC.y);
  await pg.mouse.down();
  const pD = su(620, 440);
  await pg.mouse.move(pD.x, pD.y);
  const duranteDx = await pg.evaluate(() => [...window.__ed.canvas.selectionDashArray]);
  await pg.mouse.up();
  check(duranteDx.length === 0, "verso destra il rettangolo e' continuo");

  // ── 5) Un clic non seleziona a caso ────────────────────────────────────────
  // Con la regola «interamente dentro» accesa, un rettangolo di misura zero non
  // seleziona NIENTE in Fabric. La soglia dei 4 px esiste anche per questo:
  // un clic resta indeciso, quindi non incontra mai quel caso.
  console.log("\n— un clic sull'oggetto lo seleziona, come sempre —");
  await pulisci();
  const sopra = su(460, 360); // dentro il primo rettangolo
  await pg.mouse.click(sopra.x, sopra.y);
  const dopoClic = await pg.evaluate(() => window.__ed.canvas.getActiveObjects().length);
  check(dopoClic === 1, `il clic seleziona l'oggetto sotto al puntatore (${dopoClic})`);

  console.log("\n— nessun errore in console —");
  check(errori.length === 0, `nessun errore JS (${errori.length}) ${errori.join(" | ")}`);
} catch (e) {
  check(false, `eccezione: ${String(e).slice(0, 300)}`);
} finally {
  await browser.close();
}

console.log(
  `\nSelezione CAD: ${fallite.length ? `${fallite.length} FALLITE` : "tutte le verifiche superate"}`,
);
if (fallite.length) {
  console.error(fallite.map((f) => `- ${f}`).join("\n"));
  process.exit(1);
}
