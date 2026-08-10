// Prove del modello di capacità (10/8).
//
// Il difetto che chiudono valeva l'intera vendibilità del Pro: il limite globale
// era 8 GiB per tutto il prodotto mentre il Pro ne vende 25 a testa, quindi il
// primo cliente veniva rifiutato al 32% della sua quota. Clienti che i tetti
// reggevano: **zero**.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  BACINO_AI_GRATUITO,
  BACINO_GRATUITO,
  capacitaAiTotale,
  capacitaImpegnata,
  capacitaTotale,
  costoMensileStimato,
  esenteDalBacino,
} from "@/features/storage/capacita";
import { SPAZIO_PRO, SPAZIO_ULTRA, spazioDelPiano } from "@/features/storage/quota";
import { QUOTE } from "@/features/prezzi/listino";

const NESSUNO = { pro: 0, ultra: 0 };

describe("lo spazio: il bacino gratuito più quello venduto", () => {
  it("senza abbonati la capacità è il solo bacino gratuito", () => {
    assert.equal(capacitaTotale(NESSUNO), BACINO_GRATUITO);
    assert.equal(capacitaImpegnata(NESSUNO), 0);
  });

  it("⚠️ un Pro attivo aggiunge ESATTAMENTE lo spazio che gli abbiamo venduto", () => {
    // La riga che chiude il difetto. E il confronto è con `spazioDelPiano`, non
    // con una costante gemella: due numeri che devono restare uguali sono due
    // numeri che prima o poi divergono.
    assert.equal(capacitaTotale({ pro: 1, ultra: 0 }), BACINO_GRATUITO + SPAZIO_PRO);
    assert.equal(capacitaImpegnata({ pro: 1, ultra: 0 }), spazioDelPiano("pro"));
  });

  it("e un Ultra attivo aggiunge i suoi 100 GiB", () => {
    assert.equal(capacitaTotale({ pro: 0, ultra: 1 }), BACINO_GRATUITO + SPAZIO_ULTRA);
    assert.equal(capacitaImpegnata({ pro: 0, ultra: 1 }), spazioDelPiano("ultra"));
  });

  it("dieci Pro e dieci Ultra: la somma, senza sorprese", () => {
    assert.equal(
      capacitaTotale({ pro: 10, ultra: 10 }),
      BACINO_GRATUITO + 10 * SPAZIO_PRO + 10 * SPAZIO_ULTRA,
    );
  });

  it("⚠️ il primo Pro adesso ci sta, e prima no", () => {
    // Il numero che rende la differenza leggibile: con il tetto vecchio un Pro
    // pieno valeva 3,1 volte lo spazio di tutto il prodotto.
    const unPro = capacitaTotale({ pro: 1, ultra: 0 });
    assert.ok(unPro >= SPAZIO_PRO, "un Pro pieno non entra nemmeno da solo");
    assert.ok(BACINO_GRATUITO < SPAZIO_PRO, "il vecchio tetto era più piccolo di una quota Pro");
  });

  it("numeri storti non gonfiano né sfondano la capacità", () => {
    // ⚠️ Il verso che conta: un `NaN` nella capacità renderebbe ogni confronto
    // `> NaN` falso, cioè **ogni scrittura passerebbe**, per sempre, in silenzio.
    for (const storto of [Number.NaN, -5, Infinity, undefined, null, "3"]) {
      const c = capacitaTotale({ pro: storto as never, ultra: 0 });
      assert.ok(Number.isFinite(c), `capacità non finita con ${String(storto)}`);
      assert.ok(c >= BACINO_GRATUITO, `capacità sotto il bacino con ${String(storto)}`);
    }
    assert.equal(capacitaTotale({ pro: Number.NaN as never, ultra: 0 }), BACINO_GRATUITO);
    assert.equal(capacitaTotale({ pro: 2.7 as never, ultra: 0 }), BACINO_GRATUITO + 2 * SPAZIO_PRO);
  });
});

describe("le operazioni AI: stesso modello", () => {
  it("senza abbonati resta la base gratuita", () => {
    assert.equal(capacitaAiTotale(NESSUNO), BACINO_AI_GRATUITO);
  });

  it("⚠️ ogni abbonato porta le operazioni che gli sono state vendute", () => {
    assert.equal(capacitaAiTotale({ pro: 1, ultra: 0 }), BACINO_AI_GRATUITO + QUOTE.pro.aiMese);
    assert.equal(
      capacitaAiTotale({ pro: 0, ultra: 1 }),
      BACINO_AI_GRATUITO + QUOTE.ultra.aiMese,
    );
    // Cento Pro saturi: prima spegnevano l'AI a tutti al cinquantesimo.
    assert.equal(capacitaAiTotale({ pro: 100, ultra: 0 }), 20_000 + 100 * 400);
  });
});

describe("il costo, sullo spazio OCCUPATO", () => {
  it("sotto la franchigia non si paga niente", () => {
    // È la ragione per cui il modello nuovo non costa nulla finché nessuno
    // riempie: si fattura l'occupato, non il disponibile.
    assert.equal(costoMensileStimato(0), 0);
    assert.equal(costoMensileStimato(5_000_000_000), 0);
    assert.equal(costoMensileStimato(10_000_000_000), 0);
  });

  it("sopra la franchigia si paga la differenza", () => {
    // 110 GB occupati = 100 GB oltre i 10 inclusi = 1,50 $/mese.
    assert.equal(Math.round(costoMensileStimato(110_000_000_000) * 100) / 100, 1.5);
  });

  it("un numero storto non produce un costo negativo o inventato", () => {
    assert.equal(costoMensileStimato(Number.NaN), 0);
    assert.equal(costoMensileStimato(-1), 0);
  });
});

describe("chi paga non lo ferma il bacino gratuito", () => {
  it("⚠️ un abbonato dentro la sua quota è esente dal controllo complessivo", () => {
    // La decisione di Marco, in una riga: se la contabilità va in deriva, il
    // prezzo lo paga la nostra bolletta, non chi ha comprato.
    assert.ok(esenteDalBacino("pro", true));
    assert.ok(esenteDalBacino("ultra", true));
  });

  it("ma chi ha esaurito la SUA quota no, e nemmeno chi non paga", () => {
    assert.ok(!esenteDalBacino("pro", false));
    assert.ok(!esenteDalBacino("gratis", true));
    assert.ok(!esenteDalBacino("", true));
  });
});
