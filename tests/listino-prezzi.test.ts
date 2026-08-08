import assert from "node:assert/strict";
import test from "node:test";

import {
  NOMI_VARIABILI_PREZZO,
  VARIABILI_PREZZO,
  LISTINO,
} from "../src/features/prezzi/listino";
import {
  type Ambiente,
  eUnNostroPrezzoIn,
  fasciaDaPriceIdIn,
  pianoDaPrezzoIn,
  prezziConfiguratiIn,
  prezziDuplicatiIn,
  risolviPrezzoIn,
} from "../src/features/prezzi/listino-prezzi";

// ─────────────────────────────────────────────────────────────────────────────
// LE REGOLE CHE DECIDONO QUANTO PAGA UN CLIENTE (8/8, blocco 4)
//
// ⚠️ Fino a oggi queste funzioni avevano **zero prove**, e non per pigrizia: la
// loro unica casa era `listino-server.ts`, che comincia con `server-only` —
// una riga che fuori da Next non si risolve, quindi nessun test poteva
// importarla (`Cannot find module 'server-only'`, misurato). La logica è stata
// spostata in un modulo puro che riceve l'ambiente come argomento, e qui gli si
// dà una tabella finta.
//
// Fino a oggi l'unica rete era un controllo che confronta il TESTO del
// sorgente. Per una cosa che tocca i soldi non basta: un controllo sul testo
// dice che la riga è scritta, non che la riga è giusta.
// ─────────────────────────────────────────────────────────────────────────────

/** Un ambiente finto dove ogni variabile vale «price_<nome minuscolo>». */
const AMBIENTE: Ambiente = Object.fromEntries(
  NOMI_VARIABILI_PREZZO.map((n) => [n, `price_${n.toLowerCase()}`]),
);

const VUOTO: Ambiente = {};

test("⚠️ controllo positivo: senza ambiente non risolve niente", () => {
  // Se questa prova non ci fosse, tutte le altre potrebbero passare su un
  // modulo che torna sempre `null`. È il difetto della «verifica che passa per
  // il motivo sbagliato», applicato a un intero file di prove.
  assert.equal(risolviPrezzoIn(VUOTO, "pro", "mensile", "primi500"), null);
  assert.equal(pianoDaPrezzoIn(VUOTO, "price_qualunque"), "pro"); // il ripiego, non il riconoscimento
  assert.equal(eUnNostroPrezzoIn(VUOTO, "price_qualunque"), false);
  assert.deepEqual(prezziConfiguratiIn(VUOTO).pronti, []);
  assert.equal(prezziConfiguratiIn(VUOTO).mancanti.length, 8);
});

test("tutte e otto le combinazioni prendono la loro variabile, e la cifra giusta", () => {
  const attese: [Parameters<typeof risolviPrezzoIn>[1], Parameters<typeof risolviPrezzoIn>[2], Parameters<typeof risolviPrezzoIn>[3], number][] = [
    ["pro", "mensile", "primi500", LISTINO.pro.primi500.mensile],
    ["pro", "annuale", "primi500", LISTINO.pro.primi500.annuale],
    ["pro", "mensile", "primoAnno", LISTINO.pro.primoAnno.mensile],
    ["pro", "annuale", "primoAnno", LISTINO.pro.primoAnno.annuale],
    ["pro", "mensile", "rinnovo", LISTINO.pro.rinnovo.mensile],
    ["pro", "annuale", "rinnovo", LISTINO.pro.rinnovo.annuale],
    ["ultra", "mensile", "rinnovo", LISTINO.ultra.mensile],
    ["ultra", "annuale", "rinnovo", LISTINO.ultra.annuale],
  ];
  for (const [piano, periodicita, fase, centesimi] of attese) {
    const r = risolviPrezzoIn(AMBIENTE, piano, periodicita, fase);
    assert.ok(r, `${piano}/${periodicita}/${fase} non risolve`);
    assert.equal(r.centesimi, centesimi, `${piano}/${periodicita}/${fase}: cifra sbagliata`);
    assert.equal(r.priceId, AMBIENTE[r.variabile]);
  }
});

test("⚠️ l'Ultra ignora la fase, e non prende per sbaglio un prezzo del Pro", () => {
  // L'Ultra non ha fasce: chiedergli «primi500» non deve farlo scivolare sulla
  // promozione del Pro, che costa un terzo.
  const a = risolviPrezzoIn(AMBIENTE, "ultra", "mensile", "primi500");
  const b = risolviPrezzoIn(AMBIENTE, "ultra", "mensile", "rinnovo");
  assert.deepEqual(a, b);
  assert.equal(a?.variabile, VARIABILI_PREZZO.ultra.mensile);
  assert.equal(a?.centesimi, LISTINO.ultra.mensile);
});

test("il piano gratuito non ha un prezzo da comprare", () => {
  assert.equal(risolviPrezzoIn(AMBIENTE, "gratis", "mensile"), null);
  assert.equal(risolviPrezzoIn(AMBIENTE, "gratis", "annuale"), null);
});

test("⚠️ un prezzo che manca torna null: si rifiuta, non si ripiega", () => {
  // È la regola scritta nel modulo, ed è la differenza fra «non si può
  // comprare» e «hai pagato una cifra diversa da quella che avevi letto».
  const meno = { ...AMBIENTE };
  delete meno[VARIABILI_PREZZO.pro.primi500.annuale];
  assert.equal(risolviPrezzoIn(meno, "pro", "annuale", "primi500"), null);
  // e non è che sia sparito tutto: le altre fasce rispondono ancora.
  assert.ok(risolviPrezzoIn(meno, "pro", "annuale", "primoAnno"));
});

test("una variabile con solo spazi dentro vale come mancante", () => {
  const sporco = { ...AMBIENTE, [VARIABILI_PREZZO.ultra.mensile]: "   " };
  assert.equal(risolviPrezzoIn(sporco, "ultra", "mensile"), null);
  assert.ok(prezziConfiguratiIn(sporco).mancanti.includes(VARIABILI_PREZZO.ultra.mensile));
});

test("ogni prezzo si riconosce indietro come la fascia da cui è nato", () => {
  // Il giro completo: piano+periodicità+fase → identificativo → di nuovo
  // piano+periodicità+fase. È quello che fa il webhook per sapere, al rinnovo,
  // se ha davanti uno dei primi 500 o un cliente normale.
  for (const periodicita of ["mensile", "annuale"] as const) {
    for (const fase of ["primi500", "primoAnno", "rinnovo"] as const) {
      const r = risolviPrezzoIn(AMBIENTE, "pro", periodicita, fase);
      assert.ok(r);
      assert.deepEqual(fasciaDaPriceIdIn(AMBIENTE, r.priceId), {
        piano: "pro",
        periodicita,
        fase,
      });
    }
    const u = risolviPrezzoIn(AMBIENTE, "ultra", periodicita);
    assert.ok(u);
    assert.deepEqual(fasciaDaPriceIdIn(AMBIENTE, u.priceId), {
      piano: "ultra",
      periodicita,
      fase: "rinnovo",
    });
  }
});

test("un identificativo estraneo non è dei nostri, e non ha una fascia", () => {
  assert.equal(eUnNostroPrezzoIn(AMBIENTE, "price_di_un_altro_progetto"), false);
  assert.equal(fasciaDaPriceIdIn(AMBIENTE, "price_di_un_altro_progetto"), null);
  assert.equal(eUnNostroPrezzoIn(AMBIENTE, ""), false);
});

test("⚠️ due variabili con lo stesso valore vengono segnalate", () => {
  // Lo scenario vero: otto righe che si somigliano, incollate a mano nel
  // pannello di Vercel. Sbagliarne una è la cosa più probabile di tutta la
  // procedura, e senza questo controllo sarebbe muta — il checkout aprirebbe
  // una sessione valida che addebita la cifra di un'altra fascia.
  assert.deepEqual(prezziDuplicatiIn(AMBIENTE), [], "l'ambiente giusto non ha doppioni");

  const sbagliato = {
    ...AMBIENTE,
    [VARIABILI_PREZZO.pro.primi500.mensile]: AMBIENTE[VARIABILI_PREZZO.pro.rinnovo.mensile],
  };
  const gruppi = prezziDuplicatiIn(sbagliato);
  assert.equal(gruppi.length, 1);
  assert.deepEqual(
    [...gruppi[0]].sort(),
    [VARIABILI_PREZZO.pro.primi500.mensile, VARIABILI_PREZZO.pro.rinnovo.mensile].sort(),
  );
});

test("chi ha pagato prima della correzione non perde l'abbonamento", () => {
  // Le righe scritte fino all'8/8 contengono un identificativo di PRODOTTO
  // (`prod_…`), perché il webhook salvava il campo sbagliato. Non si riconosce
  // come nostro — giustamente — e il ripiego lo tratta come «pro», che è quello
  // che era prima. Cancellare l'accesso a chi paga per far tornare i conti a
  // una funzione nuova sarebbe il baratto sbagliato.
  assert.equal(pianoDaPrezzoIn(AMBIENTE, "prod_vecchio"), "pro");
  assert.equal(fasciaDaPriceIdIn(AMBIENTE, "prod_vecchio"), null);
  // e la vecchia variabile dell'Ultra continua a funzionare finché esiste
  const conVecchia = { ...AMBIENTE, STRIPE_PRICE_ID_ULTRA: "price_ultra_di_prima" };
  assert.equal(pianoDaPrezzoIn(conVecchia, "price_ultra_di_prima"), "ultra");
});

test("il piano si legge dall'identificativo nuovo, non dal ripiego", () => {
  const proPromo = risolviPrezzoIn(AMBIENTE, "pro", "mensile", "primi500");
  const ultraAnno = risolviPrezzoIn(AMBIENTE, "ultra", "annuale");
  assert.ok(proPromo && ultraAnno);
  assert.equal(pianoDaPrezzoIn(AMBIENTE, proPromo.priceId), "pro");
  // ⚠️ La riga che prima era IMPOSSIBILE: `pianoDelPrezzo` conosceva una sola
  // variabile dell'Ultra e rispondeva «pro» a tutto il resto, quindi chi
  // comprava l'Ultra annuale risultava Pro. Senza nessun errore.
  assert.equal(pianoDaPrezzoIn(AMBIENTE, ultraAnno.priceId), "ultra");
  assert.equal(pianoDaPrezzoIn(AMBIENTE, null), null);
  assert.equal(pianoDaPrezzoIn(AMBIENTE, ""), null);
});

test("i nomi delle otto variabili sono davvero otto, e tutti diversi", () => {
  assert.equal(NOMI_VARIABILI_PREZZO.length, 8);
  assert.equal(new Set(NOMI_VARIABILI_PREZZO).size, 8);
  assert.deepEqual(prezziConfiguratiIn(AMBIENTE).mancanti, []);
  assert.equal(prezziConfiguratiIn(AMBIENTE).pronti.length, 8);
});
