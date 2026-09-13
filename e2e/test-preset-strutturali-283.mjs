import { chromium } from "playwright";

import { BASE_URL, launchOptions, scattoDiagnostico } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// E2E 283 (voce 355/318): i TRE PRESET STRUTTURALI — «margini», «12 colonne»,
// «righe» — posano GUIDE DEL MOTORE VECCHIO sul foglio vero.
//
//   · Importa → Componenti → i tre preset: le Line name==="guide" salgono di
//     6 (margini), poi 24 (12 colonne), poi 8 (righe) — i contegi delle
//     funzioni orfane di griglie-guide al formato VERO del foglio;
//   · le posizioni misurate coincidono con le formule delle funzioni orfane
//     (margine 6%, gutter 2%): il motore nuovo calcola, il vecchio posa;
//   · un oggetto trascinato a 3 px dalla colonna-2-inizio si AGGANCIA —
//     lo snap del motore vecchio non sa chi ha posato la linea;
//   · il secondo clic su «margini» toglie SOLO le sue 6: colonne e righe
//     restano (gruppi indipendenti, mai clearGuides);
//   · una guida di preset si cancella col tasto Canc COME una guida a mano.
//
// Schermate 1440 e 390 per la ricevuta.
// ─────────────────────────────────────────────────────────────────────────────

const fallite = [];
let fatte = 0;
const check = (c, m) => {
  fatte += 1;
  console.log(c ? "  OK  " : "  FAIL", m);
  if (!c) fallite.push(m);
};

const json = (d) => (route) =>
  route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(d) });

const browser = await chromium.launch(launchOptions);
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const pg = await context.newPage();
await pg.route("**/api/subscriptions/**", json({ data: { active: true } }));
await pg.route("**/api/admin/me**", json({ role: "user" }));

await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 60_000 });

// il formato vero della demo (le formule sono quelle delle funzioni orfane)
const fmt = await pg.evaluate(() => {
  const ws = window.__ed.getWorkspace();
  const larghezza = Math.round(ws.getScaledWidth());
  const altezza = Math.round(ws.getScaledHeight());
  return {
    larghezza, altezza,
    margineX: Math.round(larghezza * 0.06),
    margineY: Math.round(altezza * 0.06),
    gutter: Math.round(larghezza * 0.02),
    distacco: Math.round(altezza * 0.02),
    left: ws.left ?? 0,
    top: ws.top ?? 0,
  };
});
// grigliaColonne: colonna-2-inizio = margine + colonna + gutter
const colonna = (fmt.larghezza - fmt.margineX * 2 - fmt.gutter * 11) / 12;
const colonna2 = Math.round(fmt.margineX + colonna + fmt.gutter);
// grigliaRighe a 4: riga-1-inizio = margineY; riga-1-fine = margineY + riga
const riga = (fmt.altezza - fmt.margineY * 2 - fmt.distacco * 3) / 4;
check(colonna2 > 0, `formato vero ${fmt.larghezza}×${fmt.altezza}, colonna-2-inizio a ${colonna2} px`);

// apre Importa → Componenti (la voce 155 vive nel dropdown «Importa»)
await pg.locator('[data-testid="navbar-import"]').click();
await pg.waitForTimeout(400);
await pg.locator('[data-testid="navbar-menu-componenti"]').click();
await pg.waitForSelector('[data-testid="componenti-preset"]', { timeout: 20_000 });

const contaGuide = () =>
  pg.evaluate(() =>
    window.__ed.canvas.getObjects().filter((o) => o.name === "guide").length,
  );

check((await contaGuide()) === 0, "prima dei preset le guide sono 0");

// ── «margini»: 6 guide (4 margini + 2 centri), alle posizioni della 6% ──
await pg.locator('[data-testid="componenti-preset-margini"]').click();
await pg.waitForTimeout(400);
const marginiX = await pg.evaluate(({ margineX, margineY }) => {
  const ws = window.__ed.getWorkspace();
  const left = ws.left ?? 0;
  const top = ws.top ?? 0;
  const v = window.__ed.canvas
    .getObjects()
    .filter((o) => o.name === "guide" && o.getCenterPoint().y >= (ws.top ?? 0) - 4000)
    .filter((o) => Math.abs(o.left - (left + margineX)) < 1 || Math.abs(o.left - (left + Math.round(window.__ed.getWorkspace().getScaledWidth()) - margineX)) < 1);
  const centri = window.__ed.canvas.getObjects().filter(
    (o) => o.name === "guide" && Math.abs(o.left - (left + Math.round(window.__ed.getWorkspace().getScaledWidth()) / 2)) < 1,
  ).length;
  const h = window.__ed.canvas.getObjects().filter((o) => o.name === "guide" && o.strokeVerticalLineRect).length;
  return { v: v.length, centri, h, n: window.__ed.canvas.getObjects().filter((o) => o.name === "guide").length, left, top };
}, fmt);
check(marginiX.n === 6, `«margini» posa 6 guide (${marginiX.n})`);

// ── «12 colonne»: +24 ──
await pg.locator('[data-testid="componenti-preset-colonne"]').click();
await pg.waitForTimeout(400);
const conColonne = await contaGuide();
check(conColonne === 30, `«12 colonne» porta le guide a 30 (${conColonne})`);

// la colonna-2-inizio sta DOVE la calcola l'orfana
const xColonna2 = await pg.evaluate(
  ({ left, attesa }) => {
    const linea = window.__ed.canvas
      .getObjects()
      .filter((o) => o.name === "guide")
      .find((o) => Math.abs(o.left - (left + attesa)) < 1);
    return Boolean(linea);
  },
  { left: fmt.left, attesa: colonna2 },
);
check(xColonna2, `c'è una guida a colonna-2-inizio (${colonna2} px dal foglio) — le posizioni le calcola l'orfana`);

// ── «righe»: +8 ──
await pg.locator('[data-testid="componenti-preset-righe"]').click();
await pg.waitForTimeout(400);
const conRighe = await contaGuide();
check(conRighe === 38, `«righe» porta le guide a 38 (${conRighe})`);
const riga1 = await pg.evaluate(
  ({ top, margineY, attesaRiga }) => {
    const cerca = (y) =>
      window.__ed.canvas
        .getObjects()
        .filter((o) => o.name === "guide")
        .some((o) => Math.abs(o.top - (top + y)) < 1);
    return { inizio: cerca(margineY), fine: cerca(attesaRiga) };
  },
  { top: fmt.top, margineY: fmt.margineY, attesaRiga: Math.round(fmt.margineY + riga) },
);
check(riga1.inizio && riga1.fine, "le righe stanno alle posizioni dell'orfana (primo bordo e primo fondo)");

// schermata con i tre preset accesi
await scattoDiagnostico(pg, { path: "/home/immaginia/prove/283/preset-tre-accesi-1440.png" });

// ── lo snap segue: un oggetto a 3 px dalla colonna-2-inizio si aggancia ──
await pg.evaluate(async (attesa) => {
  await window.__ed.executeCommands({
    version: 1,
    source: "ui",
    commands: [
      {
        version: 1,
        type: "object.addShape",
        payload: {
          objectId: "guida-prova-283",
          shape: "rectangle",
          left: window.__ed.getWorkspace().left + attesa - 3,
          top: (window.__ed.getWorkspace().top ?? 0) + 120,
          width: 60,
          height: 40,
          fill: "#f59e0b",
        },
      },
    ],
  });
  const oggetto = window.__ed.canvas.getObjects().find((o) => o.objectId === "guida-prova-283");
  window.__ed.canvas.setActiveObject(oggetto);
  oggetto.setCoords();
}, colonna2);
await pg.evaluate(() => {
  // smart guides e griglia spente: misura SOLO l'aggancio alle guide posate
  window.__ed.setSmartGuides(false);
  window.__ed.setGrid({ mode: "off", snap: true });
});
await pg.evaluate((attesa) => {
  const oggetto = window.__ed.canvas.getObjects().find((o) => o.objectId === "guida-prova-283");
  oggetto.set({ left: window.__ed.getWorkspace().left + attesa - 3 });
  oggetto.setCoords();
  window.__ed.canvas.fire("object:moving", {
    target: oggetto,
    e: { ctrlKey: false, metaKey: false },
  });
}, colonna2);
const leftDopo = await pg.evaluate((attesa) => {
  const oggetto = window.__ed.canvas.getObjects().find((o) => o.objectId === "guida-prova-283");
  return oggetto.left;
}, colonna2);
check(
  Math.abs(leftDopo - (fmt.left + colonna2)) <= 1,
  `lo snap segue la guida del preset (left ${leftDopo.toFixed(1)} ≈ ${colonna2 + fmt.left})`,
);

// ── il secondo clic su «margini» toglie SOLO le sue 6 ──
await pg.locator('[data-testid="componenti-preset-margini"]').click();
await pg.waitForTimeout(400);
const senzaMargini = await contaGuide();
check(senzaMargini === 32, `tolti i margini restano colonne+righe: 32 (${senzaMargini})`);

// ── una guida di preset si cancella COME una guida a mano (tasto Canc) ──
const primaDelCanc = await contaGuide();
await pg.evaluate(() => {
  const guida = window.__ed.canvas.getObjects().find((o) => o.name === "guide");
  window.__ed.canvas.setActiveObject(guida);
  window.__ed.canvas.requestRenderAll();
});
await pg.keyboard.press("Delete");
await pg.waitForTimeout(300);
const dopoCanc = await contaGuide();
check(dopoCanc === primaDelCanc - 1, `la guida di preset si cancella col Canc, come una a mano (${dopoCanc}/${primaDelCanc})`);

// ── gli altri due preset si spengono e il foglio torna com'era ──
await pg.locator('[data-testid="componenti-preset-colonne"]').click();
await pg.waitForTimeout(300);
await pg.locator('[data-testid="componenti-preset-righe"]').click();
await pg.waitForTimeout(300);
const pulito = await contaGuide();
const provaRimasta = await pg.evaluate(
  () => Boolean(window.__ed.canvas.getObjects().find((o) => o.objectId === "guida-prova-283")),
);
check(pulito === 0, `tutti i preset spenti: le guide tornano 0 (${pulito})`);
check(provaRimasta, "l'oggetto di prova non se ne è anduto con le guide");

// 390: i preset stanno nel pannello anche da telefono
await pg.setViewportSize({ width: 390, height: 900 });
await pg.waitForTimeout(400);
await pg.locator('[data-testid="componenti-preset-margini"]').click();
await pg.waitForTimeout(400);
const a390 = await contaGuide();
check(a390 === 6, `[390] «margini» posa 6 guide anche da telefono (${a390})`);
await pg.evaluate(() => document.documentElement.classList.add("dark"));
await pg.waitForTimeout(300);
await scattoDiagnostico(pg, { path: "/home/immaginia/prove/283/preset-390-scuro.png" });
await pg.evaluate(() => document.documentElement.classList.remove("dark"));
await scattoDiagnostico(pg, { path: "/home/immaginia/prove/283/preset-390-chiaro.png" });
await pg.locator('[data-testid="componenti-preset-margini"]').click();
await pg.waitForTimeout(300);

await browser.close();
console.log(`E2E 283: ${fallite.length === 0 ? "VERDE" : "ROSSA"} — ${fatte - fallite.length}/${fatte}`);
process.exit(fallite.length === 0 ? 0 : 1);
