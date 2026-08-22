// ──────────────────────────────────────────────────────────────────────────────
// LE FRASI CHE UNA PERSONA LEGGE QUANDO LA GENERAZIONE NON RIESCE (22/8/2026).
//
// ── PERCHÉ QUESTE PROVE ESISTONO ──
// Perché le due frasi che il 22 agosto sono arrivate davvero a qualcuno — «il
// servizio gratuito è occupato» e «Unexpected token 'A', "An error o"...» —
// **non erano provate da niente**. Stavano dentro due componenti, in fondo a
// due catene di ternari, e l'unico modo di vederle era aprire un browser nel
// momento giusto del guasto giusto.
//
// ── LA COSA CHE QUESTE PROVE PRETENDONO, E CHE NESSUN'ALTRA GUARDA ──
// Che **non si inventi una causa**. Le due prove che contano non sono quelle
// che verificano le frasi giuste: sono quelle che pretendono un «non lo so»
// dove non sappiamo — un 500 con un corpo che non è nostro somiglia moltissimo
// a una scadenza, e chiamarlo scadenza sarebbe la stessa identica bugia di
// prima, scritta meglio.
// ──────────────────────────────────────────────────────────────────────────────

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  MOTIVI_RISPOSTA,
  fraseDiGenerazione,
  motivoDellaRisposta,
  spiegaRisposta,
  type MotivoRisposta,
} from "@/lib/frasi-generazione";

/**
 * ⚠️ L'elenco NON si ricopia qui: si gira su quello del modulo. La prova
 * gemella in `tests/flux-space-106.test.ts` aveva l'elenco ricopiato a mano e
 * ne aveva già dimenticato uno — quel motivo non è mai stato verificato da
 * nessuno. Un motivo nuovo entra qui dentro il giorno in cui nasce, senza che
 * nessuno se ne debba ricordare.
 */
describe("ogni motivo ha la SUA frase, e nessuna inventa una causa", () => {
  it("l'elenco contiene ancora il caso «non lo so»", () => {
    // ⚠️ CONTROLLO POSITIVO DELL'ELENCO. Girare su un array che qualcuno
    // potrebbe svuotare darebbe zero casi e verde pieno: qui si afferma che i
    // due membri che portano il senso di tutto il modulo ci sono ancora.
    assert.ok(
      MOTIVI_RISPOSTA.includes("non-lo-so"),
      "senza «non lo so» il modulo torna a indovinare",
    );
    assert.ok(MOTIVI_RISPOSTA.includes("muro-di-tempo"));
    assert.equal(MOTIVI_RISPOSTA.length, 7);
  });

  it("ogni motivo ha una frase propria, in italiano, e non è un moncone", () => {
    const frasi = MOTIVI_RISPOSTA.map((m) => fraseDiGenerazione(m));
    assert.equal(
      new Set(frasi).size,
      MOTIVI_RISPOSTA.length,
      "due guasti con la stessa frase mandano a indovinare",
    );
    for (const [i, frase] of frasi.entries()) {
      // ⚠️ 35 e non 40, e il motivo è una misura non un arrotondamento: la
      // frase più corta è «Non riuscita: rete non raggiungibile.» (39
      // caratteri), che è la formula usata in una ventina di superfici del
      // prodotto. Alzare la soglia avrebbe costretto a scriverla diversa qui —
      // cioè a rompere una convenzione per far passare una prova.
      assert.ok(
        frase.length > 35,
        `«${MOTIVI_RISPOSTA[i]}»: una frase corta è un errore generico travestito`,
      );
      assert.ok(
        frase.trimEnd().endsWith(".") || frase.trimEnd().endsWith("?"),
        `«${MOTIVI_RISPOSTA[i]}»: la frase è tagliata`,
      );
      // ⛔ E NON parla mai in codice: `non-lo-so` scritto a schermo non è un
      // messaggio, è una parola per i registri.
      assert.ok(
        !frase.includes(MOTIVI_RISPOSTA[i]),
        `«${MOTIVI_RISPOSTA[i]}»: la parola in codice è finita nella frase`,
      );
    }
  });

  it("⛔ NESSUNA frase riafferma la causa inventata del 22/8", () => {
    // Quella riga diceva «il servizio gratuito è occupato. Riprova fra qualche
    // secondo» a chiunque, senza che nessuno avesse verificato niente — e il 22
    // agosto era falsa dieci volte su dieci: il servizio non era occupato, era
    // la nostra funzione a essere spenta a 60 secondi.
    for (const motivo of MOTIVI_RISPOSTA) {
      const frase = fraseDiGenerazione(motivo, "un dettaglio qualunque");
      assert.ok(
        !/occupat/i.test(frase),
        `«${motivo}» afferma di nuovo che il servizio è occupato`,
      );
    }
  });

  it("i due «non lo so» lo DICONO, invece di riempire il silenzio", () => {
    for (const motivo of ["non-lo-so", "risposta-muta"] as const) {
      assert.match(
        fraseDiGenerazione(motivo),
        /non sappiamo/i,
        `«${motivo}» non ammette di non sapere`,
      );
    }
  });

  it("«muro di tempo» avverte che il lavoro può essere ancora in corso", () => {
    // ⚠️ Non è una gentilezza: chi rilancia subito mette in fila una seconda
    // generazione sulla stessa quota condivisa, cioè peggiora ciò che aspetta.
    assert.match(fraseDiGenerazione("muro-di-tempo"), /ancora in corso/i);
  });
});

// ──────────────────────────────────────────────────────────────────────────────
describe("la classificazione guarda la risposta e non tira a indovinare", () => {
  const casi: readonly {
    readonly nome: string;
    readonly dato: Parameters<typeof motivoDellaRisposta>[0];
    readonly atteso: MotivoRisposta;
  }[] = [
    {
      nome: "la richiesta non è tornata affatto",
      dato: { codice: 0, nostro: false },
      atteso: "rete-interrotta",
    },
    {
      nome: "401: la rotta vuole una sessione",
      dato: { codice: 401, nostro: true },
      atteso: "senza-account",
    },
    {
      nome: "429: il nostro limite a raffica",
      dato: { codice: 429, nostro: true },
      atteso: "limite-raggiunto",
    },
    {
      nome: "504: la piattaforma ha spento la funzione",
      dato: { codice: 504, nostro: false },
      atteso: "muro-di-tempo",
    },
    {
      nome: "200 con la frase del server",
      dato: { codice: 200, nostro: true, error: "il generatore si è interrotto" },
      atteso: "detto-dal-servizio",
    },
    {
      nome: "200 nostro, senza immagine e senza una parola",
      dato: { codice: 200, nostro: true },
      atteso: "risposta-muta",
    },
    {
      nome: "500 con un corpo che non è nostro",
      dato: { codice: 500, nostro: false },
      atteso: "non-lo-so",
    },
  ];

  for (const caso of casi) {
    it(`${caso.nome} → ${caso.atteso}`, () => {
      assert.equal(motivoDellaRisposta(caso.dato), caso.atteso);
    });
  }

  it("⛔ un 500 con un corpo estraneo NON diventa «muro di tempo»", () => {
    // È LA PROVA CHE VALE PIÙ DI TUTTE LE ALTRE. Un 500 così somiglia
    // moltissimo a una scadenza della piattaforma, e chiamarlo scadenza
    // sarebbe comodo, plausibile e non verificato: cioè esattamente il difetto
    // che questo modulo è nato per non ripetere. Solo il 504 è una scadenza,
    // perché è quello che la piattaforma dichiara.
    assert.equal(motivoDellaRisposta({ codice: 502, nostro: false }), "non-lo-so");
    assert.equal(motivoDellaRisposta({ codice: 500, nostro: false }), "non-lo-so");
  });

  it("ogni caso della tabella copre un motivo diverso, e li copre TUTTI", () => {
    assert.deepEqual(
      [...new Set(casi.map((c) => c.atteso))].sort(),
      [...MOTIVI_RISPOSTA].sort(),
      "un motivo senza nessun caso di classificazione non è provato",
    );
  });
});

// ──────────────────────────────────────────────────────────────────────────────
describe("le due in fila: dalla risposta alla frase", () => {
  it("il messaggio del server viene PRIMA della parola in codice", () => {
    const frase = spiegaRisposta({
      codice: 200,
      nostro: true,
      messaggio: "quella proporzione non è fra quelle che sappiamo generare",
      error: "proporzione-sbagliata",
    });
    assert.match(frase, /quella proporzione/);
    assert.ok(
      !frase.includes("proporzione-sbagliata"),
      "alla persona è arrivata la parola in codice invece della frase",
    );
  });

  it("senza `messaggio` si riporta `error`, che è già in italiano", () => {
    const frase = spiegaRisposta({
      codice: 200,
      nostro: true,
      error: "il generatore gratuito non ha accettato la richiesta (invio-rifiutato)",
    });
    assert.match(frase, /non ha accettato la richiesta/);
  });

  it("il limite a raffica porta i suoi numeri, che li sa solo chi chiama", () => {
    const frase = spiegaRisposta(
      { codice: 429, nostro: true },
      { limite: "8 immagini ogni 15 minuti" },
    );
    // ⚠️ La sottostringa è quella che `e2e/test-genera-immagini.mjs` cerca sulla
    // pagina vera: se cambia qui e non lì, la prova del browser cade un'ora
    // dopo e nessuno sa perché.
    assert.match(frase, /8 immagini ogni 15 minuti/);
  });

  it("senza i numeri la frase del limite resta una frase intera", () => {
    const frase = spiegaRisposta({ codice: 429, nostro: true });
    assert.ok(frase.length > 40 && !frase.includes("undefined"));
  });

  it("la pagina d'errore della piattaforma non produce più una causa inventata", () => {
    // È il caso vero del 22/8: 504, corpo HTML, `JSON.parse` fallito.
    const frase = spiegaRisposta({ codice: 504, nostro: false });
    assert.match(frase, /ancora in corso/i);
    assert.ok(!/occupat/i.test(frase));
  });
});
