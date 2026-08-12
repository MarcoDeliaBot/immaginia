import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// LA BARRA DELL'EDITOR SEGUE L'ACCOUNT, NON IL BROWSER (9/8)
//
// ── PERCHE' ESISTE ──
// Marco cercava, nell'editor, come si personalizza la barra degli strumenti.
// L'aveva chiesta lui a luglio: esiste e funziona — ma la scelta viveva in
// `localStorage`, cioe' in quel browser su quel computer. Cambi macchina e la
// barra torna com'era.
//
// ── ⚠️ RISCRITTA IL 9/8 SERA, E IL MOTIVO CONTA PIU' DELLA RISCRITTURA ──
// La prima stesura provava la scrittura verso l'account su `/demo`, che e'
// l'unica superficie dell'editor **senza sessione**. Passava perche' il codice
// chiamava l'account comunque: la lettura tornava 401 e la scrittura partiva a
// ogni clic verso un account che non esiste. L'ha trovato
// `smoke-demo-senza-account.mjs` — la sonda che passa sulle pagine pubbliche e
// segnala le chiamate rifiutate — e ha fatto diventare rosso `main`.
//
// Quindi stavo **provando un comportamento che non deve esistere**, ed e' la
// forma peggiore di prova verde: descrive il difetto e lo difende.
//
// ── COME SI SIMULA L'ACCOUNT, E PERCHE' COSI' ──
// Il prodotto sa se c'e' una sessione leggendo `data-auth` sul `body`,
// che il layout radice scrive da `await auth()`. Qui si fa **la stessa cosa**,
// in un contesto separato: `addInitScript` mette l'attributo appena il `body`
// esiste, cioe' molto prima che React monti.
//
// ⚠️ Due contesti separati e non uno solo: `addInitScript` rigira a **ogni**
// navigazione — e' il difetto che questa prova ha gia' avuto una volta, quando
// riscriveva la preferenza a ogni ricaricamento e faceva fallire il passo che
// verificava se la scelta sopravvive. Qui serve proprio in tutte le pagine
// della meta' B, e non deve toccare la meta' A.
//
// ⚠️ E NON con un `SessionProvider` finto in una rotta-arnese: era la prima
// stesura, ed e' stata **misurata e buttata**. Una rotta nuova che importa un
// modulo dell'editor ribilancia i chunk condivisi: +204 byte compressi sul peso
// dell'editor, oltre il tetto. Provare qui, sull'editor vero, costa zero byte
// ed e' anche una prova migliore — tocca la barra vera, non un'impalcatura.
// ─────────────────────────────────────────────────────────────────────────────

const fallite = [];
const check = (ok, msg) => {
  console.log(ok ? `  OK ${msg}` : `  FAIL ${msg}`);
  if (!ok) fallite.push(msg);
};

const browser = await chromium.launch(launchOptions);
const errori = [];

// Che cosa parte verso l'account: si registra, non si simula.
let chiamate = [];
let rispostaGet = null;

/** Un contesto pulito, con la finta risposta dell'account gia' agganciata. */
const apriContesto = async ({ conAccount }) => {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 950 } });
  if (conAccount) {
    // Appena il `body` esiste: `document.body` durante il parsing puo' essere
    // ancora nullo, e un attributo messo dopo l'idratazione arriverebbe tardi.
    await ctx.addInitScript(() => {
      const segna = () => {
        if (document.body) document.body.dataset.auth = "1";
        else requestAnimationFrame(segna);
      };
      segna();
    });
  }
  await ctx.route("**/api/preferenze/**", async (rotta) => {
    const req = rotta.request();
    chiamate.push({ metodo: req.method(), corpo: req.postData() });
    await rotta.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: rispostaGet }),
    });
  });
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => errori.push(String(e)));
  return pg;
};

try {
  // ═══ A) SENZA ACCOUNT: LA BARRA FUNZIONA, E NON PARTE NIENTE ═════════════
  const pg = await apriContesto({ conAccount: false });

  // ── A1. LA BARRA E' GIA' QUELLA GIUSTA AL PRIMO FOTOGRAMMA ───────────────
  // La lettura da `localStorage` e' sincrona apposta: se qualcuno la rendesse
  // asincrona, a ogni apertura si vedrebbe per un istante la barra
  // predefinita. Si misura al PRIMO disegno, prima che una risposta di rete
  // possa arrivare, perche' e' l'unico momento in cui il difetto si vede.
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForSelector('[data-testid="sidebar-settings"]', { timeout: 30_000 });
  await pg.evaluate(() =>
    localStorage.setItem("imm-rail-prefs", JSON.stringify({ qr: true })),
  );
  chiamate = [];
  await pg.reload({ waitUntil: "domcontentloaded", timeout: 90_000 });

  await pg.locator('[data-testid="sidebar-qr"]').waitFor({ state: "visible", timeout: 30_000 });
  check(true, "senza account il pulsante scelto c'e' subito, senza aspettare la rete");

  // ── A2. E NON SI CHIAMA UN ACCOUNT CHE NON C'E' ──────────────────────────
  // La riga che chiude il difetto trovato da `smoke-demo-senza-account.mjs`.
  await pg.locator('[data-testid="sidebar-settings"]').click();
  await pg.waitForSelector('[data-testid="settings-rail"]', { timeout: 20_000 });
  await pg.locator('[data-testid="rail-toggle-qr"]').click();
  await pg.waitForFunction(
    () => !document.querySelector('[data-testid="sidebar-qr"]'),
    undefined,
    { timeout: 15_000 },
  );
  check(true, "il pulsante sparisce dalla barra appena si toglie la spunta");
  await pg.waitForTimeout(600);
  // ⚠️ Si contano le SCRITTURE, non tutte le chiamate. La lettura parte anche
  // senza account — torna 401, si ignora, e la barra funziona da
  // `localStorage`: e' dichiarata in `RIFIUTI_PREVISTI` insieme a
  // `/api/subscriptions/current` e `/api/brand`, che hanno la stessa forma.
  // La scrittura no: quella partirebbe a ogni clic verso un account che non
  // esiste, ed e' il difetto che questa riga sorveglia.
  check(
    chiamate.filter((c) => c.metodo === "PUT").length === 0,
    `⚠️ senza account NON parte nessuna SCRITTURA verso l'account (${
      chiamate.map((c) => c.metodo).join(" ") || "nessuna chiamata"
    })`,
  );

  // ── A3. LA SCELTA RESTA DOPO UN RICARICAMENTO ────────────────────────────
  await pg.reload({ waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForSelector('[data-testid="sidebar-settings"]', { timeout: 30_000 });
  check(
    (await pg.locator('[data-testid="sidebar-qr"]').count()) === 0,
    "e dopo un ricaricamento il pulsante resta spento, dal browser",
  );
  await pg.context().close();

  // ═══ B) CON L'ACCOUNT: IL GIRO COMPLETO, SULL'EDITOR VERO ════════════════
  // Contesto nuovo: `localStorage` riparte vuoto, ed e' necessario. La difesa
  // del gancio — «se il valore locale e' cambiato da quando ho chiesto, vince
  // chi guarda lo schermo» — scarterebbe giustamente la risposta, e la prova
  // leggerebbe un rifiuto corretto come un difetto.
  rispostaGet = JSON.stringify({ qr: true });
  chiamate = [];
  const pg2 = await apriContesto({ conAccount: true });
  await pg2.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg2.waitForSelector('[data-testid="sidebar-settings"]', { timeout: 30_000 });

  await pg2
    .locator('[data-testid="sidebar-qr"]')
    .waitFor({ state: "visible", timeout: 20_000 });
  check(true, "con l'account la preferenza salvata ARRIVA e si applica alla barra");
  check(
    chiamate.some((c) => c.metodo === "GET"),
    "e la lettura parte davvero, invece di essere saltata",
  );

  // ── B2. UNA SCELTA PARTE VERSO L'ACCOUNT, UNA VOLTA SOLA ─────────────────
  const prima = chiamate.filter((c) => c.metodo === "PUT").length;
  await pg2.locator('[data-testid="sidebar-settings"]').click();
  await pg2.waitForSelector('[data-testid="settings-rail"]', { timeout: 20_000 });
  await pg2.locator('[data-testid="rail-toggle-qr"]').click();
  await pg2.waitForFunction(
    () => !document.querySelector('[data-testid="sidebar-qr"]'),
    undefined,
    { timeout: 15_000 },
  );
  await pg2.waitForTimeout(600);
  const put = chiamate.filter((c) => c.metodo === "PUT");
  check(put.length === prima + 1, `parte UNA scrittura verso l'account (${put.length - prima})`);

  // ⚠️ Il corpo si guarda dentro: una scrittura che parte col valore sbagliato
  // e' peggio di una che non parte, perche' sembra funzionare.
  const corpo = put.length ? JSON.parse(JSON.parse(put[put.length - 1].corpo).valore) : {};
  check(corpo.qr === false, `la scrittura porta la scelta vera (qr = ${corpo.qr})`);
  check(
    Object.keys(corpo).length > 1,
    `e porta anche le altre voci, non solo quella toccata (${Object.keys(corpo).length})`,
  );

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
