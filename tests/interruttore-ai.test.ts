import assert from "node:assert/strict";
import test from "node:test";

import {
  TETTO_AI_PREDEFINITO,
  percentualeTetto,
  statoAi,
  tettoDa,
} from "../src/features/ai/interruttore";

// ─────────────────────────────────────────────────────────────────────────────
// L'INTERRUTTORE DELL'AI E IL TETTO COMPLESSIVO (blocco L9, 9/8)
//
// La quota per piano protegge da UNA persona che consuma troppo. Non protegge
// da noi: un difetto che rilancia una generazione in ciclo, una campagna che
// porta mille iscritti in un'ora, un modello che cambia prezzo. In tutti e tre
// i casi ogni singola quota è rispettata e il conto totale è comunque fuori
// controllo, perché il limite è per testa e le teste non sono limitate.
//
// Le prove qui sotto coprono le tre cose che, sbagliate, si scoprono dalla
// fattura: l'ordine fra interruttore e tetto, un conto rotto che spegne tutto,
// e una configurazione storta che apre invece di chiudere.
// ─────────────────────────────────────────────────────────────────────────────

test("con tutto a posto l'AI è accesa", () => {
  assert.deepEqual(statoAi({ spenta: "0", tetto: undefined, consumoGlobale: 10 }), {
    acceso: true,
  });
  assert.deepEqual(statoAi({ spenta: undefined, tetto: undefined, consumoGlobale: 0 }), {
    acceso: true,
  });
});

test("l'interruttore a mano spegne, e basta lui", () => {
  const s = statoAi({ spenta: "1", tetto: "999999", consumoGlobale: 0 });
  assert.equal(s.acceso, false);
  assert.equal(s.acceso === false && s.motivo, "spenta-a-mano");
});

test("⚠️ l'interruttore viene PRIMA del tetto, e l'ordine conta", () => {
  // Se un giorno il conto del consumo smettesse di funzionare e tornasse zero,
  // il tetto direbbe «acceso». L'unica cosa che deve continuare a valere in
  // quel caso è la decisione presa da una persona.
  const s = statoAi({ spenta: "1", tetto: "10", consumoGlobale: 0 });
  assert.equal(s.acceso === false && s.motivo, "spenta-a-mano");
});

test("il tetto raggiunto spegne, e dice con quali numeri", () => {
  const s = statoAi({ spenta: "0", tetto: "100", consumoGlobale: 100 });
  assert.equal(s.acceso, false);
  if (s.acceso === false && s.motivo === "tetto-raggiunto") {
    assert.equal(s.consumo, 100);
    assert.equal(s.tetto, 100);
  } else {
    assert.fail("doveva essere il tetto");
  }
  // Un'operazione prima è ancora accesa: la soglia è «raggiunto», non «vicino».
  assert.deepEqual(statoAi({ spenta: "0", tetto: "100", consumoGlobale: 99 }), {
    acceso: true,
  });
});

test("una configurazione storta non apre: torna al predefinito", () => {
  // ⚠️ Il verso è tutto. Un tetto vuoto, negativo o scritto male non deve
  // valere «infinito»: varrebbe dire che chi sbaglia a scrivere una casella
  // spegne la protezione senza accorgersene.
  for (const brutto of [undefined, "", "   ", "0", "-5", "molto", "NaN"]) {
    assert.equal(tettoDa(brutto), TETTO_AI_PREDEFINITO, String(brutto));
  }
  assert.equal(tettoDa("500"), 500);
  assert.equal(tettoDa(" 2500 "), 2500);
  // I decimali si troncano: mezze operazioni non esistono.
  assert.equal(tettoDa("99.9"), 99);
});

test("un conto rotto non spegne tutto il prodotto", () => {
  // Il verso opposto al precedente, e per la stessa ragione: spegnere l'AI a
  // tutti per un dato che non sappiamo leggere sarebbe far pagare agli utenti
  // un problema nostro. È la stessa scelta già fatta per la quota per piano.
  for (const brutto of [Number.NaN, Number.POSITIVE_INFINITY, -1]) {
    assert.deepEqual(
      statoAi({ spenta: "0", tetto: "100", consumoGlobale: brutto }),
      { acceso: true },
      String(brutto),
    );
  }
});

test("la barra del tetto non va sopra cento né sotto zero", () => {
  assert.equal(percentualeTetto(0, "200"), 0);
  assert.equal(percentualeTetto(100, "200"), 50);
  assert.equal(percentualeTetto(200, "200"), 100);
  // Si può sforare: il tetto ferma le operazioni nuove, non annulla quelle
  // già fatte. La barra deve mostrarlo senza rompersi.
  assert.equal(percentualeTetto(5_000, "200"), 100);
  assert.equal(percentualeTetto(-3, "200"), 0);
});

test("senza tetto configurato vale quello predefinito, che è dichiarato", () => {
  // 20.000 operazioni ≈ 100 € al mese, con la mezza-centesimo a operazione
  // dichiarata in `features/premi/premi.ts`. Se un giorno cambiasse senza che
  // nessuno l'abbia deciso, questa riga lo dice.
  assert.equal(TETTO_AI_PREDEFINITO, 20_000);
  assert.equal(percentualeTetto(10_000, undefined), 50);
});
