// Prove dei PREMI: codici invito e beta tester (30/7).
//
// Qui un errore non e' un difetto: e' denaro. Un tetto che non si applica, un
// codice che si puo' usare su se' stessi, un premio che scatta all'iscrizione
// invece che al pagamento — ognuna di queste cose trasforma un programma di
// crescita in una stampante di abbonamenti gratis, e nessuna da' errore.
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  LUNGHEZZA_CODICE,
  MESI_PER_INVITO,
  MOTIVO_INVITO,
  SCALA_BETA,
  TETTO_MESI_INVITI,
  codiceDaByte,
  codiceValido,
  mesiBeta,
  mesiDisponibili,
  mesiInviti,
  mesiTotali,
  normalizzaCodice,
  prossimoScalino,
  puoUsareCodice,
} from "../src/features/premi/premi";

// ═══ LA SCALA DEI BETA TESTER ═════════════════════════════════════════════

test("la scala e' quella decisa da Marco: 2 → 3 mesi, 5 → 12 mesi", () => {
  assert.deepEqual(SCALA_BETA, [
    { segnalazioni: 2, mesi: 3 },
    { segnalazioni: 5, mesi: 12 },
  ]);
});

test("sotto il primo scalino non si prende niente", () => {
  assert.equal(mesiBeta(0), 0);
  assert.equal(mesiBeta(1), 0);
});

test("i due scalini", () => {
  assert.equal(mesiBeta(2), 3);
  assert.equal(mesiBeta(4), 3);
  assert.equal(mesiBeta(5), 12);
});

test("E' A SCALINI, NON CUMULATIVA: cinque danno dodici, non quindici", () => {
  // Sommare i due premi renderebbe il secondo scalino un «di piu'» invece di
  // un traguardo, e il conto non tornerebbe con quello che e' stato promesso.
  assert.equal(mesiBeta(5), 12);
  assert.notEqual(mesiBeta(5), 15);
});

test("oltre l'ultimo scalino non cresce piu'", () => {
  assert.equal(mesiBeta(50), 12);
});

test("si dice quante ne mancano al prossimo traguardo", () => {
  assert.deepEqual(prossimoScalino(0), { mancano: 2, mesi: 3 });
  assert.deepEqual(prossimoScalino(2), { mancano: 3, mesi: 12 });
  assert.deepEqual(prossimoScalino(4), { mancano: 1, mesi: 12 });
  assert.equal(prossimoScalino(5), null);
});

// ═══ GLI INVITI ═══════════════════════════════════════════════════════════

test("un mese per ogni amico che paga", () => {
  assert.equal(mesiInviti(0), 0);
  assert.equal(mesiInviti(3), 3 * MESI_PER_INVITO);
});

test("IL TETTO SI APPLICA DAVVERO", () => {
  // Senza, un solo canale grosso azzera l'incasso di un anno intero.
  assert.equal(mesiInviti(100), TETTO_MESI_INVITI);
  assert.equal(mesiInviti(12), TETTO_MESI_INVITI);
});

test("numeri assurdi non producono premi assurdi", () => {
  assert.equal(mesiInviti(-5), 0);
  assert.equal(mesiInviti(2.7), 2);
});

test("i due programmi si sommano fra loro", () => {
  // Sono cose diverse: uno premia chi porta clienti, l'altro chi migliora il
  // prodotto. Chi fa entrambe merita entrambi.
  assert.equal(mesiTotali(3, 5), 3 + 12);
  assert.equal(mesiTotali(0, 0), 0);
  assert.equal(mesiTotali(100, 5), TETTO_MESI_INVITI + 12);
});

// ═══ I MESI SPESI (9/8) ═══════════════════════════════════════════════════
//
// Il difetto che queste prove chiudono valeva un abbonamento gratis a tempo
// indeterminato: il saldo si ricalcolava dal maturato a ogni cassa aperta,
// quindi disdire e riabbonarsi produceva un secondo buono dello stesso valore.

test("i mesi gia' incassati si sottraggono dal saldo", () => {
  assert.equal(mesiDisponibili(3, 0, 0), 3);
  assert.equal(mesiDisponibili(3, 0, 1), 2);
  assert.equal(mesiDisponibili(3, 0, 3), 0);
});

test("⚠️ chi ha speso tutto NON riparte dal maturato", () => {
  // La riga che chiude il difetto. `mesiTotali` risponde ancora 3 — e' la
  // storia di quello che ha fatto, e non cala; ma alla cassa non deve arrivare
  // nessun buono, o e' il secondo regalo per lo stesso merito.
  assert.equal(mesiTotali(3, 0), 3);
  assert.equal(mesiDisponibili(3, 0, 3), 0);
});

test("un rimborso dopo una spesa porta a zero, non sotto zero", () => {
  // Tre maturati e tre spesi; poi un rimborso toglie un invito pagante. Il
  // maturato scende a 2, lo speso resta 3 — il buono era stato usato davvero.
  // Il saldo giusto e' zero: un numero negativo, moltiplicato per un prezzo,
  // e' uno sconto al contrario.
  assert.equal(mesiDisponibili(2, 0, 3), 0);
});

test("⚠️ su uno speso che non torna NON si da' il buono", () => {
  // Al contrario di `mesiInviti(-5) === 0`, dove lo scarto e' a favore di chi
  // legge. Qui «non so quanto hai speso» trattato come «non hai speso niente»
  // e' il difetto stesso: saldo pieno, secondo buono, abbonamento gratis. Non
  // darlo e' reversibile — il merito resta nel registro; darlo due volte no.
  assert.equal(mesiDisponibili(3, 0, Number.NaN), 0);
  assert.equal(mesiDisponibili(3, 0, Number.POSITIVE_INFINITY), 0);
  assert.equal(mesiDisponibili(3, 0, -5), 0);
  // Mezzo mese speso conta come zero: la frazione, quella si', si arrotonda a
  // favore di chi ha il premio.
  assert.equal(mesiDisponibili(3, 0, 0.9), 3);
});

test("il tetto resta sul maturato, e la spesa lavora dopo", () => {
  // Cento inviti paganti valgono comunque dodici mesi; spesi due, ne restano
  // dieci. Se la spesa si applicasse prima del tetto, spendere non costerebbe
  // niente a chi e' oltre il tetto.
  assert.equal(mesiDisponibili(100, 0, 2), TETTO_MESI_INVITI - 2);
});

// ═══ IL CODICE ════════════════════════════════════════════════════════════

test("il codice ha la lunghezza giusta", () => {
  assert.equal(codiceDaByte(new Uint8Array([1, 2, 3, 4, 5, 6, 7])).length, LUNGHEZZA_CODICE);
});

test("NIENTE O/0/I/1/L: un codice si detta al telefono", () => {
  // Un codice che non si riesce a ridigitare e' un invito che non arriva.
  const byte = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 0; i < 200; i++) {
    const c = codiceDaByte(byte.slice(i, i + LUNGHEZZA_CODICE));
    assert.ok(!/[O0I1L]/.test(c), `${c} contiene un carattere ambiguo`);
  }
});

test("byte mancanti non producono un codice corto", () => {
  assert.equal(codiceDaByte([1, 2]).length, LUNGHEZZA_CODICE);
  assert.equal(codiceDaByte([]).length, LUNGHEZZA_CODICE);
});

test("un codice scritto a mano si ripulisce", () => {
  assert.equal(normalizzaCodice(" abc-defg "), "ABCDEFG");
  assert.equal(normalizzaCodice("abc defg"), "ABCDEFG");
  assert.equal(normalizzaCodice(null), "");
});

test("la forma si riconosce, ed e' un'altra cosa dall'esistere", () => {
  assert.equal(codiceValido("ABCDEFG"), true);
  assert.equal(codiceValido("ABCDEF"), false, "troppo corto");
  assert.equal(codiceValido("ABCDEF0"), false, "carattere non ammesso");
  assert.equal(codiceValido(""), false);
});

// ═══ CHI PUÒ USARE UN CODICE ══════════════════════════════════════════════

const base = {
  codice: "ABCDEFG",
  proprietarioCodice: "u1",
  chiLoUsa: "u2",
  haGiaUsatoUnCodice: false,
  eNuovo: true,
};

test("il caso normale funziona", () => {
  assert.equal(puoUsareCodice(base), "ok");
});

test("NON CI SI INVITA DA SOLI", () => {
  // Senza questo, il programma e' una stampante di mesi gratis.
  assert.equal(puoUsareCodice({ ...base, chiLoUsa: "u1" }), "codice-tuo");
});

test("un codice per persona", () => {
  assert.equal(puoUsareCodice({ ...base, haGiaUsatoUnCodice: true }), "gia-usato");
});

test("CHI HA GIA' UN ABBONAMENTO NON E' UN INVITO", () => {
  // E' un cliente che ci costa un mese.
  assert.equal(puoUsareCodice({ ...base, eNuovo: false }), "non-nuovo");
});

test("un codice inesistente si rifiuta prima di tutto il resto", () => {
  assert.equal(puoUsareCodice({ ...base, proprietarioCodice: null }), "codice-non-valido");
  assert.equal(puoUsareCodice({ ...base, codice: "xx" }), "codice-non-valido");
});

test("ogni rifiuto ha una spiegazione leggibile", () => {
  for (const [esito, testo] of Object.entries(MOTIVO_INVITO)) {
    if (esito === "ok") continue;
    assert.ok(testo.length > 20, `${esito}: «${testo}»`);
  }
});
