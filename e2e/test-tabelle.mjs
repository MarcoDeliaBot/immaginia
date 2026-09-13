import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 154 — LA TABELLA È UN OGGETTO VERO: si inserisce, si vede, si salva,
// si riapre UGUALE. Il quarto verbo è quello che di solito si rompe (voce 213:
// «si salva davvero, si riapre vuoto»), quindi la prova del riapri è quella
// che conta e passa dal `loadJson` VERO dell'editor, non da un mock.
//
// Divisione dei compiti con lo unit test (tests/tabelle-modello.test.ts): qui
// si serializza passando le chiavi esplicitamente (come fa test-barcode.mjs);
// che il salvataggio REALE dell'app includa "tabella" lo pinza lo unit test
// su JSON_KEYS — è la stessa lista che use-history passa a toJSON.
// ─────────────────────────────────────────────────────────────────────────────

const CHIAVI = ["label", "altText", "tabella", "name"];

const failures = [];
let total = 0;
const check = (condition, message) => {
  total += 1;
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
const page = await context.newPage();

// 375: questa prova nasce quando la vista Canva era il DEFAULT. Ora il
// default è la lista semplice (decisione di Marco 13/9) e la Canva si
// sceglie: qui la prova DICHIARA di essere chi l'ha scelta, e continua a
// provare esattamente ciò che provava.
page.addInitScript(() => {
  try { window.localStorage.setItem("imm-elementi-vista", "canva"); } catch {}
});
page.on("pageerror", (error) => console.error("  browser error:", error.message));
await page.route("**/api/auth/session**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      user: { id: "e2e", name: "Tabelle Test", email: "tabelle@test.local" },
      expires: "2027-01-01T00:00:00Z",
    }),
  }),
);
await page.route("**/api/subscriptions/**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: { active: true, beta: true } }),
  }),
);
await page.route("**/api/admin/me**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ role: "user" }),
  }),
);

await page.goto(`${BASE_URL}/demo`, {
  waitUntil: "domcontentloaded",
  timeout: 60_000,
});
await page.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });

// ── 1. INSERISCI: 4 righe × 3 colonne dal pannello, come una persona vera ──
await page.locator('[data-testid="sidebar-shapes"]').click();
await page.locator('[data-testid="cat-card-tables"]').click();
await page.locator('[data-testid="table-rows"]').fill("4");
await page.locator('[data-testid="table-cols"]').fill("3");
await page.locator('[data-testid="table-add"]').click();

// l'inserimento è DIFFERITO (import lazy): si aspetta l'oggetto, non il click
await page.waitForFunction(
  () => window.__ed.canvas.getObjects().some((o) => o.label === "Tabella"),
  undefined,
  { timeout: 20_000 },
);

const inserita = await page.evaluate(() => {
  const t = window.__ed.canvas.getObjects().find((o) => o.label === "Tabella");
  const figli = t?._objects ?? [];
  return {
    tipo: t?.type,
    figli: figli.length,
    rettViola: figli.filter((f) => f.type === "rect" && String(f.fill).toUpperCase() === "#7C3AED").length,
    testi: figli.filter((f) => /text/.test(f.type || "")).map((f) => f.text),
    modello: t?.tabella
      ? {
          righe: t.tabella.righe.length,
          colonne: t.tabella.colonne.length,
          primaCella: t.tabella.celle[0][0].testo,
          colspan: t.tabella.celle[0][0].colspan,
        }
      : null,
    altText: t?.altText,
  };
});
check(inserita.tipo === "group", "la tabella entra sul foglio come gruppo di livelli veri");
check(inserita.figli === 24, `4x3 = 12 celle = 24 livelli (rettangolo + testo), trovati ${inserita.figli}`);
check(inserita.rettViola === 3, "le 3 celle di intestazione hanno il colore del brand");
check(
  inserita.testi.includes("Titolo 1") && inserita.testi.includes("Titolo 3") && inserita.testi.includes("Testo"),
  "intestazioni e celle portano il testo segnaposto",
);
check(
  inserita.modello?.righe === 4 && inserita.modello?.colonne === 3 && inserita.modello?.colspan === 1,
  "il MODELLO viaggia sull'oggetto: righe, colonne e unioni sono dati, non pixel",
);

// ── 3. ALTTEXT: derivato dal modello, non chiesto all'utente ──
check(
  inserita.altText === "Tabella 4x3. Intestazioni: Titolo 1, Titolo 2, Titolo 3",
  `l'altText descrive la tabella al lettore di schermo (trovato: «${inserita.altText}»)`,
);

// ── 2a. IL PERCORSO VERO DELL'APP: la cronologia serializza con JSON_KEYS ──
// L'undo RICARICA il foglio dal JSON che use-history ha costruito con le
// chiavi vere del salvataggio. Se "tabella" non sta in JSON_KEYS, qui il
// modello sparisce SENZA ERRORI — che è esattamente il difetto della voce 213,
// e il motivo per cui questa prova deve esistere.
await page.evaluate(() => window.__ed.addRectangle());
await page.waitForFunction(
  () => window.__ed.canvas.getObjects().some((o) => o.type === "rect" && !o.group),
  undefined,
  { timeout: 10_000 },
);
await page.waitForFunction(() => window.__ed.canUndo(), undefined, { timeout: 10_000 });
await page.evaluate(() => window.__ed.onUndo());
await page.waitForFunction(
  () => window.__ed.canvas.getObjects().every((o) => !(o.type === "rect" && !o.group && !o.name)),
  undefined,
  { timeout: 10_000 },
);
const dopoUndo = await page.evaluate(() => {
  const t = window.__ed.canvas.getObjects().find((o) => o.label === "Tabella");
  return {
    trovata: Boolean(t),
    modello: Boolean(t?.tabella?.celle),
    altText: t?.altText,
  };
});
check(dopoUndo.trovata, "dopo l'undo la tabella è ancora sul foglio");
check(
  dopoUndo.modello,
  "il modello SOPRAVVIVE al giro per la cronologia (JSON_KEYS): la tabella resta un dato",
);
check(
  dopoUndo.altText === "Tabella 4x3. Intestazioni: Titolo 1, Titolo 2, Titolo 3",
  "l'altText sopravvive al giro per la cronologia",
);

// ── 2b. SALVA E RIAPRI col loadJson vero ──
const salvato = await page.evaluate(
  (chiavi) => JSON.stringify(window.__ed.canvas.toJSON(chiavi)),
  CHIAVI,
);
check(salvato.includes('"tabella"'), "il modello sta nel JSON salvato");

// nel salvato si SIMULA un'unione fatta domani dal pannello celle (colspan 2):
// la riapertura deve riportarla INTATTA — è il contratto della chiave, e vale
// anche per gli strumenti che ancora non esistono.
const salvatoConUnione = await page.evaluate((json) => {
  const busta = JSON.parse(json);
  const tabella = busta.objects.find((o) => o.label === "Tabella");
  // guardia: se il modello non sta nel salvato la prova sopra è già rossa;
  // qui si evita solo che la suite CRASHI invece di finire coi suoi FAIL
  if (!tabella?.tabella?.celle) return null;
  tabella.tabella = {
    ...tabella.tabella,
    celle: tabella.tabella.celle.map((riga, i) =>
      i === 1 ? [{ ...riga[0], colspan: 2 }, ...riga.slice(2)] : riga,
    ),
  };
  return JSON.stringify(busta);
}, salvato);
check(Boolean(salvatoConUnione), "sul salvato si può scrivere un'unione (colspan 2) nel modello");

await page.evaluate(() => window.__ed.canvas.clear());
check(
  await page.evaluate(() => window.__ed.canvas.getObjects().every((o) => o.label !== "Tabella")),
  "foglio ripulito: la riapertura parte da zero, non dall'oggetto ancora vivo",
);

await page.evaluate((json) => window.__ed.loadJson(json), salvatoConUnione ?? salvato);
await page.waitForFunction(
  () => window.__ed.canvas.getObjects().some((o) => o.label === "Tabella"),
  undefined,
  { timeout: 20_000 },
);

const riaperta = await page.evaluate(() => {
  const t = window.__ed.canvas.getObjects().find((o) => o.label === "Tabella");
  const figli = t?._objects ?? [];
  return {
    tipo: t?.type,
    figli: figli.length,
    rettViola: figli.filter((f) => f.type === "rect" && String(f.fill).toUpperCase() === "#7C3AED").length,
    testi: figli.filter((f) => /text/.test(f.type || "")).map((f) => f.text),
    modello: t?.tabella
      ? {
          righe: t.tabella.righe.length,
          colonne: t.tabella.colonne.length,
          primaCella: t.tabella.celle[0][0].testo,
          colspanUnione: t.tabella.celle[1][0].colspan,
        }
      : null,
    altText: t?.altText,
  };
});
check(riaperta.tipo === "group" && riaperta.figli === 24, "riaperta: stesse 12 celle, stessi 24 livelli");
check(riaperta.rettViola === 3, "riaperta: l'intestazione conserva il colore");
check(
  riaperta.testi.includes("Titolo 1") && riaperta.testi.includes("Titolo 3"),
  "riaperta: il contenuto delle celle è identico",
);
check(
  riaperta.modello?.righe === 4 && riaperta.modello?.colonne === 3 && riaperta.modello?.primaCella === "Titolo 1",
  "riaperta: il modello è tornato — la tabella resta un dato, non un disegno",
);
check(
  riaperta.modello?.colspanUnione === 2,
  "riaperta: l'unione (colspan 2) sopravvive al viaggio salva→riapri",
);
check(
  riaperta.altText === "Tabella 4x3. Intestazioni: Titolo 1, Titolo 2, Titolo 3",
  "riaperta: l'altText per il lettore di schermo non si perde",
);

await context.close();
await browser.close();
if (failures.length) {
  console.error(`Errori: ${failures.join("; ")}`);
  process.exit(1);
}
console.log(`Tabelle (154): ${total - failures.length}/${total} verifiche superate`);
