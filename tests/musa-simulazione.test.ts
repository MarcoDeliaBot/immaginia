// Prove della CALIBRAZIONE DI MUSA V2 (1/8, voce 1 della coda).
//
// Il confine scritto in coda: «i numeri devono uscire da una simulazione
// RIPRODUCIBILE. Una soglia scelta a mano e chiamata "calibrata" e' peggio del
// non averla: non si sa piu' che cosa si sta misurando».
//
// Qui si prova esattamente quello, e non il valore dei numeri:
//   · che lo stesso seme dia le stesse identiche cifre — altrimenti
//     «calibrato» torna a significare «l'ho visto una volta»;
//   · che le metriche SI MUOVANO — una metrica che dà lo stesso numero a un
//     braccio buono e a uno cattivo non misura niente, e la prima versione di
//     questo file ne aveva due (varieta' sempre 1,000 ed esordienti sempre 0);
//   · che il verdetto non si fidi di un seme solo, perche' su un seme solo si
//     ribalta.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  GUADAGNO_MINIMO,
  SEMI,
  calibra,
  creaCatalogo,
  generatore,
  quartileImpression,
  simula,
  simulaSuPiuSemi,
} from "@/lib/musa-simulazione";
import { MUSA_V2_GUARDRAILS } from "@/lib/social-ranking";

const PICCOLA = { progetti: 120, autori: 20, spettatori: 24 };

describe("riproducibile vuol dire riproducibile", () => {
  it("⚠️ lo stesso seme dà le stesse identiche cifre", () => {
    // Se questa cade, ogni numero scritto in roadmap diventa un aneddoto.
    const a = simula({ seme: 12345, ...PICCOLA });
    const b = simula({ seme: 12345, ...PICCOLA });
    assert.deepEqual(a, b);
  });

  it("semi diversi danno cataloghi diversi: non è una costante travestita", () => {
    const a = simula({ seme: 1, ...PICCOLA });
    const b = simula({ seme: 2, ...PICCOLA });
    assert.notDeepEqual(a, b);
  });

  it("il generatore non usa `Math.random` né l'orologio", () => {
    const r1 = generatore(7);
    const r2 = generatore(7);
    assert.deepEqual([r1(), r1(), r1()], [r2(), r2(), r2()]);
  });

  it("i numeri del generatore stanno in [0, 1)", () => {
    const r = generatore(99);
    for (let i = 0; i < 500; i++) {
      const x = r();
      assert.ok(x >= 0 && x < 1, `fuori scala: ${x}`);
    }
  });
});

describe("le metriche si muovono — se no non sono metriche", () => {
  const metriche = simulaSuPiuSemi(PICCOLA);

  it("⚠️ la varietà NON è sempre 1,000", () => {
    // La prima versione contava i formati distinti: con cinque formati e venti
    // posti usciva 1,000 per tutti e tre i bracci, sempre.
    for (const m of metriche) {
      assert.ok(m.varieta > 0 && m.varieta < 1, `varieta' satura: ${m.varieta}`);
    }
  });

  it("⚠️ la personalizzazione si vede: musa2 ha sovrapposizione più bassa", () => {
    // `control` e `musa` non guardano chi sta guardando, quindi mostrano a
    // tutti la stessa cosa: sovrapposizione 1. Se anche musa2 la desse a 1,
    // vorrebbe dire che l'affinita' non sta entrando nel punteggio.
    const [control, musa, musa2] = metriche;
    assert.equal(control.sovrapposizione, 1);
    assert.equal(musa.sovrapposizione, 1);
    assert.ok(musa2.sovrapposizione < 0.95, `musa2 non personalizza: ${musa2.sovrapposizione}`);
  });

  it("alzare il tetto sull'affinità abbassa la sovrapposizione, sempre", () => {
    // È la direzione che il guardrail esiste per limitare: se non si muovesse,
    // il tetto non starebbe limitando niente.
    const bassa = simulaSuPiuSemi({ ...PICCOLA, guardrail: { maxAffinityContribution: 0.2 } })[2];
    const alta = simulaSuPiuSemi({ ...PICCOLA, guardrail: { maxAffinityContribution: 2.5 } })[2];
    assert.ok(
      alta.sovrapposizione < bassa.sovrapposizione,
      `${alta.sovrapposizione} non è sotto ${bassa.sovrapposizione}`,
    );
  });

  it("la qualità sta fra 0 e 1, ed è un NDCG non un punteggio grezzo", () => {
    for (const m of metriche) assert.ok(m.qualita > 0 && m.qualita <= 1);
  });

  it("⚠️ un catalogo dove `craft` è puro rumore non fa guadagnare il tetto alto", () => {
    // Il controllo che rende la calibrazione onesta: se la cura non dice
    // niente del valore, pesarla di più non deve aiutare. Se aiutasse lo
    // stesso, la simulazione starebbe misurando un artefatto.
    const conRumore = (craft: number) =>
      simulaSuPiuSemi({
        ...PICCOLA,
        correlazioneCraft: 0,
        guardrail: { maxCraftContribution: craft },
      })[2].qualita;
    assert.ok(
      conRumore(8) <= conRumore(1.1) + 0.02,
      `con craft inutile, alzarlo guadagna comunque: ${conRumore(1.1)} → ${conRumore(8)}`,
    );
  });

  it("più `craft` dice del valore, più pesarlo aiuta", () => {
    const con = (q: number) =>
      simulaSuPiuSemi({
        ...PICCOLA,
        correlazioneCraft: q,
        guardrail: { maxCraftContribution: 8 },
      })[2].qualita;
    assert.ok(con(0.8) > con(0.2), `${con(0.8)} non è sopra ${con(0.2)}`);
  });
});

describe("il verdetto non si fida di un seme solo", () => {
  it("⚠️ su un seme solo il vincitore cambia: la media serve a questo", () => {
    // Misurato il 1/8: control batte musa2 su alcuni semi e perde su altri.
    // Questa prova non pretende un vincitore: pretende che il disaccordo
    // ESISTA, cioe' che chiunque guardi una corsa sola si sbagli.
    const vincitori = new Set(
      SEMI.map((seme) => {
        const m = simula({ seme, ...PICCOLA });
        return m.reduce((a, b) => (b.qualita > a.qualita ? b : a)).braccio;
      }),
    );
    assert.ok(
      vincitori.size > 1,
      `tutti i semi danno lo stesso vincitore (${[...vincitori].join(", ")}): la media non servirebbe`,
    );
  });

  it("la media riporta la qualità seme per seme, non solo il totale", () => {
    const m = simulaSuPiuSemi(PICCOLA);
    for (const x of m) {
      assert.equal(x.qualitaPerSeme.length, SEMI.length);
      const media = x.qualitaPerSeme.reduce((a, b) => a + b, 0) / SEMI.length;
      assert.ok(Math.abs(media - x.qualita) < 1e-9);
    }
  });
});

describe("la calibrazione consiglia solo quando può", () => {
  const esito = calibra(PICCOLA, [1.1, 8], [0, 0.9]);

  it("la griglia è completa: ogni coppia è stata provata", () => {
    assert.equal(esito.punti.length, 4);
  });

  it("il punto «attuale» è quello di produzione, non uno a caso", () => {
    assert.equal(esito.attuale.craft, MUSA_V2_GUARDRAILS.maxCraftContribution);
    assert.equal(esito.attuale.affinita, MUSA_V2_GUARDRAILS.maxAffinityContribution);
  });

  it("⚠️ non consiglia niente che perda anche su un solo seme", () => {
    if (!esito.migliore) return;
    const m = esito.migliore.metriche.qualitaPerSeme;
    const a = esito.attuale.metriche.qualitaPerSeme;
    for (let i = 0; i < m.length; i++) {
      assert.ok(m[i] > a[i], `il consigliato perde sul seme ${SEMI[i]}: ${m[i]} vs ${a[i]}`);
    }
  });

  it("⚠️ e nemmeno per un guadagno da niente", () => {
    if (!esito.migliore) return;
    assert.ok(
      esito.migliore.metriche.qualita - esito.attuale.metriche.qualita >= GUADAGNO_MINIMO,
      "consiglia di cambiare una costante per un guadagno sotto la soglia",
    );
  });

  it("⚠️ «nessun consiglio» è una risposta possibile, non un errore", () => {
    // Con una griglia che contiene solo il punto attuale, la risposta giusta
    // e' `null`: uno strumento che consiglia sempre qualcosa non sta misurando.
    const solo = calibra(
      PICCOLA,
      [MUSA_V2_GUARDRAILS.maxCraftContribution],
      [MUSA_V2_GUARDRAILS.maxAffinityContribution],
    );
    assert.equal(solo.migliore, null);
  });

  it("i vincoli bocciano davvero qualcosa quando sono stretti", () => {
    const severi = calibra(PICCOLA, [1.1], [0.9], {
      sovrapposizioneMinima: 0.99,
      concentrazioneMassima: 0.01,
    });
    assert.equal(severi.punti[0].rispettaVincoli, false);
    assert.equal(severi.migliore, null);
  });
});

describe("il catalogo simulato non è ingenuo", () => {
  const { progetti, spettatori } = creaCatalogo({ seme: 5, ...PICCOLA });

  it("il confondente c'è: le impression seguono l'autore, non il valore", () => {
    // Senza confondente ogni braccio sembrerebbe bravo, ed e' il difetto vero
    // dei feed: chi e' gia' visto viene visto ancora.
    const correlazione = (a: number[], b: number[]) => {
      const ma = a.reduce((x, y) => x + y, 0) / a.length;
      const mb = b.reduce((x, y) => x + y, 0) / b.length;
      const num = a.reduce((s, x, i) => s + (x - ma) * (b[i] - mb), 0);
      const da = Math.sqrt(a.reduce((s, x) => s + (x - ma) ** 2, 0));
      const db = Math.sqrt(b.reduce((s, x) => s + (x - mb) ** 2, 0));
      return da && db ? num / (da * db) : 0;
    };
    const conAutore = correlazione(
      progetti.map((p) => p.impressions),
      progetti.map((p) => p.authorImpressions),
    );
    const conValore = correlazione(
      progetti.map((p) => p.impressions),
      progetti.map((p) => p.valore),
    );
    assert.ok(conAutore > 0.5, `le impression non seguono l'autore: ${conAutore}`);
    assert.ok(
      Math.abs(conValore) < 0.2,
      `le impression seguono il valore (${conValore}): manca il confondente`,
    );
  });

  it("⚠️ i segnali osservati sono un proxy DEBOLE del valore", () => {
    // Con segnali quasi puliti tutti i bracci arrivavano a 0,94 e la
    // calibrazione non poteva distinguerli.
    const tassi = progetti.map((p) => (p.impressions ? p.opens / p.impressions : 0));
    const valori = progetti.map((p) => p.valore);
    const media = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
    const mt = media(tassi);
    const mv = media(valori);
    const num = tassi.reduce((s, x, i) => s + (x - mt) * (valori[i] - mv), 0);
    const dt = Math.sqrt(tassi.reduce((s, x) => s + (x - mt) ** 2, 0));
    const dv = Math.sqrt(valori.reduce((s, x) => s + (x - mv) ** 2, 0));
    const r = num / (dt * dv);
    assert.ok(r > 0.2 && r < 0.75, `il proxy è troppo pulito o troppo rotto: ${r}`);
  });

  it("`craft` segue l'assunzione che gli si passa", () => {
    const puro = creaCatalogo({ seme: 5, ...PICCOLA, correlazioneCraft: 1 });
    assert.ok(puro.progetti.every((p) => Math.abs(p.craft - p.valore) < 1e-9));
    const rumore = creaCatalogo({ seme: 5, ...PICCOLA, correlazioneCraft: 0 });
    assert.ok(rumore.progetti.some((p) => Math.abs(p.craft - p.valore) > 0.2));
  });

  it("gli spettatori hanno gusti diversi, o la personalizzazione non si vedrebbe", () => {
    const formati = new Set(spettatori.map((s) => s.formatoPreferito));
    assert.ok(formati.size > 1);
    assert.ok(spettatori.every((s) => s.autoriPreferiti.size > 0));
  });

  it("il quartile delle impression è una soglia che si muove col catalogo", () => {
    const q = quartileImpression(progetti);
    const sotto = progetti.filter((p) => p.impressions <= q).length;
    assert.ok(sotto >= progetti.length * 0.2 && sotto <= progetti.length * 0.4, `${sotto}`);
    assert.equal(quartileImpression([]), 0);
  });
});
