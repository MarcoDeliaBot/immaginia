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
  ciSta,
  misureRidotte,
  pesoLeggibile,
  risparmio,
  spazioDelPiano,
  statoSpazio,
  vaCompressa,
} from "../src/features/storage/quota";

const MB = 1024 * 1024;

test("il Pro ha molto piu' spazio del gratis", () => {
  assert.equal(spazioDelPiano(false), SPAZIO_FREE);
  assert.equal(spazioDelPiano(true), SPAZIO_PRO);
  assert.ok(SPAZIO_PRO > SPAZIO_FREE * 5);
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
