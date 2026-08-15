// ─────────────────────────────────────────────────────────────────────────────
// LO STORE DEI CONTENUTI DI PAGINA, CON UN ESECUTORE FINTO (voce 44).
//
// `creaStorePagine` riceve **come si esegue una query**: qui gliene diamo uno
// che registra e risponde a comando. Si esercitano quindi queste righe, non
// una loro imitazione scritta dentro la prova.
//
// Le due cose che contano e che prima non c'erano:
//  · pubblicare due volte dallo stesso pannello aperto **non** deve seppellire
//    il lavoro dell'altro in silenzio;
//  · il controllo e l'inserimento devono stare in **una sola istruzione**, se
//    no fra i due ci sta comodo il salvataggio di qualcun altro.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  REVISIONE_SUPERATA,
  creaStorePagine,
  type EsecutoreSql,
} from "../src/lib/server/page-content-core";
import { NIENTE_DA_SALVARE } from "../src/lib/page-content";

/** Il testo grezzo di una query drizzle, per guardarci dentro. */
const testoSql = (query: unknown): string => {
  const chunks =
    (query as { queryChunks?: { value?: unknown }[] }).queryChunks ?? [];
  return chunks
    .map((chunk) => {
      const valore = chunk?.value;
      if (Array.isArray(valore)) return valore.join("");
      return typeof valore === "string" ? valore : "";
    })
    .join(" ");
};

const banco = (risposte: unknown[]) => {
  const query: string[] = [];
  let invalidazioni = 0;
  const esegui: EsecutoreSql = async (q) => {
    query.push(testoSql(q));
    const risposta = risposte[query.length - 1];
    if (risposta instanceof Error) throw risposta;
    return risposta;
  };
  const store = creaStorePagine({
    esegui,
    invalida: () => {
      invalidazioni += 1;
    },
  });
  return { store, query, invalidazioni: () => invalidazioni };
};

const contenuto = { blocks: [], sections: { gratis: { heading: "Ciao" } } };

describe("salvataggio: una sola istruzione, e atomica", () => {
  it("controllo e inserimento viaggiano insieme", async () => {
    const { store, query } = banco([{ rows: [{ id: "nuova" }] }]);
    const esito = await store.salva({
      page: "home",
      content: contenuto,
      authorId: "u1",
      revisioneAttesa: "vecchia",
    });

    assert.equal(esito.ok, true);
    // UNA query: se fossero due (SELECT poi INSERT), fra l'una e l'altra ci
    // starebbe il salvataggio di un altro e la protezione sarebbe teatro.
    assert.equal(query.length, 1, `istruzioni eseguite: ${query.length}`);
    assert.match(query[0], /INSERT INTO/);
    assert.match(query[0], /IS NOT DISTINCT FROM/);
    assert.match(query[0], /RETURNING/);
  });

  it("l'esito porta la revisione nuova", async () => {
    const { store } = banco([{ rows: [{ id: "x" }] }]);
    const esito = await store.salva({
      page: "home",
      content: contenuto,
      authorId: null,
      revisioneAttesa: null,
    });
    assert.equal(esito.ok, true);
    if (esito.ok) assert.equal(typeof esito.revisione, "string");
  });

  it("la cache si invalida solo quando si è davvero scritto", async () => {
    const scritto = banco([{ rows: [{ id: "x" }] }]);
    await scritto.store.salva({ page: "home", content: contenuto, authorId: null });
    assert.equal(scritto.invalidazioni(), 1);

    const conflitto = banco([{ rows: [] }]);
    await conflitto.store.salva({
      page: "home",
      content: contenuto,
      authorId: null,
      revisioneAttesa: "vecchia",
    });
    assert.equal(conflitto.invalidazioni(), 0, "invalidata senza aver scritto");
  });
});

describe("revisione superata: si rifiuta invece di sovrascrivere", () => {
  it("zero righe inserite = conflitto, non successo", async () => {
    const { store } = banco([{ rows: [] }]);
    const esito = await store.salva({
      page: "home",
      content: contenuto,
      authorId: "u1",
      revisioneAttesa: "una-vecchia",
    });
    assert.equal(esito.ok, false);
    if (!esito.ok) {
      assert.equal(esito.conflitto, true);
      assert.equal(esito.error, REVISIONE_SUPERATA);
    }
  });

  it("un conflitto non è un guasto: i due esiti si distinguono", async () => {
    const guasto = banco([new Error("database muto")]);
    const esitoGuasto = await guasto.store.salva({
      page: "home",
      content: contenuto,
      authorId: null,
    });
    assert.equal(esitoGuasto.ok, false);
    // Senza `conflitto` il pannello dice «riprova»; con `conflitto` dice
    // «ricarica». Confonderli manda l'utente a rifare la cosa sbagliata.
    if (!esitoGuasto.ok) assert.notEqual(esitoGuasto.conflitto, true);
  });

  it("null dichiarato = «non c'era niente»: se ora c'è, è conflitto", async () => {
    const { store, query } = banco([{ rows: [] }]);
    const esito = await store.salva({
      page: "home",
      content: contenuto,
      authorId: null,
      revisioneAttesa: null,
    });
    assert.equal(esito.ok, false);
    if (!esito.ok) assert.equal(esito.conflitto, true);
    assert.match(query[0], /IS NOT DISTINCT FROM/);
  });

  it("revisione non dichiarata: nessun controllo, ed è voluto", async () => {
    // È il comportamento storico, per chi salva da uno script. Vale la pena
    // fissarlo: se un giorno diventasse un controllo, i chiamanti interni
    // comincerebbero a fallire e questa prova dice perché.
    const { store, query } = banco([{ rows: [] }]);
    const esito = await store.salva({ page: "home", content: contenuto, authorId: null });
    assert.equal(esito.ok, true);
    assert.doesNotMatch(query[0], /IS NOT DISTINCT FROM/);
  });
});

describe("si fallisce chiusi", () => {
  it("database muto: nessuna scrittura dichiarata riuscita", async () => {
    const { store, invalidazioni } = banco([new Error("giù")]);
    const esito = await store.salva({ page: "home", content: contenuto, authorId: null });
    assert.equal(esito.ok, false);
    assert.equal(invalidazioni(), 0);
  });

  it("un contenuto vuoto non arriva nemmeno al database", async () => {
    const { store, query } = banco([]);
    const esito = await store.salva({
      page: "home",
      content: { blocks: [], sections: {} },
      authorId: null,
    });
    assert.equal(esito.ok, false);
    if (!esito.ok) assert.equal(esito.error, NIENTE_DA_SALVARE);
    assert.equal(query.length, 0, "ha interrogato il database per niente");
  });

  it("una riscrittura che questa pagina non ha viene scartata al cancello", async () => {
    // `/prezzi` ha la sola apertura: `gratis` non deve entrare nel database.
    const { store } = banco([{ rows: [] }]);
    const esito = await store.salva({
      page: "prezzi",
      content: { blocks: [], sections: { gratis: { heading: "X" } } },
      authorId: null,
    });
    assert.equal(esito.ok, false);
    if (!esito.ok) assert.equal(esito.error, NIENTE_DA_SALVARE);
  });
});

describe("lettura della revisione corrente", () => {
  it("torna l'id dell'ultima versione", async () => {
    const { store, query } = banco([{ rows: [{ id: "ultima" }] }]);
    assert.equal(await store.revisione("home"), "ultima");
    // Ordine deterministico: senza il secondo criterio due righe nello stesso
    // istante si scambiano il posto e la revisione balla.
    assert.match(query[0], /ORDER BY "createdAt" DESC, "id" DESC/);
  });

  it("nessuna versione = null", async () => {
    const { store } = banco([{ rows: [] }]);
    assert.equal(await store.revisione("home"), null);
  });

  it("database muto = null, senza esplodere", async () => {
    const { store } = banco([new Error("giù")]);
    assert.equal(await store.revisione("home"), null);
  });
});

describe("lettura pubblica: la pagina non dipende dalla tabella", () => {
  it("database muto: testi predefiniti, non pagina vuota", async () => {
    const { store } = banco([new Error("giù")]);
    assert.equal(await store.leggiPubblicato("home"), null);
  });

  it("JSON illeggibile: testi predefiniti", async () => {
    const { store } = banco([{ rows: [{ content: "{non json" }] }]);
    assert.equal(await store.leggiPubblicato("home"), null);
  });

  it("una riscrittura salvata torna indietro tale e quale", async () => {
    const { store } = banco([
      { rows: [{ content: JSON.stringify({ blocks: [], sections: { hero: { heading: "Ciao", body: "" } } }) }] },
    ]);
    const letto = await store.leggiPubblicato("home");
    assert.equal(letto?.sections?.hero?.heading, "Ciao");
  });
});
