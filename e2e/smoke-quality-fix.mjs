// ─────────────────────────────────────────────────────────────────────────────
// IL PULSANTE CHE CORREGGE (voce 1 della coda, 29/7).
//
// ── COSA DEVE PROVARE, E COSA NON BASTA ──
// Non basta che il comando esista nella tavolozza: dal 28/7 il Controllo
// qualita' TROVAVA i problemi e taceva, quindi «il comando c'e'» era vero anche
// quando non serviva a niente. Qui si misura la GEOMETRIA del foglio prima e
// dopo, e si controllano tre cose in ordine di importanza:
//
// 1. cio' che era fuori dal foglio e' rientrato;
// 2. cio' che era GIA' A POSTO non si e' mosso — e' il controllo che vale piu'
//    degli altri, perche' una correzione che sposta anche il resto si legge
//    come un guasto, e sarebbe verde in una prova che guarda solo i difetti;
// 3. **un solo** Ctrl+Z riporta tutto indietro. E' la promessa che rende
//    premibile un pulsante «correggi»: senza, chi non si fida non lo premera'
//    una seconda volta.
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

/** Lo stato dei tre oggetti di prova, letti per etichetta e non per posizione. */
const stato = () =>
  pg.evaluate(() => {
    const trova = (label) =>
      window.__ed.canvas.getObjects().find((o) => o.label === label);
    const leggi = (o) =>
      o
        ? {
            left: Math.round(o.left),
            top: Math.round(o.top),
            scaleX: Number(o.scaleX.toFixed(3)),
          }
        : null;
    return {
      fuori: leggi(trova("prova-fuori")),
      dentro: leggi(trova("prova-dentro")),
      grande: leggi(trova("prova-grande")),
    };
  });

try {
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, {
    timeout: 45_000,
  });

  // ── IL DISORDINE, COSTRUITO DI PROPOSITO ──
  // Un foglio senza difetti renderebbe questa prova verde per il motivo
  // sbagliato: «non ha corretto niente» e «non c'era niente da correggere»
  // sono indistinguibili se non si mette dentro il difetto.
  const foglio = await pg.evaluate(async () => {
    const c = window.__ed.canvas;
    const F = window.__fabric;
    const ws = window.__ed.getWorkspace();
    // Un PNG rosso 10×10: serve un'immagine VERA, perche' la correzione della
    // risoluzione riguarda solo le immagini e non le forme.
    const png =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8Dwn4GBgYGJgYEBAA5+Av7v4T4pAAAAAElFTkSuQmCC";

    const fuori = new F.Rect({
      left: -80,
      top: 120,
      width: 120,
      height: 90,
      fill: "#ef4444",
    });
    fuori.label = "prova-fuori";

    const dentro = new F.Rect({
      left: 300,
      top: 300,
      width: 120,
      height: 90,
      fill: "#22c55e",
    });
    dentro.label = "prova-dentro";

    c.add(fuori, dentro);

    const img = await new Promise((risolvi) => F.Image.fromURL(png, risolvi));
    img.set({ left: 400, top: 500, scaleX: 4, scaleY: 4 });
    img.label = "prova-grande";
    c.add(img);
    c.requestRenderAll();
    return { larghezza: ws?.width ?? 0, altezza: ws?.height ?? 0 };
  });
  check(foglio.larghezza > 0 && foglio.altezza > 0, `il foglio ha una misura (${foglio.larghezza}×${foglio.altezza})`);

  const prima = await stato();
  check(prima.fuori?.left === -80, `il rettangolo parte FUORI dal foglio (left=${prima.fuori?.left})`);
  check(prima.grande?.scaleX === 4, `l'immagine parte a 4× i suoi pixel (${prima.grande?.scaleX}×)`);

  // ── SI ESEGUE DALLA TAVOLOZZA, come lo farebbe una persona ──
  await pg.keyboard.press("Control+k");
  await pg.waitForSelector('[data-testid="command-palette"]', { timeout: 8_000 });
  const voce = pg.locator('[data-testid="command-palette-item"][data-command="quality-fix"]');
  check((await voce.count()) === 1, "il comando «Correggi» e' nella tavolozza");
  await voce.click();
  // Il motore arriva a richiesta (import dinamico): si attende l'EFFETTO, non
  // un tempo fisso, altrimenti la prova diventa una scommessa sulla rete.
  await pg
    .waitForFunction(
      () => {
        const o = window.__ed.canvas.getObjects().find((x) => x.label === "prova-fuori");
        return o && o.left > 0;
      },
      undefined,
      { timeout: 15_000 },
    )
    .catch(() => {});

  const dopo = await stato();

  // 1 · quello fuori e' rientrato, e sul margine giusto (2% del lato corto).
  const bordo = Math.round(Math.min(foglio.larghezza, foglio.altezza) * 0.02);
  check(
    dopo.fuori?.left === bordo,
    `il rettangolo e' rientrato esattamente sul margine (${dopo.fuori?.left} = ${bordo})`,
  );

  // 2 · IL CONTROLLO CHE VALE PIU' DEGLI ALTRI: quello che era a posto non si
  // e' mosso di un pixel.
  check(
    dopo.dentro?.left === prima.dentro?.left && dopo.dentro?.top === prima.dentro?.top,
    `quello che era a posto NON si e' mosso (${prima.dentro?.left},${prima.dentro?.top} → ${dopo.dentro?.left},${dopo.dentro?.top})`,
  );

  // 3 · l'immagine e' tornata alla sua misura vera.
  check(
    dopo.grande?.scaleX === 1,
    `l'immagine e' tornata a 1× (${prima.grande?.scaleX}× → ${dopo.grande?.scaleX}×)`,
  );

  // 4 · e il messaggio dice cosa e' cambiato, invece di tacere.
  const avviso = await pg
    .locator("[data-sonner-toast]")
    .first()
    .textContent()
    .catch(() => "");
  check(Boolean(avviso && avviso.trim().length > 3), `un messaggio dice cosa e' cambiato (${(avviso || "").slice(0, 60)})`);

  // 5 · UN SOLO ANNULLA riporta tutto indietro.
  await pg.evaluate(() => window.__ed.onUndo());
  await pg.waitForTimeout(600);
  const annullato = await stato();
  check(
    annullato.fuori?.left === prima.fuori?.left && annullato.grande?.scaleX === prima.grande?.scaleX,
    `un solo Ctrl+Z riporta tutto indietro (left=${annullato.fuori?.left}, scala=${annullato.grande?.scaleX}×)`,
  );

  // 6 · su un foglio a posto non si finge di aver fatto qualcosa.
  await pg.evaluate(() => window.__ed.onRedo());
  await pg.waitForTimeout(500);
  await pg.keyboard.press("Control+k");
  await pg.waitForSelector('[data-testid="command-palette"]', { timeout: 8_000 });
  await pg
    .locator('[data-testid="command-palette-item"][data-command="quality-fix"]')
    .click();
  await pg.waitForTimeout(1_200);
  const secondaVolta = await stato();
  check(
    secondaVolta.fuori?.left === bordo && secondaVolta.grande?.scaleX === 1,
    "rieseguirlo su un foglio gia' corretto non sposta piu' niente",
  );

  check(errori.length === 0, `nessun errore JS (${errori.length}${errori.length ? ": " + errori[0] : ""})`);
} finally {
  await browser.close();
}

console.log(
  fallite.length
    ? `\nCorreggi: ${fallite.length} FALLITE → ${fallite.join(" | ")}`
    : "\nCorreggi: tutte le verifiche superate",
);
process.exit(fallite.length ? 1 : 0);
