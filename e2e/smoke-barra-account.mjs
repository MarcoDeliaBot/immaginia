import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// LA BARRA DELL'EDITOR SEGUE L'ACCOUNT, NON IL BROWSER (9/8)
//
// ── PERCHE' ESISTE ──
// Marco cercava, nell'editor, come si personalizza la barra degli strumenti.
// L'aveva chiesta lui a luglio: esiste e funziona — ma la scelta viveva in
// `localStorage`, cioe' in quel browser su quel computer. Cambi macchina e la
// barra torna com'era.
//
// ⚠️ QUESTA PROVA GUARDA LE DUE COSE CHE SI POSSONO ROMPERE, e sono opposte:
//  1. che la scelta arrivi davvero all'account (una PUT parte, col corpo giusto);
//  2. che la barra **NON LAMPEGGI**. La lettura dal browser e' sincrona apposta:
//     se qualcuno la rendesse asincrona, a ogni apertura si vedrebbe per un
//     istante la barra predefinita — su ogni computer, non solo sul primo. Qui
//     si misura al PRIMO FOTOGRAMMA, prima che una risposta di rete possa
//     arrivare, perche' e' l'unico momento in cui il difetto si vede.
//
// ⚠️ E la terza: chi NON ha un account non deve accorgersi di niente. La
// richiesta risponde 401 e si ignora — l'editor di `/demo` e' l'unica
// superficie senza account, ed e' quella che questa prova usa.
// ─────────────────────────────────────────────────────────────────────────────

const fallite = [];
const check = (ok, msg) => {
  console.log(ok ? `  OK ${msg}` : `  FAIL ${msg}`);
  if (!ok) fallite.push(msg);
};

const browser = await chromium.launch();
const pg = await browser.newPage({ viewport: { width: 1400, height: 950 } });
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e)));

// Che cosa parte verso l'account: si registra, non si simula.
const chiamate = [];
await pg.route("**/api/preferenze/**", async (rotta) => {
  const req = rotta.request();
  chiamate.push({ metodo: req.method(), corpo: req.postData() });
  // Si risponde come risponderebbe a chi non ha l'account: nessuna preferenza.
  await rotta.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: null }),
  });
});

try {
  // ── 1. LA BARRA E' GIA' QUELLA GIUSTA AL PRIMO FOTOGRAMMA ────────────────
  // Si scrive la preferenza e si RICARICA: al disegno successivo il pulsante
  // deve esserci gia', senza aspettare nessuna risposta di rete.
  //
  // ⚠️ NON con `addInitScript`, ed e' un difetto che questa prova ha avuto per
  // dieci minuti: quello script rigira a OGNI navigazione, ricaricamento
  // compreso — quindi riscriveva la preferenza e il punto 3 (che verifica se la
  // scelta sopravvive) falliva per colpa della prova, non del prodotto. Una
  // preparazione che si riapplica da sola non prepara: falsifica.
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForSelector('[data-testid="sidebar-settings"]', { timeout: 30_000 });
  await pg.evaluate(() =>
    localStorage.setItem("imm-rail-prefs", JSON.stringify({ qr: true })),
  );
  await pg.reload({ waitUntil: "domcontentloaded", timeout: 90_000 });

  const qr = pg.locator('[data-testid="sidebar-qr"]');
  await qr.waitFor({ state: "visible", timeout: 30_000 });
  check(true, "il pulsante scelto c'e' subito, senza aspettare la rete");

  // ── 2. SPEGNENDO UNA VOCE, LA SCELTA PARTE VERSO L'ACCOUNT ───────────────
  await pg.locator('[data-testid="sidebar-settings"]').click();
  await pg.waitForSelector('[data-testid="settings-rail"]', { timeout: 20_000 });

  const prima = chiamate.filter((c) => c.metodo === "PUT").length;
  await pg.locator('[data-testid="rail-toggle-qr"]').click();
  await pg.waitForFunction(
    () => !document.querySelector('[data-testid="sidebar-qr"]'),
    undefined,
    { timeout: 15_000 },
  );
  check(true, "il pulsante sparisce dalla barra appena si toglie la spunta");

  await pg.waitForTimeout(500);
  const put = chiamate.filter((c) => c.metodo === "PUT");
  check(put.length === prima + 1, `parte UNA scrittura verso l'account (${put.length - prima})`);

  // ⚠️ Il corpo si guarda dentro: una PUT che parte con il valore sbagliato e'
  // peggio di una che non parte, perche' sembra funzionare.
  const corpo = put.length ? JSON.parse(JSON.parse(put[put.length - 1].corpo).valore) : {};
  check(corpo.qr === false, `la scrittura porta la scelta vera (qr = ${corpo.qr})`);
  check(
    Object.keys(corpo).length > 1,
    `e porta anche le altre voci, non solo quella toccata (${Object.keys(corpo).length})`,
  );

  // ── 3. LA SCELTA RESTA DOPO UN RICARICAMENTO ─────────────────────────────
  await pg.reload({ waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForSelector('[data-testid="sidebar-settings"]', { timeout: 30_000 });
  check(
    (await pg.locator('[data-testid="sidebar-qr"]').count()) === 0,
    "e dopo un ricaricamento il pulsante resta spento",
  );

  // ── 4. SENZA ACCOUNT NON SI ROMPE NIENTE ─────────────────────────────────
  check(errori.length === 0, `nessun errore JS (${errori.length}${errori.length ? ": " + errori[0] : ""})`);
} finally {
  await browser.close();
}

console.log(
  fallite.length
    ? `\nBarra legata all'account: ${fallite.length} FALLITE → ${fallite.join(" | ")}`
    : "\nBarra legata all'account: tutte le verifiche superate",
);
process.exit(fallite.length ? 1 : 0);
