// Prove dello SPAZIO e della COMPRESSIONE (31/7).
//
// Fino a oggi non c'era nessun limite: un account gratuito poteva caricare
// all'infinito, e con la pubblicita' accesa sarebbero stati gigabyte pagati da
// noi senza che nessuno se ne accorgesse fino alla fattura. Qui si prova che il
// limite esista davvero, e che la compressione non rovini niente per farlo
// rispettare.
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  LATO_MASSIMO,
  SPAZIO_FREE,
  SPAZIO_PRO,
  SPAZIO_ULTRA,
  ciSta,
  misureRidotte,
  pesoLeggibile,
  risparmio,
  spazioDelPiano,
  statoSpazio,
  vaCompressa,
} from "../src/features/storage/quota";
import { QUOTE } from "../src/features/prezzi/listino";
import { PIANI } from "../src/features/subscriptions/piani";

const MB = 1024 * 1024;

test("i tre piani hanno tre spazi diversi, e crescono", () => {
  assert.equal(spazioDelPiano("gratis"), SPAZIO_FREE);
  assert.equal(spazioDelPiano("pro"), SPAZIO_PRO);
  assert.equal(spazioDelPiano("ultra"), SPAZIO_ULTRA);
  assert.ok(SPAZIO_FREE < SPAZIO_PRO && SPAZIO_PRO < SPAZIO_ULTRA);
});

test("un piano sconosciuto ricade sul gratis, non sul piu' generoso", () => {
  // ⚠️ Il verso dell'errore conta. Se un piano nuovo o un valore sporco
  // ricadesse sull'Ultra, un guasto regalerebbe 100 GB a chiunque; ricadendo
  // sul gratis, al massimo qualcuno si lamenta e lo si vede subito.
  assert.equal(spazioDelPiano("premium"), SPAZIO_FREE);
  assert.equal(spazioDelPiano(""), SPAZIO_FREE);
});

test("i numeri sono quelli decisi da Marco l'8/8", () => {
  // ⚠️ Non e' un doppione dell'implementazione: e' il punto in cui una
  // modifica silenziosa alla quota diventa un rosso. I 5 GB del Pro erano
  // stati proposti senza nessun conto sotto, e nessuno se n'e' accorto per
  // otto giorni — un numero che vale soldi si ancora.
  assert.equal(SPAZIO_FREE, 500 * MB, "gratis: 500 MB");
  assert.equal(SPAZIO_PRO, 25 * 1024 * MB, "Pro: 25 GB");
  assert.equal(SPAZIO_ULTRA, 100 * 1024 * MB, "Ultra: 100 GB");
});

test("l'Ultra costa in spazio meno del 12% del suo ricavo netto", () => {
  // Il conto che regge la decisione, scritto come prova invece che come
  // commento: 0,014 EUR per GB al mese, Ultra 14,99 EUR IVA inclusa.
  const COSTO_GB = 0.014;
  const nettoUltra = 14.99 / 1.22;
  const costoPieno = (SPAZIO_ULTRA / (1024 * MB)) * COSTO_GB;
  assert.ok(costoPieno / nettoUltra < 0.12, `${costoPieno.toFixed(2)} EUR su ${nettoUltra.toFixed(2)}`);

  const nettoPro = 7.9 / 1.22;
  const costoPro = (SPAZIO_PRO / (1024 * MB)) * COSTO_GB;
  assert.ok(costoPro / nettoPro < 0.06, `${costoPro.toFixed(2)} EUR su ${nettoPro.toFixed(2)}`);
});

test("la percentuale e' intera e non sfora il cento", () => {
  assert.equal(statoSpazio(250 * MB, 500 * MB).perc, 50);
  assert.equal(statoSpazio(900 * MB, 500 * MB).perc, 100, "oltre il pieno resta 100");
});

test("SI AVVISA ALL'80%, non quando e' troppo tardi", () => {
  // Avvisare quando mancano venti megabyte non e' avvisare: e' comunicare un
  // fatto compiuto. All'80% c'e' ancora il tempo di fare pulizia.
  assert.equal(statoSpazio(79 * MB, 100 * MB).quasiPieno, false);
  assert.equal(statoSpazio(80 * MB, 100 * MB).quasiPieno, true);
});

test("«pieno» vuol dire pieno", () => {
  assert.equal(statoSpazio(99 * MB, 100 * MB).pieno, false);
  assert.equal(statoSpazio(100 * MB, 100 * MB).pieno, true);
});

test("numeri assurdi non aprono lo spazio a chiunque", () => {
  assert.equal(statoSpazio(NaN, 100 * MB).usato, 0);
  assert.equal(statoSpazio(-5, 100 * MB).usato, 0);
  assert.equal(statoSpazio(10, 0).totale, SPAZIO_FREE, "un totale zero ricade sul piano gratis");
});

test("IL CONTROLLO SI FA PRIMA DI CARICARE", () => {
  // Un file gia' salito e poi rifiutato e' banda pagata due volte e un'attesa
  // buttata via.
  assert.equal(ciSta(90 * MB, 100 * MB, 5 * MB), true);
  assert.equal(ciSta(90 * MB, 100 * MB, 20 * MB), false);
  assert.equal(ciSta(100 * MB, 100 * MB, 1), false);
});

// ═══ LE MISURE ════════════════════════════════════════════════════════════

test("UN'IMMAGINE PICCOLA NON SI TOCCA", () => {
  // Ingrandirla per «uniformita'» la peggiorerebbe e la farebbe pesare di piu':
  // l'opposto di quello che serve.
  assert.deepEqual(misureRidotte(800, 600), { w: 800, h: 600, ridotta: false });
});

test("si riduce il lato lungo, e le proporzioni restano", () => {
  const r = misureRidotte(6000, 4000);
  assert.equal(r.w, LATO_MASSIMO);
  assert.equal(r.ridotta, true);
  // 6000x4000 e' 3:2; dopo deve restare 3:2.
  assert.ok(Math.abs(r.w / r.h - 6000 / 4000) < 0.01, `${r.w}x${r.h}`);
});

test("vale anche in verticale", () => {
  const r = misureRidotte(3000, 9000);
  assert.equal(r.h, LATO_MASSIMO);
  assert.ok(r.w < r.h);
});

test("mai una misura zero: un'immagine larga zero non esiste", () => {
  const r = misureRidotte(10000, 3);
  assert.ok(r.w >= 1 && r.h >= 1, `${r.w}x${r.h}`);
});

// ═══ COSA SI COMPRIME ═════════════════════════════════════════════════════

test("LE GIF NON SI COMPRIMONO: si perderebbe l'animazione", () => {
  // Chi carica una GIF la carica per quella. Una perdita silenziosa di
  // contenuto e' peggio di un file grande.
  assert.equal(
    vaCompressa({ tipo: "image/gif", pro: false, compressioneAttiva: true }),
    false,
  );
});

test("foto e disegni si comprimono", () => {
  for (const t of ["image/jpeg", "image/png", "image/webp"]) {
    assert.equal(vaCompressa({ tipo: t, pro: false, compressioneAttiva: true }), true, t);
  }
});

test("IL GRATIS NON PUO' SPEGNERLA", () => {
  // E' la ragione per cui il limite basta: senza compressione, 500 MB sono
  // quaranta foto da telefono.
  assert.equal(
    vaCompressa({ tipo: "image/jpeg", pro: false, compressioneAttiva: false }),
    true,
  );
});

test("il Pro si', ed e' una scelta che paga in spazio", () => {
  assert.equal(
    vaCompressa({ tipo: "image/jpeg", pro: true, compressioneAttiva: false }),
    false,
  );
  assert.equal(
    vaCompressa({ tipo: "image/jpeg", pro: true, compressioneAttiva: true }),
    true,
  );
});

test("quello che non e' un'immagine non passa di qui", () => {
  assert.equal(
    vaCompressa({ tipo: "application/pdf", pro: false, compressioneAttiva: true }),
    false,
  );
});

// ═══ I NUMERI CHE SI LEGGONO ══════════════════════════════════════════════

test("i pesi si scrivono come li scriverebbe una persona", () => {
  assert.equal(pesoLeggibile(800 * 1024), "800 kB");
  assert.equal(pesoLeggibile(12 * MB), "12,0 MB");
  assert.equal(pesoLeggibile(2 * 1024 * MB), "2,0 GB");
  assert.equal(pesoLeggibile(0), "1 kB", "mai «0 kB»: un file esiste");
});

test("il risparmio si dice solo quando c'e' stato", () => {
  assert.equal(risparmio(12 * MB, 800 * 1024), 93);
  assert.equal(risparmio(100, 120), 0, "se e' peggiorato non si vanta");
  assert.equal(risparmio(0, 0), 0);
});

test("⚠️ il codice e il listino canonico dicono lo stesso numero", () => {
  // L'anello che mancava, e serviva subito: l'8/8 due sessioni hanno chiuso
  // la voce 84 insieme, una portando il Pro a 25 GB in `quota.ts` e in
  // `prezzi.ts`, l'altra lasciando `listino.ts` — la sorgente canonica del
  // blocco 1 — fermo a 5.000 MB. Il prodotto si e' ritrovato con due verita'
  // sullo spazio del Pro, che e' esattamente la forma del difetto che la
  // voce 84 era.
  //
  // ⚠️ Si pretende l'UGUAGLIANZA, non «almeno tanto». Una prima stesura
  // chiedeva solo di consegnare non meno del promesso: sarebbe stata verde
  // con 25 GB nel codice e 5 GB nel listino, cioe' cieca proprio al caso che
  // l'ha resa necessaria. Le unita' si allineano qui: il listino conta in
  // MB decimali, il codice in MiB, e la conversione e' esplicita.
  for (const piano of PIANI) {
    const promessiMB = QUOTE[piano].spazioMB;
    const datiMB = Math.round(spazioDelPiano(piano) / (1024 * 1024));
    const attesiMB = promessiMB < 1_000 ? promessiMB : Math.round(promessiMB / 1_000) * 1_024;
    assert.equal(
      datiMB,
      attesiMB,
      `${piano}: il listino promette ${promessiMB} MB (= ${attesiMB} MiB), il codice ne da' ${datiMB}`,
    );
  }
});
