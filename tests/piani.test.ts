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
  pianoPagante,
  pianoPiuAlto,
  risolviPiano,
  spiegaFonte,
} from "@/features/subscriptions/piani";
import type { Piano } from "@/features/subscriptions/piani";
import { plannerAttributionForPlan } from "@/features/planner/planner-render-policy";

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

  it("solo il piano realmente gratuito riceve la firma nel Planner", () => {
    assert.equal(plannerAttributionForPlan("gratis"), "made-with-immaginia");
    assert.equal(plannerAttributionForPlan("pro"), "none");
    assert.equal(plannerAttributionForPlan("ultra"), "none");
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

// ⚠️ IL BLOCCO «il prezzo Stripe e il piano» È USCITO IL 9/8 con la funzione
// che provava, `pianoDelPrezzo`. Le sue tre asserzioni descrivevano il mondo a
// un prezzo solo — «un priceId qualsiasi vale Pro, finché l'Ultra non ha il
// suo» — e dall'8/8 i prezzi sono otto. Quel comportamento è provato dove vive
// adesso: `tests/listino-prezzi.test.ts`, che riconosce fascia e piano da
// ciascuno degli otto. Toglierle non lascia scoperto niente: le stesse
// domande hanno risposte migliori là.

describe("spiegare perché", () => {
  it("ogni fonte ha una frase, e la scadenza compare quando c'è", () => {
    // Il pannello mostra questa riga: se una fonte restasse senza frase,
    // l'admin vedrebbe un piano senza sapere da dove viene.
    for (const fonte of ["beta", "beta-storica", "allowlist", "stripe", "nessuna"] as const) {
      const testo = spiegaFonte({ piano: "pro", fonte, scadeIl: null, pagante: "pro" });
      assert.ok(testo.length > 0, `fonte senza spiegazione: ${fonte}`);
    }
    const conScadenza = spiegaFonte({
      piano: "ultra",
      fonte: "assegnato",
      scadeIl: T(30),
      pagante: "ultra",
    });
    assert.match(conScadenza, /scade il/);
    const senza = spiegaFonte({
      piano: "ultra",
      fonte: "assegnato",
      scadeIl: null,
      pagante: "ultra",
    });
    assert.match(senza, /senza scadenza/);
  });
});

describe("le quote che costano soldi", () => {
  // ⚠️ QUESTO BLOCCO E' STATO RISCRITTO IL 10/8, E IL MOTIVO CONTA.
  // Le prove di prima chiamavano `pianoPagante` su un `PianoRisolto` COSTRUITO
  // A MANO. Sembravano coprire tutto, e non componevano mai `risolviPiano` con
  // `pianoPagante`: proprio la composizione dove viveva il difetto. Un Pro
  // pagante durante la beta aperta usciva da `risolviPiano` con
  // `fonte: "beta"` — la beta vale «ultra», che scavalca «pro» e si porta via
  // la fonte — e la vecchia regola `fonte === "beta" ? "gratis" : piano`
  // restituiva **gratis**: 500 MB e 40 operazioni a chi aveva appena pagato
  // 79 EUR l'anno. Verde su cinque asserzioni, e il caso vero mai toccato.
  //
  // Adesso si parte dalle FONTI e si arriva alle quote, che e' il percorso che
  // fa il prodotto. La tabella copre tutte e due le combinazioni che Marco ha
  // chiesto il 10/8: Pro e Ultra paganti, con beta aperta e chiusa.

  /** Dalle fonti alle quote, come in produzione. */
  const quote = (fonti: Parameters<typeof risolviPiano>[0]) =>
    pianoPagante(risolviPiano(fonti));

  it("⚠️ un Pro pagante resta Pro anche con la beta APERTA", () => {
    // La riga che chiude il difetto del 10/8.
    assert.equal(quote({ stripe: "pro", beta: true }), "pro");
  });

  it("⚠️ e un Ultra pagante resta Ultra, con la beta aperta e chiusa", () => {
    assert.equal(quote({ stripe: "ultra", beta: true }), "ultra");
    assert.equal(quote({ stripe: "ultra", beta: false }), "ultra");
  });

  it("la tabella intera: paganti e non, beta aperta e chiusa", () => {
    const casi: [Parameters<typeof risolviPiano>[0], Piano, string][] = [
      [{ stripe: "pro", beta: true }, "pro", "Pro pagante, beta aperta"],
      [{ stripe: "pro", beta: false }, "pro", "Pro pagante, beta chiusa"],
      [{ stripe: "ultra", beta: true }, "ultra", "Ultra pagante, beta aperta"],
      [{ stripe: "ultra", beta: false }, "ultra", "Ultra pagante, beta chiusa"],
      [{ beta: true }, "gratis", "nessun pagamento, beta aperta"],
      [{ beta: false }, "gratis", "nessun pagamento, beta chiusa"],
    ];
    for (const [fonti, atteso, nome] of casi) {
      assert.equal(quote(fonti), atteso, nome);
    }
  });

  it("la beta regala le FUNZIONI a tutti, anche a chi paga", () => {
    // L'altra meta' della regola, e va provata insieme: la correzione non
    // doveva togliere niente a nessuno. Con la beta aperta chiunque apre le
    // funzioni dell'Ultra — un Pro pagante compreso.
    assert.equal(risolviPiano({ stripe: "pro", beta: true }).piano, "ultra");
    assert.equal(risolviPiano({ beta: true }).piano, "ultra");
    // Ma la FONTE di un pagante resta leggibile per il pannello: e' «beta»
    // perche' e' la ragione piu' generosa, e il suo abbonamento si vede in
    // `pagante`. Un declassamento silenzioso di un abbonato sarebbe un modo per
    // perdere soldi senza accorgersene.
    assert.equal(risolviPiano({ stripe: "pro", beta: true }).pagante, "pro");
  });

  it("⚠️ nemmeno l'allowlist del proprietario viene cancellata dalla beta", () => {
    // Stesso difetto, secondo caso: la beta vale «ultra» e arriva prima
    // nell'ordine, quindi si prendeva la fonte anche all'allowlist. Marco sul
    // suo prodotto restava a 500 MB.
    assert.equal(quote({ allowlist: true, beta: true }), "ultra");
    assert.equal(quote({ allowlist: true, beta: false }), "ultra");
  });

  it("una decisione presa a mano vale anche per le quote, in su e in giu'", () => {
    assert.equal(quote({ assegnato: { piano: "ultra", scadeIl: null } }), "ultra");
    // In giu': l'admin sceglie «gratis» per chi pagherebbe, e vale.
    assert.equal(
      quote({ assegnato: { piano: "gratis", scadeIl: null }, stripe: "pro", beta: true }),
      "gratis",
    );
    // E un'assegnazione SCADUTA non conta piu': torna a decidere l'abbonamento.
    assert.equal(
      quote({ assegnato: { piano: "ultra", scadeIl: T(-1) }, stripe: "pro", beta: true }),
      "pro",
    );
  });

  it("chi paga non perde niente passando da qui", () => {
    // Controllo positivo: se `pianoPagante` restituisse sempre «gratis», o
    // sempre il piano piu' alto, meta' delle righe qui sopra resterebbe verde.
    for (const piano of PIANI) {
      assert.equal(quote({ stripe: piano }), piano, `pagante ${piano}`);
    }
    assert.equal(quote({}), "gratis", "nessuna fonte");
  });
});


describe("la promessa beta (#92): chi c'era resta Pro anche dopo", () => {
  it("a beta chiusa, chi c'era conserva il Pro — funzioni e quote", () => {
    // Il cuore della voce 92: prima, alla chiusura della beta, questa persona
    // sarebbe crollata a gratis. Adesso il pavimento durevole la tiene a Pro.
    const r = risolviPiano({ betaStorica: true, beta: false }, ORA);
    assert.equal(r.piano, "pro");
    assert.equal(r.fonte, "beta-storica");
    assert.equal(r.pagante, "pro");
  });

  it("⚠️ mentre la beta è APERTA non cambia niente: quote gratis come oggi", () => {
    // La promessa storica non deve anticipare nessun costo: finché la beta è
    // aperta le funzioni le dà la beta (ultra) e le quote restano gratis per
    // tutti. Solo alla chiusura il Pro subentra per le quote.
    const r = risolviPiano({ betaStorica: true, beta: true }, ORA);
    assert.equal(r.piano, "ultra");
    assert.equal(r.fonte, "beta");
    assert.equal(r.pagante, "gratis");
  });

  it("non è mai «ultra»: la promessa è il Pro, non il massimo", () => {
    assert.equal(risolviPiano({ betaStorica: true }, ORA).piano, "pro");
  });

  it("un abbonamento pagato più alto vince e non viene ridotto", () => {
    const ultra = risolviPiano({ betaStorica: true, stripe: "ultra", beta: false }, ORA);
    assert.equal(ultra.piano, "ultra");
    assert.equal(ultra.fonte, "stripe");
    assert.equal(ultra.pagante, "ultra");
    // Un Pro pagante resta Pro, con la fonte leggibile del pagamento.
    const pro = risolviPiano({ betaStorica: true, stripe: "pro", beta: false }, ORA);
    assert.equal(pro.fonte, "stripe");
    assert.equal(pro.pagante, "pro");
  });

  it("una decisione del pannello vince sulla promessa, anche verso il basso", () => {
    // La beta storica è un regalo automatico; una decisione umana resta
    // sovrana, come sopra ogni altra fonte.
    const r = risolviPiano(
      { assegnato: { piano: "gratis", scadeIl: null }, betaStorica: true, beta: false },
      ORA,
    );
    assert.equal(r.piano, "gratis");
    assert.equal(r.fonte, "assegnato");
    assert.equal(r.pagante, "gratis");
  });

  it("chi NON c'era durante la beta non conserva niente", () => {
    const r = risolviPiano({ betaStorica: false, beta: false }, ORA);
    assert.equal(r.piano, "gratis");
    assert.equal(r.fonte, "nessuna");
    assert.equal(r.pagante, "gratis");
  });
});
