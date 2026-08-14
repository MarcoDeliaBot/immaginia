// ─────────────────────────────────────────────────────────────────────────────
// L'SQL DEL FEED SI GUARDA SENZA UN DATABASE (voce 38).
//
// La query dei candidati e' l'unico pezzo del feed che non gira dentro le prove
// normali: per eseguirla servirebbe Postgres. Questo pero' non e' una ragione
// per non guardarla — si puo' SERIALIZZARE col dialetto di Drizzle e verificare
// le proprieta' che contano, che sono proprieta' del testo:
//
// · il catalogo e' congelato all'istante del cursore (altrimenti la pagina 2
//   vede lavori che la pagina 1 non poteva vedere, e la fila si sfalsa);
// · nessun ramo puo' leggere la tabella intera: i due insiemi di candidati
//   hanno un LIMIT, e i due limiti sono quelli DELLE REGOLE — se un giorno
//   qualcuno li togliesse, questa prova diventerebbe rossa;
// · la colonna della cura si nomina SOLO se esiste su quel database: chiederla
//   dove non c'e' fa fallire tutta la query, e a monte un `catch` la
//   trasformerebbe in «galleria vuota». Questo repo l'ha gia' pagata quattro
//   giorni sul centro assistenza.
// ─────────────────────────────────────────────────────────────────────────────

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { sql } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";

import {
  REGOLE_FEED,
  VERSIONE_FEED_PREDEFINITA,
} from "../src/lib/feed/regole-feed";
import {
  FINESTRE_FEED,
  primoTema,
  queryCandidatiFeed,
} from "../src/lib/server/feed-candidati";

const regole = REGOLE_FEED[VERSIONE_FEED_PREDEFINITA];
const ISTANTE = 1_760_000_000_000;

const minuscolo = (q: { sql: string }) => q.sql.toLowerCase();

const componi = (
  opzioni: Partial<Parameters<typeof queryCandidatiFeed>[0]> = {},
) =>
  new PgDialect().sqlToQuery(
    queryCandidatiFeed({
      regole,
      istante: ISTANTE,
      filtro: null,
      conCura: true,
      ...opzioni,
    }),
  );

describe("la query dei candidati", () => {
  it("congela il catalogo all'istante chiesto, in tutti i rami", () => {
    const { sql: testo, params } = componi();
    // Due insiemi di candidati + gli aggregati: la soglia deve comparire in
    // ognuno, o un ramo vedrebbe un catalogo diverso dagli altri.
    const quante = testo.toLowerCase().split("to_timestamp(").length - 1;
    assert.ok(quante >= 8, `to_timestamp compare ${quante} volte, troppo poche`);
    assert.ok(testo.includes('pd."publishedAt" <='));
    assert.ok(params.includes(ISTANTE), "l'istante non e' arrivato nei parametri");
  });

  it("i due insiemi di candidati sono limitati, e coi numeri delle regole", () => {
    const { sql: testo, params } = componi();
    const limiti = testo.toLowerCase().split("limit ").length - 1;
    assert.equal(limiti, 2, `attesi 2 LIMIT, trovati ${limiti}`);
    assert.ok(params.includes(regole.candidatiRecenti));
    assert.ok(params.includes(regole.candidatiStorici));
  });

  it("nomina la cura solo dove esiste, e la sostituisce con NULL dove non c'e'", () => {
    assert.ok(componi({ conCura: true }).sql.includes('"canvasSignals"'));
    const senza = componi({ conCura: false });
    assert.ok(!senza.sql.includes('"canvasSignals"'));
    assert.ok(minuscolo(senza).includes('null as "cura"'));
  });

  it("il filtro della ricerca entra in ENTRAMBI gli insiemi di candidati", () => {
    const { sql: testo, params } = componi({
      filtro: sql`AND pd."title" ILIKE ${"%mare%"}`,
    });
    const quante = testo.toLowerCase().split('pd."title" ilike').length - 1;
    assert.equal(quante, 2, "il filtro deve valere su recenti e storici");
    assert.equal(params.filter((p) => p === "%mare%").length, 2);
  });

  it("ogni parametro e' un valore semplice: nessun oggetto finisce in SQL", () => {
    const { params } = componi({ filtro: sql`AND pd."likeCount" > ${3}` });
    for (const parametro of params) {
      assert.ok(
        ["number", "string", "boolean"].includes(typeof parametro) ||
          parametro === null,
        `parametro non semplice: ${typeof parametro}`,
      );
    }
  });

  it("le finestre di misura restano quelle storiche: cambiarle renderebbe i confronti incomparabili", () => {
    // ⚠️ Si guardano i PARAMETRI, non il testo. Una prima versione cercava la
    // parola «interval» dentro l'SQL: passava sempre, perche' quella parola c'e'
    // comunque — una verifica che passa per il motivo sbagliato e' peggio di
    // una che manca.
    const { params } = componi();
    assert.equal(FINESTRE_FEED.eventiGiorni, 30);
    assert.equal(FINESTRE_FEED.remixGiorni, 180);
    assert.equal(FINESTRE_FEED.commentiGiorni, 90);
    for (const giorni of Object.values(FINESTRE_FEED)) {
      assert.ok(
        params.includes(giorni),
        `la finestra di ${giorni} giorni non e' arrivata nei parametri`,
      );
    }
  });
});

describe("il tema di un lavoro", () => {
  it("e' il primo hashtag, ripulito", () => {
    assert.equal(primoTema('["Estate","Mare"]'), "estate");
    assert.equal(primoTema('["  Sport  "]'), "sport");
  });

  it("e' null quando non c'e' niente da leggere, e non esplode mai", () => {
    assert.equal(primoTema(null), null);
    assert.equal(primoTema(""), null);
    assert.equal(primoTema("[]"), null);
    assert.equal(primoTema("non-json"), null);
    assert.equal(primoTema('["   "]'), null);
    assert.equal(primoTema(42), null);
    assert.equal(primoTema('{"a":1}'), null);
  });
});
