// ─────────────────────────────────────────────────────────────────────────────
// IL CABLAGGIO VERO, NON LE FUNZIONI PURE (voce 38).
//
// Qui gira `componiPaginaEsplora`, cioe' la funzione che la rotta chiama, con
// un esecutore SQL finto al posto di Neon. Si prova quello che le funzioni pure
// non possono dire:
// · la pagina 2 riceve la CONTINUAZIONE della 1, dalla scorsa salvata;
// · un cursore manomesso non arriva nemmeno al database;
// · un cursore scaduto fa ricominciare invece di rompere;
// · cambiare `limit` o i filtri non permette di riusare una scorsa altrui;
// · senza segreto, o senza tabella, si ripiega sulla via storica DICENDO perche'.
// ─────────────────────────────────────────────────────────────────────────────

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { PgDialect } from "drizzle-orm/pg-core";

import { componiPaginaEsplora } from "../src/lib/server/feed-esplora";

const AMBIENTE = {
  FEED_SEGRETO: "un-segreto-di-prova-lungo-abbastanza-32",
  FEED_ACCESO: "true",
  FEED_ROLLOUT: "100",
  FEED_EPOCA: "1",
};
const ORA = 1_760_000_000_000;
const dialetto = new PgDialect();

/** Un catalogo finto: 60 lavori di 12 autori, formati e temi assortiti. */
const catalogo = Array.from({ length: 60 }, (_, i) => ({
  id: `d${String(i).padStart(3, "0")}`,
  projectId: `p${String(i).padStart(3, "0")}`,
  autoreId: `a${i % 12}`,
  ownerId: `a${i % 12}`,
  width: i % 2 ? 1080 : 1050,
  height: i % 2 ? 1080 : 1400,
  tags: i % 3 === 0 ? '["estate"]' : null,
  pubblicatoMs: ORA - i * 3_600_000,
  giorni: i / 24,
  impression: (i * 13) % 300,
  aperture: (i * 5) % 60,
  posizioneMedia: 1 + (i % 20),
  remix: i % 4,
  commenti: i % 3,
  gradimenti: (i * 7) % 50,
  impressionAutore: (i * 29) % 800,
  cura: null,
  likeCount: (i * 3) % 40,
  useCount: 0,
  title: `Lavoro ${i}`,
  thumbnailUrl: null,
  authorName: `Autore ${i % 12}`,
  authorImage: null,
  authorHandle: `a${i % 12}`,
}));

/** Il database finto: risponde per forma della query e conserva le scorse. */
const creaEsecutore = (opzioni: { scaduta?: boolean } = {}) => {
  const scorse = new Map<string, Record<string, unknown>>();
  const viste: string[] = [];
  const esegui = async (query: Parameters<typeof dialetto.sqlToQuery>[0]) => {
    const { sql: testo, params } = dialetto.sqlToQuery(query);
    viste.push(testo.slice(0, 60).replace(/\s+/g, " "));
    if (testo.includes("information_schema.columns")) return { rows: [] };
    if (testo.includes('DELETE FROM "feed_scorsa"')) return { rows: [] };
    if (testo.includes('INSERT INTO "feed_scorsa"')) {
      const [id, seme, sort, limite, impronta, epoca, versione] = params as string[];
      scorse.set(String(id), {
        id,
        semePseudonimo: seme,
        sort,
        limite,
        improntaFiltri: impronta,
        epoca,
        versione,
        istanteMs: ORA,
        ordine: params[8],
      });
      return { rows: [] };
    }
    if (testo.includes('FROM "feed_scorsa"')) {
      if (opzioni.scaduta) return { rows: [] };
      const riga = scorse.get(String(params[0]));
      return { rows: riga ? [riga] : [] };
    }
    // ⚠️ L'ordine dei controlli conta: anche la query dei CANDIDATI contiene
    // `pd."id" IN (SELECT "id" FROM cand)`. Riconoscendola per quello, la
    // finzione rispondeva ai candidati con l'elenco dei metadati — e la pagina
    // usciva vuota senza che niente fosse rotto nel codice vero.
    if (testo.includes("WITH cand AS")) return { rows: catalogo };
    if (testo.includes('pd."id" IN')) {
      const voluti = new Set((params as string[]).map(String));
      return { rows: catalogo.filter((c) => voluti.has(c.id)) };
    }
    throw new Error(`query non prevista dalla finzione: ${testo.slice(0, 80)}`);
  };
  return { esegui, scorse, viste };
};

const chiama = (
  esegui: ReturnType<typeof creaEsecutore>["esegui"],
  extra: Record<string, unknown> = {},
) =>
  componiPaginaEsplora({
    filtri: {},
    filtroSql: null,
    pagina: 1,
    perPagina: 12,
    identita: "visitatore-uno",
    visitatoreId: null,
    cursoreTesto: null,
    ambiente: AMBIENTE,
    ora: ORA,
    esegui,
    ...extra,
  } as Parameters<typeof componiPaginaEsplora>[0]);

describe("cablaggio: la scorsa attraversa davvero il percorso", () => {
  it("la pagina 1 salva una scorsa e restituisce un cursore", async () => {
    const banco = creaEsecutore();
    const esito = await chiama(banco.esegui);
    assert.equal(esito.ripiego, null);
    if (esito.ripiego !== null) return;
    assert.equal(esito.righe.length, 12);
    assert.match(esito.cursore, /^v1\.[0-9a-f]{32}\./);
    assert.equal(banco.scorse.size, 1);
    assert.equal(esito.diagnostica.daScorsa, false);
  });

  it("la pagina 2 è la CONTINUAZIONE della 1: nessun doppione", async () => {
    const banco = creaEsecutore();
    const uno = await chiama(banco.esegui);
    assert.equal(uno.ripiego, null);
    if (uno.ripiego !== null) return;
    const due = await chiama(banco.esegui, { pagina: 2, cursoreTesto: uno.cursore });
    assert.equal(due.ripiego, null);
    if (due.ripiego !== null) return;
    assert.equal(due.diagnostica.daScorsa, true, "la 2 deve venire dalla scorsa salvata");
    assert.equal(banco.scorse.size, 1, "non deve aprire una scorsa nuova");
    const primi = uno.righe.map((r) => r.id);
    const secondi = due.righe.map((r) => r.id);
    assert.equal(secondi.length, 12);
    assert.deepEqual(primi.filter((id) => secondi.includes(id)), []);
    assert.equal(new Set([...primi, ...secondi]).size, 24);
  });

  it("un cursore manomesso non arriva nemmeno al database", async () => {
    const banco = creaEsecutore();
    const uno = await chiama(banco.esegui);
    if (uno.ripiego !== null) return;
    const [v, id] = uno.cursore.split(".");
    const contraffatto = `${v}.${id}.FIRMAINVENTATA_aaaaaaaaaaaaaaaaaaa`;
    const prima = banco.viste.length;
    const due = await chiama(banco.esegui, { pagina: 2, cursoreTesto: contraffatto });
    assert.equal(due.ripiego, null);
    if (due.ripiego !== null) return;
    // Ha ricominciato invece di continuare, e NON ha letto la scorsa.
    assert.equal(due.diagnostica.daScorsa, false);
    const lettureScorsa = banco.viste
      .slice(prima)
      .filter((t) => t.includes('FROM "feed_scorsa"') && !t.includes("DELETE"));
    assert.deepEqual(lettureScorsa, [], "una firma falsa non deve costare una query");
  });

  it("un cursore SCADUTO alla pagina 2 riporta alla pagina 1, dicendolo", async () => {
    // ⚠️ Questa prova chiedeva la pagina 1, e cosi' non provava niente: con la
    // pagina 1 il reset e' invisibile. Il caso vero e' «sto scorrendo e la mia
    // scorsa e' scaduta», ed e' li' che servire la fetta 13-24 di una fila
    // appena nata salterebbe dodici lavori senza dirlo a nessuno.
    const banco = creaEsecutore();
    const uno = await chiama(banco.esegui);
    if (uno.ripiego !== null) return;
    const scaduto = creaEsecutore({ scaduta: true });
    const due = await chiama(scaduto.esegui, { pagina: 2, cursoreTesto: uno.cursore });
    assert.equal(due.ripiego, null);
    if (due.ripiego !== null) return;
    assert.equal(due.pagina, 1, "deve servire la PRIMA pagina");
    assert.equal(due.resetScorsa, true);
    assert.equal(due.diagnostica.daScorsa, false);
    assert.deepEqual(
      due.righe.map((r) => r.id),
      uno.righe.map((r) => r.id),
      "stessa identita' e stessi filtri: la fila nuova comincia come la vecchia",
    );
  });

  it("cambiare `limit` non permette di riusare la scorsa di prima", async () => {
    const banco = creaEsecutore();
    const uno = await chiama(banco.esegui);
    if (uno.ripiego !== null) return;
    const due = await chiama(banco.esegui, {
      pagina: 2,
      perPagina: 24,
      cursoreTesto: uno.cursore,
    });
    assert.equal(due.ripiego, null);
    if (due.ripiego !== null) return;
    assert.equal(due.diagnostica.daScorsa, false, "il legame doveva rifiutare il trapianto");
  });

  it("cambiare i filtri nemmeno", async () => {
    const banco = creaEsecutore();
    const uno = await chiama(banco.esegui);
    if (uno.ripiego !== null) return;
    const due = await chiama(banco.esegui, {
      pagina: 2,
      filtri: { q: "montagna" },
      cursoreTesto: uno.cursore,
    });
    assert.equal(due.ripiego, null);
    if (due.ripiego !== null) return;
    assert.equal(due.diagnostica.daScorsa, false);
  });

  it("il cursore di un altro visitatore non vale", async () => {
    const banco = creaEsecutore();
    const uno = await chiama(banco.esegui);
    if (uno.ripiego !== null) return;
    const due = await chiama(banco.esegui, {
      pagina: 2,
      identita: "visitatore-due",
      cursoreTesto: uno.cursore,
    });
    assert.equal(due.ripiego, null);
    if (due.ripiego !== null) return;
    assert.equal(due.diagnostica.daScorsa, false);
  });

  it("un'epoca nuova invalida i cursori già emessi: è il rollback immediato", async () => {
    const banco = creaEsecutore();
    const uno = await chiama(banco.esegui);
    if (uno.ripiego !== null) return;
    const due = await chiama(banco.esegui, {
      pagina: 2,
      cursoreTesto: uno.cursore,
      ambiente: { ...AMBIENTE, FEED_EPOCA: "2" },
    });
    assert.equal(due.ripiego, null);
    if (due.ripiego !== null) return;
    assert.equal(due.diagnostica.daScorsa, false);
  });
});

describe("cablaggio: i ripieghi dicono perché", () => {
  it("senza segreto si serve la via storica", async () => {
    const banco = creaEsecutore();
    const esito = await chiama(banco.esegui, { ambiente: { FEED_ACCESO: "true", FEED_ROLLOUT: "100" } });
    assert.equal(esito.ripiego, "segreto-assente");
    assert.equal(banco.viste.length, 0, "non deve toccare il database");
  });

  it("con l'interruttore spento non lo vede nessuno", async () => {
    const banco = creaEsecutore();
    const esito = await chiama(banco.esegui, {
      ambiente: { ...AMBIENTE, FEED_ACCESO: "false" },
    });
    assert.equal(esito.ripiego, "spento");
  });

  it("fuori dal rollout si resta sulla via di prima", async () => {
    const banco = creaEsecutore();
    const esito = await chiama(banco.esegui, {
      ambiente: { ...AMBIENTE, FEED_ROLLOUT: "0" },
    });
    assert.equal(esito.ripiego, "fuori-rollout");
  });

  it("una versione storica scelta per nome NON riaccende la lotteria", async () => {
    const banco = creaEsecutore();
    const esito = await chiama(banco.esegui, {
      ambiente: { ...AMBIENTE, FEED_VERSIONE: "musa-v2.0" },
    });
    assert.equal(esito.ripiego, "versione-storica");
    if (esito.ripiego === null) return;
    assert.equal(esito.versioneStorica, "musa-v2.0");
  });

  it("se il database non risponde si ripiega, e il motivo resta generico e vero", async () => {
    const rotto = async () => {
      throw new Error("relation \"feed_scorsa\" does not exist");
    };
    const esito = await chiama(rotto as never);
    // ⚠️ NON «tabella-assente»: era una diagnosi inventata su ogni eccezione,
    // che sarebbe finita nei log mandando a cercare la cosa sbagliata. E un
    // motivo dettagliato su una rotta pubblica racconta com'e' fatto il database.
    assert.equal(esito.ripiego, "errore-feed");
    if (esito.ripiego === null) return;
    assert.equal(esito.cursorePresente, false);
  });

  it("il ripiego sa se la richiesta portava un cursore", async () => {
    const rotto = async () => {
      throw new Error("giu'");
    };
    const esito = await chiama(rotto as never, { pagina: 2, cursoreTesto: "v1.abc.def" });
    assert.equal(esito.ripiego, "errore-feed");
    if (esito.ripiego === null) return;
    assert.equal(esito.cursorePresente, true, "senza questo la via storica servirebbe la pagina 2");
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// IL RESET: una fila nuova si serve dalla PAGINA 1, e lo si dice.
//
// ⚠️ Queste prove falliscono col comportamento di prima, che serviva la fetta
// 25-48 di una scorsa appena nata: ventiquattro lavori saltati in silenzio.
// ═══════════════════════════════════════════════════════════════════════════
describe("reset della scorsa", () => {
  const casi: [string, Record<string, unknown>][] = [
    ["cursore assente", { cursoreTesto: null }],
    ["cursore falso", { cursoreTesto: "v1.0123456789abcdef0123456789abcdef.firmainventata_aaaaaaa" }],
    ["limit cambiato", { perPagina: 24 }],
    ["filtri cambiati", { filtri: { q: "montagna" } }],
    ["identita' diversa", { identita: "un-altro" }],
    ["epoca nuova", { ambiente: { ...AMBIENTE, FEED_EPOCA: "9" } }],
    ["scorsa scaduta", { scaduta: true }],
  ];

  for (const [nome, variante] of casi) {
    it(`pagina 2 con ${nome} → pagina 1 e resetScorsa`, async () => {
      const banco = creaEsecutore();
      const uno = await chiama(banco.esegui);
      assert.equal(uno.ripiego, null);
      if (uno.ripiego !== null) return;
      // «scorsa scaduta» si esercita con un secondo banco che non trova piu'
      // la riga: e' il modo in cui la scadenza si vede da fuori.
      const { scaduta, ...resto } = variante as { scaduta?: boolean };
      const secondo = scaduta ? creaEsecutore({ scaduta: true }) : banco;
      const due = await chiama(secondo.esegui, {
        pagina: 2,
        cursoreTesto: "cursoreTesto" in resto ? resto.cursoreTesto : uno.cursore,
        ...resto,
      });
      assert.equal(due.ripiego, null);
      if (due.ripiego !== null) return;
      assert.equal(due.pagina, 1, "deve servire la PRIMA pagina della fila nuova");
      assert.equal(due.resetScorsa, true, "il browser deve sapere che deve sostituire");
      assert.equal(due.diagnostica.daScorsa, false);
      // La fila nuova comincia dall'INIZIO. Non si confronta con la pagina 1
      // della fila vecchia — cambiando identita' o `limit` cambia anche
      // l'ordine, ed era il confronto sbagliato — ma con la pagina 1 chiesta
      // esplicitamente con GLI STESSI parametri.
      const banco2 = creaEsecutore();
      const attesa = await chiama(banco2.esegui, {
        ...resto,
        pagina: 1,
        cursoreTesto: null,
      });
      assert.equal(attesa.ripiego, null);
      if (attesa.ripiego !== null) return;
      assert.deepEqual(
        due.righe.map((r) => r.id),
        attesa.righe.map((r) => r.id),
        "la fila nuova comincia dall'inizio, non da meta'",
      );
    });
  }

  it("una pagina 2 legittima NON dichiara reset", async () => {
    const banco = creaEsecutore();
    const uno = await chiama(banco.esegui);
    if (uno.ripiego !== null) return;
    const due = await chiama(banco.esegui, { pagina: 2, cursoreTesto: uno.cursore });
    if (due.ripiego !== null) return;
    assert.equal(due.resetScorsa, false);
    assert.equal(due.pagina, 2);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// I BLOCCHI SI RIAPPLICANO A OGNI PAGINA, ANCHE A QUELLE LETTE DALLA SCORSA.
// ═══════════════════════════════════════════════════════════════════════════
describe("autori nascosti", () => {
  /** Una spia: registra cosa riceve, e opzionalmente toglie un autore. */
  const spia = () => {
    const ricevute: Record<string, unknown>[][] = [];
    let bloccato: string | null = null;
    const filtro = (async (righe: Record<string, unknown>[]) => {
      ricevute.push(righe);
      return bloccato === null ? righe : righe.filter((r) => r.ownerId !== bloccato);
    }) as never;
    return {
      filtro,
      ricevute,
      blocca: (chi: string) => {
        bloccato = chi;
      },
    };
  };

  it("un autore bloccato DOPO la pagina 1 sparisce dalla pagina 2", async () => {
    const banco = creaEsecutore();
    const s = spia();
    const uno = await chiama(banco.esegui, { filtraNascosti: s.filtro });
    assert.equal(uno.ripiego, null);
    if (uno.ripiego !== null) return;

    // Prima si GUARDA la fetta grezza della pagina 2, senza filtrare niente:
    // così l'autore che si blocca è per costruzione dentro quella fetta.
    // Sceglierlo dalla pagina 1 non dimostrava niente — poteva non comparire
    // affatto nella 2, e il rifiltro sarebbe stato inutile con la prova verde.
    const primaDelFiltro = s.ricevute.length;
    await chiama(banco.esegui, { pagina: 2, cursoreTesto: uno.cursore, filtraNascosti: s.filtro });
    const fettaGrezza = s.ricevute[primaDelFiltro];
    assert.ok(fettaGrezza?.length, "la pagina 2 deve avere una fetta grezza non vuota");
    const bersaglio = String(fettaGrezza[0].ownerId);
    const quantiNellaFetta = fettaGrezza.filter((r) => r.ownerId === bersaglio).length;
    assert.ok(quantiNellaFetta >= 1, "il bersaglio deve essere nella fetta grezza della pagina 2");

    s.blocca(bersaglio);
    const dopo = await chiama(banco.esegui, {
      pagina: 2,
      cursoreTesto: uno.cursore,
      filtraNascosti: s.filtro,
    });
    assert.equal(dopo.ripiego, null);
    if (dopo.ripiego !== null) return;
    assert.equal(dopo.diagnostica.daScorsa, true, "deve venire dalla scorsa salvata");

    // CONTROPROVA: la fetta grezza conteneva il bersaglio, l'uscita no. Se il
    // rifiltro sparisse, le due sarebbero identiche e questa riga diventerebbe rossa.
    const grezzaDopo = s.ricevute[s.ricevute.length - 1];
    assert.ok(
      grezzaDopo.some((r) => r.ownerId === bersaglio),
      "controprova: senza il rifiltro il bersaglio sarebbe arrivato allo schermo",
    );
    assert.deepEqual(
      dopo.righe.filter((r) => r.ownerId === bersaglio),
      [],
      "lo snapshot non sa chi guarda: il filtro va riapplicato a ogni pagina",
    );
    assert.equal(
      dopo.righe.length,
      grezzaDopo.length - quantiNellaFetta,
      "sono spariti esattamente i lavori dell'autore bloccato",
    );
  });

  it("una pagina 2 svuotata dai blocchi NON spegne la fila", async () => {
    const banco = creaEsecutore();
    const s = spia();
    const uno = await chiama(banco.esegui, { filtraNascosti: s.filtro });
    if (uno.ripiego !== null) return;
    // Lo snapshot è pieno: si filtra soltanto la PAGINA, non i candidati.
    const tuttoVia = (async (righe: Record<string, unknown>[], _chi: string | null) =>
      (righe.length && righe[0].ownerId !== undefined ? [] : righe)) as never;
    const due = await chiama(banco.esegui, {
      pagina: 2,
      cursoreTesto: uno.cursore,
      filtraNascosti: tuttoVia,
    });
    assert.equal(due.ripiego, null);
    if (due.ripiego !== null) return;
    assert.equal(due.diagnostica.daScorsa, true);
    assert.deepEqual(due.righe, []);
    // `nextPage` viene dall'ORDINE salvato, non dalle righe sopravvissute: se
    // dipendesse da quelle, chi ha silenziato molte persone vedrebbe la
    // galleria finire di colpo.
    assert.equal(due.paginaSuccessiva, 3, "l'ordine salvato ha ancora lavori");
  });
});