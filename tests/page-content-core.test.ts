// ─────────────────────────────────────────────────────────────────────────────
// LO STORE DEI CONTENUTI DI PAGINA, CON UN ESECUTORE FINTO (voce 44).
//
// `creaStorePagine` riceve **come si esegue una query** e **come si apre una
// transazione**: qui gliene diamo due che registrano e rispondono a comando. Si
// esercitano quindi queste righe, non una loro imitazione scritta dentro la
// prova.
//
// ── ⚠️ I TRE GRADI DI PROVA CHE STANNO IN QUESTO FILE, E NON SI CONFONDONO ──
// Sono diversi per forza, e chiamarli tutti «verificato» sarebbe una bugia:
//
//  1. **ESEGUIBILE SU MODELLO** — `postgresFinto` imita `READ COMMITTED`: la
//     fotografia si prende all'inizio di ogni istruzione, le righe di una
//     transazione aperta non le vede nessun altro, il lock d'avviso si libera
//     alla fine e mai prima. Dimostra che **l'algoritmo serializza**. Non
//     dimostra niente su PostgreSQL.
//  2. **STRUTTURALE SULL'SQL** — com'è *scritta* la richiesta: che il lock e
//     l'inserimento siano due istruzioni distinte e in quell'ordine, dentro la
//     transazione. Dice come si chiede, non come si comporta il database.
//  3. **NON ESEGUITA** — la corsa vera con due connessioni PostgreSQL
//     sovrapposte. Qui non c'è un PostgreSQL e questa consegna vieta i servizi
//     esterni: **non è stata fatta**, e nessuna prova di questo file la
//     sostituisce.
//
// ── ⚠️ NON C'È PIÙ UN RAMO CHE SCRIVE SENZA CONTROLLO ──
// `revisioneAttesa` è obbligatoria. Il ramo che la ometteva — «ultimo che
// scrive vince», descritto come comportamento storico per chi salva da uno
// script — non aveva un chiamante il giorno in cui è nato e non ne ha mai
// avuto uno; nel main canonico il parametro non esiste affatto. Qui è rimasta
// una sola prova a guardarlo, ed è una prova di TIPO, dichiarata come tale.
//
// Le tre cose che questo file custodisce:
//  · pubblicare da due pannelli aperti sulla stessa revisione **non** deve
//    seppellire il lavoro di nessuno in silenzio;
//  · la serializzazione la dà un lock per pagina preso **prima** e in
//    un'istruzione **a sé**: è il confine fra le due istruzioni a comprare la
//    fotografia nuova, e senza quel confine il controllo guarda il passato;
//  · il pannello riceve contenuto e revisione dalla **stessa riga**, o la
//    protezione del 409 si gira e diventa un timbro.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import {
  NON_SALVATO,
  REVISIONE_SUPERATA,
  creaStorePagine,
  type EsecutoreSql,
  type EsecutoreTransazione,
  type EsitoSalvataggio,
  type StorePagine,
} from "../src/lib/server/page-content-core";
import { NIENTE_DA_SALVARE } from "../src/lib/page-content";

/**
 * Il testo grezzo di una query drizzle, per guardarci dentro.
 *
 * ⚠️ Solo i pezzi di SQL: in `queryChunks` il testo ha `value` **array di
 * stringhe**, un valore legato ce l'ha semplice. Tenerli insieme faceva
 * comparire «home» dentro quello che chiamavamo SQL, e una prova che cerca una
 * parola non deve poterla trovare in un parametro.
 */
const testoSql = (query: unknown): string => {
  const chunks =
    (query as { queryChunks?: { value?: unknown }[] }).queryChunks ?? [];
  return chunks
    .map((chunk) => (Array.isArray(chunk?.value) ? chunk.value.join("") : ""))
    .join(" ");
};

/**
 * I valori legati alla query: i pezzi di `queryChunks` che non sono testo.
 *
 * ⚠️ MISURATO, NON DEDOTTO. In drizzle 0.45 un valore semplice sta in
 * `queryChunks` **così com'è** — «home» è la stringa «home», non un oggetto con
 * un `.value`. La prima stesura leggeva `chunk.value` per tutti e otteneva
 * `undefined` da ogni parametro: il modello confrontava «undefined» con
 * «undefined», trovava tutto uguale e lasciava passare due scritture. Sarebbe
 * stato un rosso giusto per il motivo sbagliato — cioè un rosso che poi diventa
 * verde senza che nessuno abbia corretto niente.
 */
const parametriDi = (query: unknown): unknown[] => {
  const chunks = (query as { queryChunks?: unknown[] }).queryChunks ?? [];
  return chunks
    .filter((chunk) => !Array.isArray((chunk as { value?: unknown } | null)?.value))
    .map((chunk) => {
      // Un `Param` porta il valore dentro `.value`; un valore semplice è già lui.
      const dentro = (chunk as { value?: unknown } | null)?.value;
      return dentro === undefined ? chunk : dentro;
    });
};

/**
 * Il banco a risposte preordinate: registra le istruzioni e risponde in
 * ordine. Serve alle prove sul **contratto** (cosa si chiede, cosa si conclude
 * da una risposta).
 *
 * ⚠️ La sua `inTransazione` non serializza niente: esegue il corpo e basta,
 * segnando quali istruzioni sono passate di lì. È un registratore, non un
 * modello di database — la serializzazione la prova `postgresFinto` più sotto.
 */
const banco = (risposte: unknown[]) => {
  const query: string[] = [];
  const dentro: boolean[] = [];
  const parametri: unknown[][] = [];
  let invalidazioni = 0;
  const esecutore =
    (inTransazione: boolean): EsecutoreSql =>
    async (q) => {
      query.push(testoSql(q));
      parametri.push(parametriDi(q));
      dentro.push(inTransazione);
      const risposta = risposte[query.length - 1];
      if (risposta instanceof Error) throw risposta;
      return risposta;
    };
  const store = creaStorePagine({
    esegui: esecutore(false),
    inTransazione: (fn) => fn(esecutore(true)),
    invalida: () => {
      invalidazioni += 1;
    },
  });
  return { store, query, dentro, parametri, invalidazioni: () => invalidazioni };
};

const contenuto = { blocks: [], sections: { gratis: { heading: "Ciao" } } };

const jsonHome = (heading: string) =>
  JSON.stringify({ blocks: [], sections: { hero: { heading, body: "" } } });

// ─────────────────────────────────────────────────────────────────────────────
// UN MODELLO DI POSTGRESQL SOTTO `READ COMMITTED`
//
// Ridotto alle tre regole che decidono questa correzione, e a nient'altro:
//
//  1. ogni **istruzione** prende la sua fotografia all'INIZIO. È la regola che
//     rende inutile il controllo dentro la INSERT: due istruzioni sovrapposte
//     fotografano lo stesso «ultimo» e passano tutte e due.
//  2. le righe di una transazione aperta non le vede nessun altro finché non
//     si conferma.
//  3. `pg_advisory_xact_lock` si libera alla FINE della transazione, mai prima.
//     È questo che manda la seconda istruzione a fotografare **dopo** la
//     conferma della prima.
//
// ⚠️ È UN MODELLO. Vale quanto le tre regole qui sopra sono fedeli, e non un
// grammo di più. La corsa con due connessioni PostgreSQL vere non è stata
// eseguita.
// ─────────────────────────────────────────────────────────────────────────────
type RigaFinta = { id: string; page: string; content: string; authorId: string | null };

/** Lascia scorrere tutti i microtask pendenti: il modello non fa vera I/O. */
const quiete = async () => {
  for (let i = 0; i < 200; i += 1) await Promise.resolve();
};

const postgresFinto = ({ sospendiScritture = false } = {}) => {
  const confermate: RigaFinta[] = [];
  const lockPresi = new Set<string>();
  const codaLock: { chiave: string; sblocca: () => void }[] = [];
  const eseguite: { testo: string; parametri: unknown[]; transazione: number | null }[] = [];

  const cancello: { attesa: Promise<void>; apri: () => void } = {
    attesa: Promise.resolve(),
    apri: () => {},
  };
  if (sospendiScritture) {
    cancello.attesa = new Promise<void>((r) => {
      cancello.apri = r;
    });
  }

  /** L'ultima riga di quella pagina in una data fotografia. */
  const ultima = (fotografia: RigaFinta[], page: string): string | null => {
    for (let i = fotografia.length - 1; i >= 0; i -= 1) {
      if (fotografia[i].page === page) return fotografia[i].id;
    }
    return null;
  };

  const rilasciaLock = (chiave: string) => {
    lockPresi.delete(chiave);
    const i = codaLock.findIndex((v) => v.chiave === chiave);
    if (i < 0) return;
    const prossimo = codaLock.splice(i, 1)[0];
    lockPresi.add(prossimo.chiave);
    prossimo.sblocca();
  };

  // `effimero` = si sta eseguendo il corpo SENZA una transazione vera: il lock
  // non mette in fila nessuno e ogni riga si conferma da sola. Non è uno
  // spaventapasseri: è esattamente ciò che succederebbe cablando
  // `inTransazione` sul driver `neon-http`, che le transazioni le rifiuta.
  type Contesto = { id: number; pendenti: RigaFinta[]; lock: string[]; effimero: boolean };

  const esecutore =
    (ctx: Contesto | null): EsecutoreSql =>
    async (query) => {
      const testo = testoSql(query);
      const p = parametriDi(query);
      eseguite.push({ testo, parametri: p, transazione: ctx?.id ?? null });

      if (/pg_advisory_xact_lock/.test(testo)) {
        assert.ok(
          ctx,
          "lock d'avviso preso FUORI da una transazione: si libererebbe subito e non serializzerebbe niente",
        );
        const chiave = String(p[0]);
        // Senza transazione il lock si scioglie appena finita l'istruzione:
        // si prende e si molla, e non mette in fila nessuno.
        if (ctx.effimero) return { rows: [] };
        if (lockPresi.has(chiave)) {
          await new Promise<void>((sblocca) => codaLock.push({ chiave, sblocca }));
        } else {
          lockPresi.add(chiave);
        }
        ctx.lock.push(chiave);
        return { rows: [] };
      }

      if (/INSERT INTO "page_content"/.test(testo)) {
        const guardata = /IS NOT DISTINCT FROM/.test(testo);
        // Se un giorno l'ordine dei valori cambia, questa prova deve rompersi
        // rumorosamente invece di leggere il parametro sbagliato in silenzio.
        assert.equal(
          p.length,
          guardata ? 6 : 4,
          `valori legati all'INSERT: ${p.length}. Il modello legge per posizione: se l'istruzione è cambiata, va aggiornato qui.`,
        );
        const page = String(p[1]);
        // ⚠️ LA FOTOGRAFIA SI PRENDE QUI, PRIMA DEL CANCELLO. È tutta la
        //    correzione in una riga: `READ COMMITTED` fotografa all'inizio
        //    dell'istruzione, non quando l'istruzione finisce.
        const fotografia = [...confermate, ...(ctx?.pendenti ?? [])];
        await cancello.attesa;
        if (guardata && ultima(fotografia, page) !== (p[5] == null ? null : String(p[5]))) {
          return { rows: [] };
        }
        const riga: RigaFinta = {
          id: String(p[0]),
          page,
          content: String(p[2]),
          authorId: p[3] == null ? null : String(p[3]),
        };
        if (ctx && !ctx.effimero) ctx.pendenti.push(riga);
        else confermate.push(riga);
        return { rows: [{ id: riga.id }] };
      }

      const visibili = [...confermate, ...(ctx?.pendenti ?? [])];
      const page = String(p[0]);
      // Se l'estrazione dei valori si rompe, `page` diventa «undefined» e ogni
      // lettura risponde «niente»: un modello che non trova mai nulla dà verdi
      // per cecità. Meglio che esploda.
      assert.ok(
        page && page !== "undefined",
        `pagina non estratta dai valori legati (${page}): il modello non sta leggendo la query`,
      );
      const trovata = [...visibili].reverse().find((r) => r.page === page);

      // L'ordine conta: la lettura del pannello chiede due colonne e va
      // riconosciuta prima di quella che ne chiede una sola.
      if (/SELECT "id", "content"/.test(testo)) {
        return { rows: trovata ? [{ id: trovata.id, content: trovata.content }] : [] };
      }
      if (/SELECT "content"/.test(testo)) {
        return { rows: trovata ? [{ content: trovata.content }] : [] };
      }
      if (/SELECT "id"/.test(testo)) {
        return { rows: trovata ? [{ id: trovata.id }] : [] };
      }
      throw new Error(`istruzione non modellata: ${testo}`);
    };

  let contatore = 0;
  const inTransazione: EsecutoreTransazione = async (fn) => {
    const ctx: Contesto = { id: (contatore += 1), pendenti: [], lock: [], effimero: false };
    try {
      const esito = await fn(esecutore(ctx));
      confermate.push(...ctx.pendenti); // COMMIT
      return esito;
    } finally {
      // I lock si liberano DOPO la conferma, mai prima: è la regola 3.
      for (const chiave of ctx.lock) rilasciaLock(chiave);
    }
  };

  /**
   * Lo stesso corpo, ma **senza** una transazione vera: niente attesa sul lock,
   * niente conferma in blocco. Serve come controprova — è l'unica variabile che
   * si cambia per far ricomparire il difetto.
   */
  const senzaTransazione: EsecutoreTransazione = async (fn) =>
    fn(esecutore({ id: (contatore += 1), pendenti: [], lock: [], effimero: true }));

  return {
    esegui: esecutore(null),
    inTransazione,
    senzaTransazione,
    semina: (riga: RigaFinta) => confermate.push(riga),
    righe: () => [...confermate],
    eseguite: () => eseguite.map((v) => v.testo),
    eseguiteComplete: () => [...eseguite],
    apriCancello: () => cancello.apri(),
  };
};

const fallito = (esito: EsitoSalvataggio): Extract<EsitoSalvataggio, { ok: false }> => {
  assert.equal(esito.ok, false, "atteso un rifiuto, è riuscito");
  return esito as Extract<EsitoSalvataggio, { ok: false }>;
};

// ─────────────────────────────────────────────────────────────────────────────

describe("due pubblicazioni sovrapposte: chi arriva secondo non seppellisce", () => {
  it("MODELLO: stessa revisione, due scritture in corsa, una sola entra", async () => {
    // Le due scritture partono con la stessa revisione sotto gli occhi — è il
    // caso vero: due pannelli aperti sulla stessa pagina. Il cancello tiene
    // ferma la prima **dentro** la sua istruzione di scrittura, così la
    // seconda parte prima che la prima abbia confermato.
    const pg = postgresFinto({ sospendiScritture: true });
    pg.semina({ id: "r1", page: "home", content: jsonHome("prima"), authorId: null });
    const store = creaStorePagine({
      esegui: pg.esegui,
      inTransazione: pg.inTransazione,
      invalida: () => {},
    });

    const a = store.salva({ page: "home", content: contenuto, authorId: "a", revisioneAttesa: "r1" });
    await quiete();
    const b = store.salva({ page: "home", content: contenuto, authorId: "b", revisioneAttesa: "r1" });
    await quiete();
    pg.apriCancello();
    const [ea, eb] = await Promise.all([a, b]);

    const riusciti = [ea, eb].filter((e) => e.ok).length;
    assert.equal(
      riusciti,
      1,
      `hanno pubblicato in ${riusciti}: la seconda ha seppellito la prima senza dirlo a nessuno`,
    );
    assert.equal(
      pg.righe().length,
      2,
      `righe in tabella: ${pg.righe().length} (la seminata più una sola nuova)`,
    );
    const perso = fallito([ea, eb].find((e) => !e.ok) as EsitoSalvataggio);
    assert.equal(perso.conflitto, true, "il rifiuto non è dichiarato conflitto: il pannello direbbe «riprova»");
    assert.equal(perso.error, REVISIONE_SUPERATA);
  });

  it("CONTROLLO POSITIVO: tolta la sola transazione, la sepoltura torna", async () => {
    // ⚠️ Senza questa prova quella qui sopra non varrebbe niente: un modello
    // che non riesce a far succedere il difetto darebbe verde per cecità, non
    // per correttezza.
    //
    // Ed è una controprova STRETTA: identica riga per riga alla corsa qui
    // sopra — stesso codice di prodotto, stessa revisione dichiarata, stesso
    // cancello — tranne UNA cosa, che la transazione non c'è. Il lock viene
    // chiesto lo stesso e non mette in fila nessuno, perché un lock di
    // transazione senza transazione si scioglie subito. Se il difetto
    // ricompare solo quando si toglie quella, allora è quella a reggerlo: non
    // il controllo dentro la INSERT, che qui è identico e non basta.
    const pg = postgresFinto({ sospendiScritture: true });
    pg.semina({ id: "r1", page: "home", content: jsonHome("prima"), authorId: null });
    const store = creaStorePagine({
      esegui: pg.esegui,
      inTransazione: pg.senzaTransazione,
      invalida: () => {},
    });

    const a = store.salva({ page: "home", content: contenuto, authorId: "a", revisioneAttesa: "r1" });
    await quiete();
    const b = store.salva({ page: "home", content: contenuto, authorId: "b", revisioneAttesa: "r1" });
    await quiete();
    pg.apriCancello();
    const [ea, eb] = await Promise.all([a, b]);

    assert.equal(
      [ea, eb].filter((e) => e.ok).length,
      2,
      "il modello non ha lasciato scrivere in due: non sa far succedere il difetto, e il verde dell'altra prova non varrebbe niente",
    );
    assert.equal(pg.righe().length, 3, "la seconda scrittura non è stata registrata");
  });

  it("MODELLO: due pagine diverse non si mettono in coda a vicenda", async () => {
    // Il lock è per pagina. Se fosse globale, pubblicare su /prezzi
    // aspetterebbe chi sta pubblicando sulla home — corretto e inutilmente
    // lento, e nessuno se ne accorgerebbe finché non dà fastidio.
    const pg = postgresFinto({ sospendiScritture: true });
    const store = creaStorePagine({
      esegui: pg.esegui,
      inTransazione: pg.inTransazione,
      invalida: () => {},
    });
    const a = store.salva({ page: "home", content: contenuto, authorId: "a", revisioneAttesa: null });
    await quiete();
    const b = store.salva({
      // ⚠️ `hero`, non `apertura`: su /prezzi l'unica sezione riscrivibile si
      // chiama `hero` (`SEZIONI_APERTURA`). Con un nome inventato il contenuto
      // si svuota al cancello e la prova fallirebbe per «niente da salvare»
      // dando la colpa al lock.
      page: "prezzi",
      content: { blocks: [], sections: { hero: { heading: "Ciao" } } },
      authorId: "b",
      revisioneAttesa: null,
    });
    await quiete();
    pg.apriCancello();
    const [ea, eb] = await Promise.all([a, b]);
    assert.equal(ea.ok, true, ea.ok ? "" : ea.error);
    assert.equal(
      eb.ok,
      true,
      eb.ok ? "" : `una pagina ha bloccato l'altra, o il contenuto non è passato: ${eb.error}`,
    );
  });
});

describe("STRUTTURALE: com'è scritta la richiesta di scrittura", () => {
  it("il lock e l'inserimento sono due istruzioni distinte, in quest'ordine, dentro la transazione", async () => {
    // ⚠️ AFFERMAZIONE STRUTTURALE, non comportamentale: dice come è **scritto**
    // l'SQL, non come si comporta PostgreSQL. Il comportamento lo mostra la
    // corsa sul modello qui sopra, e solo sul modello.
    //
    // Perché due istruzioni e non una: sotto `READ COMMITTED` la fotografia si
    // prende all'inizio dell'istruzione. Un lock preso nella STESSA istruzione
    // dell'INSERT arriverebbe troppo tardi — il controllo guarderebbe comunque
    // la fotografia di prima. È il confine fra le due istruzioni che compra la
    // lettura fresca.
    const { store, query, dentro, parametri } = banco([
      { rows: [] }, // il lock
      { rows: [{ id: "nuova" }] }, // l'inserimento
    ]);
    const esito = await store.salva({
      page: "home",
      content: contenuto,
      authorId: "u1",
      revisioneAttesa: "vecchia",
    });

    assert.equal(esito.ok, true);
    assert.equal(query.length, 2, `istruzioni eseguite: ${query.length}`);
    assert.deepEqual(dentro, [true, true], "un'istruzione è uscita dalla transazione");

    assert.match(query[0], /pg_advisory_xact_lock/);
    assert.match(query[0], /hashtextextended/);
    assert.doesNotMatch(
      query[0],
      /INSERT INTO/,
      "lock e INSERT nella stessa istruzione: la fotografia sarebbe quella di prima del lock",
    );
    // La chiave è per pagina, e si legge nel valore legato, non nel testo.
    assert.equal(parametri[0][0], "page-content:home");

    assert.match(query[1], /INSERT INTO "page_content"/);
    assert.match(query[1], /IS NOT DISTINCT FROM/);
    assert.match(query[1], /RETURNING/);
  });

  it("CONTRATTO DI TIPO: una scrittura senza revisione non compila", () => {
    // ⚠️ NON È UNA PROVA DI CONCORRENZA, e non dimostra niente su nessuna
    // corsa: non esegue una sola query. Dice una cosa sola, e la dice a `tsc`
    // invece che a runtime — che il percorso «scrivi senza controllo» non è
    // più **esprimibile**. Vale quanto vale il cancello `typecheck`, non un
    // grammo di più.
    //
    // Perché serve: la rotta passa `revision ?? null`. Se qualcuno togliesse
    // quel `?? null`, un corpo JSON senza `revision` arriverebbe come
    // `undefined`; finché il campo era facoltativo, quella modifica compilava
    // e riaccendeva l'ultimo-che-scrive-vince senza far cadere nessuna prova.
    // La riga qui sotto pretende un errore di tipo: se il campo tornasse
    // facoltativo, l'errore sparirebbe e `@ts-expect-error` farebbe fallire
    // proprio qui.
    type Argomenti = Parameters<StorePagine["salva"]>[0];
    const dichiarata: Argomenti = {
      page: "home",
      content: contenuto,
      authorId: null,
      revisioneAttesa: null,
    };
    // @ts-expect-error `revisioneAttesa` è obbligatoria: senza, non compila
    const omessa: Argomenti = { page: "home", content: contenuto, authorId: null };
    assert.ok(dichiarata && omessa);
  });

  it("METRO: i valori legati si leggono davvero, e il testo SQL non se li porta dentro", async () => {
    // ⚠️ È il metro di tutte le prove sul modello. Se cade, il modello
    // confronta `undefined` con `undefined`, trova tutto uguale e lascia
    // passare qualunque cosa: i verdi qui sopra non varrebbero niente. È già
    // successo nella prima stesura di questo file.
    const { store, query, parametri } = banco([{ rows: [] }, { rows: [{ id: "nuova" }] }]);
    await store.salva({
      page: "home",
      content: contenuto,
      authorId: "u1",
      revisioneAttesa: "vecchia",
    });
    assert.deepEqual(parametri[0], ["page-content:home"], "la chiave del lock non si legge");
    assert.equal(parametri[1][1], "home", "la pagina non si legge dall'INSERT");
    assert.equal(parametri[1][5], "vecchia", "la revisione attesa non si legge dall'INSERT");
    assert.doesNotMatch(query[1], /vecchia/, "un valore legato è finito in quello che chiamiamo SQL");
  });

  it("l'esito porta la revisione nuova", async () => {
    const { store } = banco([{ rows: [] }, { rows: [{ id: "x" }] }]);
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
    const scritto = banco([{ rows: [] }, { rows: [{ id: "x" }] }]);
    await scritto.store.salva({
      page: "home",
      content: contenuto,
      authorId: null,
      revisioneAttesa: null,
    });
    assert.equal(scritto.invalidazioni(), 1);

    const conflitto = banco([{ rows: [] }, { rows: [] }]);
    await conflitto.store.salva({
      page: "home",
      content: contenuto,
      authorId: null,
      revisioneAttesa: "vecchia",
    });
    assert.equal(conflitto.invalidazioni(), 0, "invalidata senza aver scritto");
  });

  // ── ⚠️ L'INVALIDAZIONE CHE LANCIA NON DEVE NEGARE UNA SCRITTURA CONFERMATA ──
  //
  // Misurato il 15/8 contro un PostgreSQL 16 vero, con il trasporto vero: lo
  // store di produzione ha inserito la riga — c'era, con il contenuto giusto —
  // e ha restituito `NON_SALVATO`. La riga era gia' confermata; a lanciare era
  // `revalidateTag`, che fuori da una richiesta Next dice «Invariant: static
  // generation store missing».
  //
  // `invalida()` sta DENTRO il `try`, dopo la transazione. Quindi un guasto
  // della cache — l'unica cosa che a quel punto puo' ancora andare storta —
  // viene raccontato a chi pubblica come «il database non ha risposto». E' il
  // contrario di quello che il commento sopra `invalida()` promette: si
  // annuncia una scrittura solo quando e' confermata. Qui si NEGA una
  // scrittura che e' confermata.
  //
  // Non e' teoria, ed e' peggio di un messaggio sbagliato: chi legge
  // «non salvato» ripubblica, la revisione nel frattempo e' cambiata davvero,
  // e al secondo tentativo si sente dire che «qualcun altro ha pubblicato».
  // Nessuno ha pubblicato: era lui, la prima volta.
  it("se l'invalidazione lancia, la scrittura confermata resta riuscita", async () => {
    const query: string[] = [];
    const store = creaStorePagine({
      esegui: async () => ({ rows: [] }),
      inTransazione: (fn) =>
        fn(async (q) => {
          query.push(testoSql(q));
          // La INSERT e' la seconda istruzione e torna una riga: scritto.
          return query.length === 2 ? { rows: [{ id: "nuova" }] } : { rows: [] };
        }),
      invalida: () => {
        throw new Error("Invariant: static generation store missing in revalidateTag");
      },
    });

    const esito = await store.salva({
      page: "home",
      content: contenuto,
      authorId: null,
      revisioneAttesa: null,
    });

    // La riga e' stata inserita: la INSERT ha risposto con un id.
    assert.match(query[1] ?? "", /INSERT INTO "page_content"/);
    assert.equal(
      esito.ok,
      true,
      "una scrittura confermata dichiarata fallita perche' la cache non si e' invalidata",
    );
    assert.notEqual(
      (esito as { error?: string }).error,
      NON_SALVATO,
      "manda a cercare un guasto del database che non c'e'",
    );
  });

  // ── ⚠️ E NON DEVE NEMMENO SPARIRE ────────────────────────────────────────
  //
  // Salvare la scrittura tacendo il guasto scambia un difetto rumoroso con uno
  // silenzioso, e il silenzioso e' peggio: l'invalidazione persa vuol dire che
  // il sito pubblico continua a mostrare il testo di PRIMA finche' la cache non
  // scade da sola. Chi ha pubblicato ha letto «Pubblicato», quindi non sta
  // guardando; chi visita vede un contenuto vecchio e non ha modo di saperlo.
  // Un `catch` vuoto qui e' esattamente il modo in cui un guasto operativo non
  // arriva mai a nessuno.
  //
  // Quindi la regola e' doppia, e le due meta' non si sostituiscono a vicenda:
  // la scrittura resta RIUSCITA **e** il guasto viene DETTO, una volta sola.
  it("il guasto dell'invalidazione si segnala, una volta sola, senza far fallire la scrittura", async () => {
    const segnalazioni: { messaggio: string; errore: unknown }[] = [];
    const esploso = new Error("Invariant: static generation store missing in revalidateTag");
    let query = 0;
    const store = creaStorePagine({
      esegui: async () => ({ rows: [] }),
      inTransazione: (fn) =>
        fn(async () => {
          query += 1;
          return query === 2 ? { rows: [{ id: "nuova" }] } : { rows: [] };
        }),
      invalida: () => {
        throw esploso;
      },
      segnala: (messaggio, errore) => segnalazioni.push({ messaggio, errore }),
    });

    const esito = await store.salva({
      page: "home",
      content: contenuto,
      authorId: null,
      revisioneAttesa: null,
    });

    assert.equal(esito.ok, true, "la scrittura confermata deve restare riuscita");
    assert.equal(
      segnalazioni.length,
      1,
      `il guasto dell'invalidazione deve essere segnalato esattamente una volta (segnalazioni: ${segnalazioni.length})`,
    );
    assert.equal(
      segnalazioni[0]?.errore,
      esploso,
      "e deve portarsi dietro l'errore vero, non solo una frase",
    );
    assert.match(
      segnalazioni[0]?.messaggio ?? "",
      /cache|invalida/i,
      "il messaggio deve dire di che guasto si tratta",
    );
  });

  it("quando l'invalidazione funziona non si segnala niente", async () => {
    // Il controllo positivo del controllo: se segnalasse sempre, la prova qui
    // sopra sarebbe verde per il motivo sbagliato e il registro diventerebbe
    // rumore che nessuno legge piu'.
    const segnalazioni: string[] = [];
    let query = 0;
    const store = creaStorePagine({
      esegui: async () => ({ rows: [] }),
      inTransazione: (fn) =>
        fn(async () => {
          query += 1;
          return query === 2 ? { rows: [{ id: "nuova" }] } : { rows: [] };
        }),
      invalida: () => {},
      segnala: (messaggio) => segnalazioni.push(messaggio),
    });

    const esito = await store.salva({
      page: "home",
      content: contenuto,
      authorId: null,
      revisioneAttesa: null,
    });

    assert.equal(esito.ok, true);
    assert.deepEqual(segnalazioni, [], "segnalato un guasto che non c'e' stato");
  });
});

describe("revisione superata: si rifiuta invece di sovrascrivere", () => {
  it("zero righe inserite = conflitto, non successo", async () => {
    const { store } = banco([{ rows: [] }, { rows: [] }]);
    const esito = fallito(
      await store.salva({
        page: "home",
        content: contenuto,
        authorId: "u1",
        revisioneAttesa: "una-vecchia",
      }),
    );
    assert.equal(esito.conflitto, true);
    assert.equal(esito.error, REVISIONE_SUPERATA);
  });

  it("un conflitto non è un guasto: i due esiti si distinguono", async () => {
    const guasto = banco([new Error("database muto")]);
    const esitoGuasto = fallito(
      await guasto.store.salva({
        page: "home",
        content: contenuto,
        authorId: null,
        revisioneAttesa: null,
      }),
    );
    // Senza `conflitto` il pannello dice «riprova»; con `conflitto` dice
    // «ricarica». Confonderli manda l'utente a rifare la cosa sbagliata.
    assert.notEqual(esitoGuasto.conflitto, true);
  });

  it("una transazione che non si apre non diventa una scrittura riuscita", async () => {
    // Il pool transazionale può non esserci (nessuna `DATABASE_URL`, WebSocket
    // negato). Si fallisce CHIUSI: mai `ok: true` senza aver scritto, e mai un
    // conflitto — che manderebbe a ricaricare per un guasto.
    const query: string[] = [];
    const store = creaStorePagine({
      esegui: async (q) => {
        query.push(testoSql(q));
        return { rows: [] };
      },
      inTransazione: () => Promise.reject(new Error("pool non disponibile")),
      invalida: () => assert.fail("invalidata senza aver scritto"),
    });
    const esito = fallito(
      await store.salva({
        page: "home",
        content: contenuto,
        authorId: null,
        revisioneAttesa: "vecchia",
      }),
    );
    assert.notEqual(esito.conflitto, true);
    assert.equal(query.length, 0, "ha scritto fuori dalla transazione dopo che la transazione è fallita");
  });

  it("null dichiarato = «non c'era niente»: se ora c'è, è conflitto", async () => {
    const { store, query } = banco([{ rows: [] }, { rows: [] }]);
    const esito = fallito(
      await store.salva({
        page: "home",
        content: contenuto,
        authorId: null,
        revisioneAttesa: null,
      }),
    );
    assert.equal(esito.conflitto, true);
    assert.match(query[1], /IS NOT DISTINCT FROM/);
  });

});

describe("si fallisce chiusi", () => {
  it("database muto: nessuna scrittura dichiarata riuscita", async () => {
    const { store, invalidazioni } = banco([new Error("giù")]);
    const esito = await store.salva({
      page: "home",
      content: contenuto,
      authorId: null,
      revisioneAttesa: null,
    });
    assert.equal(esito.ok, false);
    assert.equal(invalidazioni(), 0);
  });

  it("un contenuto vuoto non arriva nemmeno al database", async () => {
    const { store, query } = banco([]);
    const esito = fallito(
      await store.salva({
        page: "home",
        content: { blocks: [], sections: {} },
        authorId: null,
        revisioneAttesa: null,
      }),
    );
    assert.equal(esito.error, NIENTE_DA_SALVARE);
    assert.equal(query.length, 0, "ha interrogato il database per niente");
  });

  it("una riscrittura che questa pagina non ha viene scartata al cancello", async () => {
    // `/prezzi` ha la sola apertura: `gratis` non deve entrare nel database.
    const { store } = banco([{ rows: [] }]);
    const esito = fallito(
      await store.salva({
        page: "prezzi",
        content: { blocks: [], sections: { gratis: { heading: "X" } } },
        authorId: null,
        revisioneAttesa: null,
      }),
    );
    assert.equal(esito.error, NIENTE_DA_SALVARE);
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

describe("il pannello legge una coppia coerente: contenuto e revisione", () => {
  it("CONTROLLO POSITIVO: contenuto in cache più revisione fresca è una coppia che DISCORDA", async () => {
    // ⚠️ Questa prova non chiede niente di nuovo al prodotto: mostra il
    // difetto. `getPublishedPageContent` passa da `unstable_cache` e può
    // rispondere con un valore calcolato prima; `getPageContentRevision` no, e
    // il commento nello store lo dichiara pure. Qui la cache è al suo minimo
    // onesto — il valore letto un istante fa.
    const pg = postgresFinto();
    pg.semina({ id: "r1", page: "home", content: jsonHome("vecchio"), authorId: null });
    const store = creaStorePagine({
      esegui: pg.esegui,
      inTransazione: pg.inTransazione,
      invalida: () => {},
    });

    const inCache = await store.leggiPubblicato("home");
    // Nel frattempo qualcun altro pubblica.
    pg.semina({ id: "r2", page: "home", content: jsonHome("nuovo"), authorId: null });
    const revisioneFresca = await store.revisione("home");

    assert.equal(inCache?.sections?.hero?.heading, "vecchio");
    assert.equal(revisioneFresca, "r2");
    // La coppia («vecchio», r2) è il danno: con r2 il salvataggio PASSA il
    // controllo del 409 — e quello che passa è «vecchio». La protezione non
    // fallisce, si gira: diventa il timbro che autorizza la sepoltura.
  });

  it("una sola istruzione, una sola riga: la coppia non può discordare", async () => {
    const pg = postgresFinto();
    pg.semina({ id: "r1", page: "home", content: jsonHome("vecchio"), authorId: null });
    pg.semina({ id: "r2", page: "home", content: jsonHome("nuovo"), authorId: null });
    const store = creaStorePagine({
      esegui: pg.esegui,
      inTransazione: pg.inTransazione,
      invalida: () => {},
    });

    const pannello = await store.leggiPerPannello("home");
    assert.equal(pannello.revisione, "r2");
    assert.equal(pannello.content?.sections?.hero?.heading, "nuovo");
    assert.equal(
      pg.eseguite().length,
      1,
      `istruzioni: ${pg.eseguite().length}. Due letture separate possono cadere ai lati di una pubblicazione.`,
    );
  });

  it("nessuna versione: coppia vuota, non pagina vuota", async () => {
    const pg = postgresFinto();
    const store = creaStorePagine({
      esegui: pg.esegui,
      inTransazione: pg.inTransazione,
      invalida: () => {},
    });
    const pannello = await store.leggiPerPannello("home");
    assert.equal(pannello.revisione, null);
    assert.equal(pannello.content, null);
  });

  it("database muto: coppia vuota, senza esplodere", async () => {
    const { store } = banco([new Error("giù")]);
    const pannello = await store.leggiPerPannello("home");
    assert.equal(pannello.revisione, null);
    assert.equal(pannello.content, null);
  });

  it("STRUTTURALE: la rotta del pannello non accoppia la cache con la revisione fresca", () => {
    // ⚠️ AFFERMAZIONE STRUTTURALE sul sorgente della rotta. Il comportamento
    // della coppia lo provano le due prove qui sopra; questa impedisce che la
    // vecchia composizione rientri da un'altra parte.
    const sorgente = readFileSync(
      join(
        fileURLToPath(new URL("..", import.meta.url)),
        // I due gestori sono usciti da `admin.ts` con la voce 44: adesso
        // vivono qui, e `admin.ts` li monta soltanto.
        "src/app/api/[[...route]]/admin-pagine.ts",
      ),
      "utf8",
    );
    const inizio = sorgente.indexOf('.get("/pages/:page"');
    const fine = sorgente.indexOf(".post(", inizio);
    assert.ok(
      inizio > 0 && fine > inizio,
      "handler GET /pages/:page non trovato: la prova non sta misurando niente",
    );
    const handler = sorgente.slice(inizio, fine);
    assert.match(handler, /store\.leggiPerPannello\(/, "la rotta non chiama la lettura coerente");

    // ⚠️ Il divieto si misura sui SIMBOLI IMPORTATI del modulo delle pagine,
    // non sul testo del gestore.
    // Cercare il nome dentro l'handler dava rosso su un commento che spiegava
    // perché quella lettura non si usa più: un metro che non distingue una
    // chiamata da una parola. L'elenco degli import è netto, e vale per tutto
    // il file invece che per una fetta sola.
    const elenco = sorgente.match(
      /import \{([^}]*)\} from "@\/lib\/server\/page-content-store";/,
    );
    assert.ok(elenco, "import da page-content-store non trovato: la prova non misura niente");
    const simboli = elenco[1].split(",").map((s) => s.trim()).filter(Boolean);
    assert.ok(
      simboli.includes("getPageContentPerPannello"),
      `simboli importati: ${simboli.join(", ")}`,
    );
    assert.ok(
      !simboli.includes("getPublishedPageContent"),
      "la rotta admin importa la lettura in cache: può servire contenuto vecchio con revisione nuova",
    );
    assert.ok(
      !simboli.includes("getPageContentRevision"),
      "la rotta admin importa la revisione sciolta: può cadere dall'altro lato di una pubblicazione",
    );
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
    const { store } = banco([{ rows: [{ content: jsonHome("Ciao") }] }]);
    const letto = await store.leggiPubblicato("home");
    assert.equal(letto?.sections?.hero?.heading, "Ciao");
  });
});
