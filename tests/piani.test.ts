// Prove dei tre piani (3/8).
//
// ── COSA GUARDANO DAVVERO ──
// Non «il massimo funziona»: quello è il caso facile. Guardano le due cose che
// una revisione ha bocciato nella prima stesura, e che sono la ragione per cui
// questo modulo esiste in questa forma:
//
//   1. che si possa DECLASSARE. La prima versione prendeva il massimo fra tutte
//      le fonti, e con quella regola un admin che sceglieva «gratis» per un
//      abbonato non otteneva niente: `max(gratis, ultra) = ultra`. Nessun
//      errore, nessun log, e l'unica via d'uscita sarebbe stata cancellare
//      l'abbonamento su Stripe — l'azione più distruttiva possibile, presa
//      perché quella giusta non funzionava.
//
//   2. che la SCADENZA sia riproducibile. `adesso` si passa da fuori proprio
//      per poter provare il giorno esatto: con `Date.now()` dentro, il caso
//      limite sarebbe irriproducibile e nessuno lo verificherebbe mai.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  PIANI,
  ePiano,
  livelloDi,
  pianoDelPrezzo,
  pianoPagante,
  pianoPiuAlto,
  risolviPiano,
  spiegaFonte,
} from "@/features/subscriptions/piani";

const T = (giorni: number) => new Date(Date.UTC(2026, 7, 3) + giorni * 86_400_000);
const ORA = T(0).getTime();

describe("i tre piani", () => {
  it("l'ordine dell'elenco è la gerarchia", () => {
    assert.deepEqual([...PIANI], ["gratis", "pro", "ultra"]);
    assert.ok(livelloDi("gratis") < livelloDi("pro"));
    assert.ok(livelloDi("pro") < livelloDi("ultra"));
  });

  it("riconosce solo i tre nomi veri", () => {
    assert.equal(ePiano("ultra"), true);
    assert.equal(ePiano("Ultra"), false); // le maiuscole non passano: è un id, non un'etichetta
    assert.equal(ePiano("premium"), false);
    assert.equal(ePiano(null), false);
  });

  it("il più alto fra due", () => {
    assert.equal(pianoPiuAlto("gratis", "pro"), "pro");
    assert.equal(pianoPiuAlto("ultra", "pro"), "ultra");
    assert.equal(pianoPiuAlto("pro", "pro"), "pro");
  });
});

describe("chi vince, fra le ragioni per avere un piano", () => {
  it("senza nessuna ragione si è gratis, e lo dice", () => {
    const r = risolviPiano({}, ORA);
    assert.equal(r.piano, "gratis");
    assert.equal(r.fonte, "nessuna");
  });

  it("la beta aperta dà il massimo, non metà", () => {
    // Durante la beta il prodotto è tutto gratuito: dare «pro» sarebbe una
    // promessa a metà, e il giorno che la beta si chiude questa fonte sparisce
    // da sola.
    const r = risolviPiano({ beta: true }, ORA);
    assert.equal(r.piano, "ultra");
    assert.equal(r.fonte, "beta");
  });

  it("fra due regali vince il più generoso", () => {
    const r = risolviPiano({ stripe: "pro", allowlist: true }, ORA);
    assert.equal(r.piano, "ultra");
    assert.equal(r.fonte, "allowlist");
  });

  it("l'abbonamento pagato vale quando è l'unica ragione", () => {
    const r = risolviPiano({ stripe: "pro" }, ORA);
    assert.equal(r.piano, "pro");
    assert.equal(r.fonte, "stripe");
  });

  // ⚠️ LE DUE PROVE PER CUI QUESTO MODULO È FATTO COSÌ ────────────────────────

  it("una decisione del pannello vince ANCHE VERSO IL BASSO", () => {
    // Il difetto della prima stesura, in una riga: con il massimo fra le fonti
    // questo tornava «ultra» e la tendina dell'admin non faceva niente.
    const r = risolviPiano(
      { assegnato: { piano: "gratis", scadeIl: null }, stripe: "ultra", beta: true },
      ORA,
    );
    assert.equal(r.piano, "gratis");
    assert.equal(r.fonte, "assegnato");
  });

  it("e vince anche verso l'alto, sopra un abbonamento più basso", () => {
    const r = risolviPiano(
      { assegnato: { piano: "ultra", scadeIl: null }, stripe: "pro" },
      ORA,
    );
    assert.equal(r.piano, "ultra");
    assert.equal(r.fonte, "assegnato");
  });

  it("un'assegnazione scaduta non conta più, e si torna alle altre ragioni", () => {
    const scaduta = { piano: "ultra" as const, scadeIl: T(-1) };
    const r = risolviPiano({ assegnato: scaduta, stripe: "pro" }, ORA);
    assert.equal(r.piano, "pro");
    assert.equal(r.fonte, "stripe");
  });

  it("il giorno esatto della scadenza: vale finché non è passato", () => {
    // È il caso che con `Date.now()` dentro la funzione sarebbe stato
    // impossibile provare. Un millisecondo prima vale, un millisecondo dopo no.
    const q = { piano: "ultra" as const, scadeIl: new Date(ORA + 1) };
    assert.equal(risolviPiano({ assegnato: q }, ORA).piano, "ultra");
    const scaduto = { piano: "ultra" as const, scadeIl: new Date(ORA) };
    assert.equal(risolviPiano({ assegnato: scaduto }, ORA).fonte, "nessuna");
  });

  it("un'assegnazione scaduta non riesuma nemmeno la beta di chi non ce l'ha", () => {
    const r = risolviPiano({ assegnato: { piano: "ultra", scadeIl: T(-5) } }, ORA);
    assert.equal(r.piano, "gratis");
    assert.equal(r.fonte, "nessuna");
  });
});

describe("il prezzo Stripe e il piano", () => {
  it("senza priceId non c'è piano", () => {
    assert.equal(pianoDelPrezzo(null), null);
    assert.equal(pianoDelPrezzo(""), null);
  });

  it("un priceId qualsiasi vale Pro, finché l'Ultra non ha il suo", () => {
    const prima = process.env.STRIPE_PRICE_ID_ULTRA;
    delete process.env.STRIPE_PRICE_ID_ULTRA;
    assert.equal(pianoDelPrezzo("price_qualunque"), "pro");
    if (prima !== undefined) process.env.STRIPE_PRICE_ID_ULTRA = prima;
  });

  it("e diventa Ultra il giorno che quella variabile esiste", () => {
    const prima = process.env.STRIPE_PRICE_ID_ULTRA;
    process.env.STRIPE_PRICE_ID_ULTRA = "price_ultra_1";
    assert.equal(pianoDelPrezzo("price_ultra_1"), "ultra");
    assert.equal(pianoDelPrezzo("price_altro"), "pro");
    if (prima === undefined) delete process.env.STRIPE_PRICE_ID_ULTRA;
    else process.env.STRIPE_PRICE_ID_ULTRA = prima;
  });
});

describe("spiegare perché", () => {
  it("ogni fonte ha una frase, e la scadenza compare quando c'è", () => {
    // Il pannello mostra questa riga: se una fonte restasse senza frase,
    // l'admin vedrebbe un piano senza sapere da dove viene.
    for (const fonte of ["beta", "allowlist", "stripe", "nessuna"] as const) {
      const testo = spiegaFonte({ piano: "pro", fonte, scadeIl: null });
      assert.ok(testo.length > 0, `fonte senza spiegazione: ${fonte}`);
    }
    const conScadenza = spiegaFonte({
      piano: "ultra",
      fonte: "assegnato",
      scadeIl: T(30),
    });
    assert.match(conScadenza, /scade il/);
    const senza = spiegaFonte({ piano: "ultra", fonte: "assegnato", scadeIl: null });
    assert.match(senza, /senza scadenza/);
  });
});

describe("le quote che costano soldi", () => {
  it("⚠️ la beta NON regala i gigabyte, tutto il resto sì", () => {
    // È la regola che l'8/8 ha sostituito `haPro()` in `spazio.ts`, e il verso
    // conta: una funzione regalata non costa niente, cento gigabyte regalati
    // arrivano in fattura. Ma un piano ASSEGNATO da una persona, e
    // l'allowlist del proprietario, sono decisioni prese — e prima venivano
    // negate insieme alla beta, che era il difetto.
    assert.equal(pianoPagante({ piano: "ultra", fonte: "beta", scadeIl: null }), "gratis");
    assert.equal(pianoPagante({ piano: "ultra", fonte: "allowlist", scadeIl: null }), "ultra");
    assert.equal(pianoPagante({ piano: "pro", fonte: "assegnato", scadeIl: null }), "pro");
    assert.equal(pianoPagante({ piano: "ultra", fonte: "stripe", scadeIl: null }), "ultra");
    assert.equal(pianoPagante({ piano: "gratis", fonte: "nessuna", scadeIl: null }), "gratis");
  });

  it("chi paga non perde niente passando da qui", () => {
    // Controllo positivo: se `pianoPagante` restituisse sempre «gratis» il
    // test sopra sarebbe verde su tre righe su cinque. Qui si pretende che
    // per ogni piano comprato la risposta sia il piano stesso.
    for (const piano of PIANI) {
      assert.equal(pianoPagante({ piano, fonte: "stripe", scadeIl: null }), piano);
    }
  });
});
