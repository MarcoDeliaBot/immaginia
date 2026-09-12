import sharp from "sharp";
import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 135, tranche 1 — «RIMUOVI DALLA MIA RACCOLTA», CON RIPRISTINO (245).
//
// Stesso elenco finto del blocco `tenute` di test-genera-immagini.mjs (due
// immagini, rapporti diversi), pagina /dev/genera-preview (entrato fisso).
// Le rotte della 227 sono FINTE qui: il DELETE conta le chiamate e conserva
// gli URL, il ripristino risponde 200 o 410 secondo il copione.
//
//   (a) conferma accettata: la prima sparisce (1 `li`), UN DELETE, la chiave
//       `generate/u1/2-b.png` viaggia IN CHIARO (niente %2F — D1);
//   (b) il toast porta il bottone «Annulla»: un POST su …/2-b.png/ripristina
//       e le due immagini tornano NELLO STESSO ORDINE;
//   (c) conferma rifiutata: zero DELETE, elenco intatto;
//   (d) DELETE → 404: elenco intatto e toast d'errore;
//   (e) ripristino → 410 (giorni 7): resta tolta e il toast dice «7 giorni».
//
// ⚠️ La pagina è a FONDO SCURO FISSO per scelta (genera-preview/page.tsx):
// UNA sola tema nelle schermate, non due — qui il tema non esiste.
// ─────────────────────────────────────────────────────────────────────────────

const failures = [];
let total = 0;
const check = (condition, message) => {
  total += 1;
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};

const immagineVera = async (width, height) => {
  const dati = await sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 40, g: 60, b: 90 },
    },
  })
    .png()
    .toBuffer();
  return `data:image/png;base64,${dati.toString("base64")}`;
};

const LARGA_VERA = { width: 1232, height: 688 };
const RITRATTO_VERO = { width: 896, height: 1184 };
const IMG_LARGA = await immagineVera(LARGA_VERA.width, LARGA_VERA.height);
const IMG_RITRATTO = await immagineVera(RITRATTO_VERO.width, RITRATTO_VERO.height);

let elenco = [];
const deleteChiamate = [];
const ripristinoChiamate = [];
let deleteStato = 200;
let ripristinoStato = 200;

const browser = await chromium.launch(launchOptions);
const context = await browser.newContext({ viewport: { width: 1440, height: 950 } });
const pg = await context.newPage();

// una sola rotta per tutti i verbi: il dispatch guarda metodo e URL
await pg.route("**/api/ai/immagini**", (r) => {
  const url = r.request().url();
  const metodo = r.request().method();
  if (metodo === "DELETE") {
    deleteChiamate.push(url);
    return r.fulfill({
      status: deleteStato,
      contentType: "application/json",
      body: JSON.stringify(
        deleteStato === 200 ? { ok: true } : { ok: false, error: "non-trovata" },
      ),
    });
  }
  if (url.endsWith("/ripristina")) {
    ripristinoChiamate.push(url);
    return r.fulfill({
      status: ripristinoStato,
      contentType: "application/json",
      body: JSON.stringify(
        ripristinoStato === 200 ? { ok: true } : { error: "scaduto", giorni: 7 },
      ),
    });
  }
  return r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ immagini: elenco }),
  });
});

/** I prompt delle barre, nell'ordine in cui stanno nell'elenco. */
const titoli = async () =>
  pg.locator('[data-testid="genera-tenute"] li p').allTextContents();

/** Clic su «Rimuovi» della prima barra, gestendo prima la conferma. */
const rimuoviPrima = async (accettare) => {
  pg.once("dialog", (d) => (accettare ? d.accept() : d.dismiss()));
  await pg.locator('[data-testid="genera-tenuta-rimuovi"]').first().click();
  await pg.waitForTimeout(400);
};

try {
  await pg.goto(`${BASE_URL}/dev/genera-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForSelector('[data-testid="genera-limits"]', { timeout: 30_000 });

  elenco = [
    { chiave: "generate/u1/2-b.png", url: IMG_LARGA, prompt: "faro sulla scogliera al tramonto", width: LARGA_VERA.width, height: LARGA_VERA.height, createdAt: "2026-08-07T10:00:00Z" },
    { chiave: "generate/u1/1-a.png", url: IMG_RITRATTO, prompt: "volpe rossa nella neve", width: RITRATTO_VERO.width, height: RITRATTO_VERO.height, createdAt: "2026-08-06T10:00:00Z" },
  ];
  await pg.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="genera-tenute"]', { timeout: 30_000 });
  check(
    (await pg.locator('[data-testid="genera-tenute"] li').count()) === 2,
    "le due immagini conservate ci sono",
  );

  // (a) conferma accettata: UNA sparisce, UN DELETE, chiave in chiaro
  await rimuoviPrima(true);
  check(
    (await pg.locator('[data-testid="genera-tenute"] li').count()) === 1,
    "(a) dopo la rimozione resta 1 immagine nell'elenco",
  );
  check(deleteChiamate.length === 1, `(a) un DELETE solo (${deleteChiamate.length})`);
  const urlDelete = deleteChiamate[0] ?? "";
  check(
    urlDelete.includes("generate/u1/2-b.png") && !urlDelete.includes("%2F"),
    "(a) la chiave viaggia in chiaro, barre comprese (niente %2F)",
  );

  // (b) il toast ha «Annulla»: POST al ripristino e ordine ricomposto
  await pg.locator('[data-sonner-toast]').first().waitFor({ state: "visible", timeout: 5_000 });
  const annulla = pg.locator('[data-sonner-toast] button', { hasText: "Annulla" }).first();
  check(await annulla.isVisible(), "(b) il toast porta il bottone «Annulla»");
  await annulla.click();
  await pg.waitForTimeout(500);
  check(ripristinoChiamate.length === 1, `(b) un POST di ripristino (${ripristinoChiamate.length})`);
  check(
    (ripristinoChiamate[0] ?? "").endsWith("/api/ai/immagini/generate/u1/2-b.png/ripristina"),
    "(b) il POST finisce su …/2-b.png/ripristina",
  );
  check(
    (await pg.locator('[data-testid="genera-tenute"] li').count()) === 2,
    "(b) dopo l'«Annulla» le immagini sono di nuovo 2",
  );
  const ordine = await titoli();
  check(
    ordine[0]?.includes("faro") && ordine[1]?.includes("volpe"),
    `(b) tornano NELLO STESSO ORDINE (${ordine.join(" | ")})`,
  );

  // (c) conferma rifiutata: zero DELETE, elenco intatto
  await rimuoviPrima(false);
  check(
    deleteChiamate.length === 1,
    `(c) conferma rifiutata: nessun DELETE nuovo (${deleteChiamate.length})`,
  );
  check(
    (await pg.locator('[data-testid="genera-tenute"] li').count()) === 2,
    "(c) con la conferma rifiutata l'elenco è intatto",
  );

  // (d) DELETE → 404: l'elenco resta com'è e arriva il toast d'errore
  deleteStato = 404;
  await rimuoviPrima(true);
  check(
    (await pg.locator('[data-testid="genera-tenute"] li').count()) === 2,
    "(d) con il 404 l'elenco resta intatto (2 immagini)",
  );
  // i toast si IMPILANO (quelli buoni restano visibili secondi): cerco il
  // testo atteso fra TUTTI, non nell'ultimo del DOM che è il più vecchio
  const toastErrore = pg.locator('[data-sonner-toast]', {
    hasText: "non è più nella tua raccolta",
  });
  await toastErrore.first().waitFor({ state: "visible", timeout: 5_000 }).catch(() => {});
  check(
    (await toastErrore.count()) >= 1,
    "(d) il 404 dice che l'immagine non è più nella raccolta",
  );
  deleteStato = 200;

  // (e) ripristino → 410 «scaduto»: resta tolta e il toast dice i giorni
  ripristinoStato = 410;
  await rimuoviPrima(true);
  check(
    (await pg.locator('[data-testid="genera-tenute"] li').count()) === 1,
    "(e) la rimozione è avvenuta (1 immagine)",
  );
  await pg.locator('[data-sonner-toast] button', { hasText: "Annulla" }).first().click();
  await pg.waitForTimeout(500);
  check(
    (await pg.locator('[data-testid="genera-tenute"] li').count()) === 1,
    "(e) con il 410 l'«Annulla» non reinserisce nulla (1 immagine)",
  );
  const toastScaduto = pg.locator("[data-sonner-toast]", { hasText: "7 giorni" });
  await toastScaduto.first().waitFor({ state: "visible", timeout: 5_000 }).catch(() => {});
  check(
    (await toastScaduto.count()) >= 1,
    "(e) il 410 dice quanti giorni erano (7 giorni nel toast)",
  );
  ripristinoStato = 200;

  // le schermate per la ricevuta: 1440 e 390 — UNA tema sola, la pagina è a
  // fondo scuro fisso per scelta (genera-preview/page.tsx, dichiarato)
  for (const larghezza of [1440, 390]) {
    await pg.setViewportSize({ width: larghezza, height: 950 });
    await pg.waitForTimeout(300);
    await pg.screenshot({ path: `/home/immaginia/prove/245/raccolta-${larghezza}.png` });
  }
} finally {
  await browser.close();
}

console.log(`E2E 245: ${failures.length === 0 ? "VERDE" : "ROSSA"} — ${total - failures.length}/${total}`);
process.exit(failures.length === 0 ? 0 : 1);
