// ─────────────────────────────────────────────────────────────────────────────
// LO STORE DI PRODUZIONE CONTRO UN POSTGRESQL VERO, SUL TRASPORTO VERO (15/8).
//
// ── CHE COSA MANCAVA ──
// Il commit 33eae6d5 dichiarava lui stesso due limiti, ed erano quelli giusti:
//   1. «il pool WebSocket di Neon non si e' mai aperto in nessuna prova»;
//   2. «l'SQL verificato su PostgreSQL RISPECCHIA quello dello store, non e'
//      emesso da lui: i due anelli si toccano per ispezione, non per
//      esecuzione».
// Le prove di `tests/page-content-core.test.ts` esercitano `creaStorePagine`
// con un esecutore iniettato: dimostrano l'ALGORITMO, e lo fanno bene. Nessuna
// pero' esercita il CABLAGGIO — cioe' che `page-content-store.ts`, il modulo
// che serve i clienti, ottenga davvero `getDbTx` e ci passi dentro il lock e
// l'inserimento. Quel modulo costruisce il suo store all'import, una volta
// sola, e non ha nessun gancio: e' proprio il pezzo che nessuno provava.
//
// Qui lo si esercita per intero: si importa `page-content-store.ts` — non una
// sua imitazione — e si chiama `savePageContent`.
//
// ── ⚠️ CHE COSA QUESTA PROVA **NON** DIMOSTRA ──
// NON dimostra la rete di produzione. Non c'e' nessun endpoint Neon, nessun
// TLS verso Neon, nessun control plane, nessun pooler di Neon. C'e' il DRIVER
// vero (`@neondatabase/serverless`), un WebSocket vero, un `BEGIN … COMMIT`
// vero e un `pg_advisory_xact_lock` vero, contro un PostgreSQL 16 locale ed
// effimero. E' molto piu' di un finto, ed e' molto meno della produzione:
// entrambe le meta' di questa frase contano.
//
// ── COME SI PREPARA (immagini gia' presenti sul disco: non si scarica nulla) ──
//   podman network create imm44
//   podman run -d --name pg44 --network imm44 -p 127.0.0.1:55432:5432 \
//     -e POSTGRES_PASSWORD=prova44 -e POSTGRES_USER=immaginia \
//     -e POSTGRES_DB=immaginia docker.io/library/postgres:16-alpine
//   podman run -d --name ws44 --network imm44 -p 127.0.0.1:55433:80 \
//     -e ALLOW_ADDR_REGEX='.*' ghcr.io/neondatabase/wsproxy:latest
//
// e si lancia con:
//   DATABASE_URL=postgresql://immaginia:prova44@pg44:5432/immaginia \
//   NEON_WS_PROXY=127.0.0.1:55433 npm run prova:44-lock
//
// E si smonta con `podman rm -f pg44 ws44 && podman network rm imm44`.
// Nessun database esterno viene contattato, e niente sopravvive alla prova.
// ─────────────────────────────────────────────────────────────────────────────
import { Pool, neonConfig } from "@neondatabase/serverless";

// ⚠️ CONFIGURATO PRIMA DI QUALUNQUE IMPORT DELLO STORE, e con un import
// STATICO. Sotto `tsx` un `await import("@neondatabase/serverless")` restituisce
// un'ISTANZA DIVERSA da quella dell'import statico (misurato il 15/8:
// `statico === dinamico` torna `false`). Configurare quella sbagliata non
// arriverebbe mai al driver, e la prova sarebbe rossa per il motivo sbagliato.
const PONTE = process.env.NEON_WS_PROXY ?? "127.0.0.1:55433";
const PONTE_MORTO = "127.0.0.1:55999"; // nessuno in ascolto: e' il guasto di trasporto

// ⚠️ UNA STRINGA, NON UNA FUNZIONE, e con `/v1` scritto a mano: e' la stessa
// lezione gia' pagata in `prova-scollega-concorrenza.ts`. Quando `wsProxy` e'
// una stringa il driver ci attacca da solo `?address=<host>:<porta>`, che e'
// come il ponte sa dove andare; il valore predefinito del driver e' `/v2`, che
// vale per il servizio Neon vero e non per questo ponte.
const puntaIlPonte = (dove: string) => {
  neonConfig.wsProxy = `${dove}/v1`;
  neonConfig.useSecureWebSocket = false;
  neonConfig.pipelineTLS = false;
  neonConfig.pipelineConnect = false;
};
puntaIlPonte(PONTE);

const CONNESSIONE = process.env.DATABASE_URL;
if (!CONNESSIONE) {
  console.error(
    [
      "Serve DATABASE_URL che punti al PostgreSQL locale, e NEON_WS_PROXY al ponte.",
      "Vedi le istruzioni in cima a questo file. Non si contatta nessun database esterno.",
    ].join(" "),
  );
  process.exit(2);
}

const ok: string[] = [];
const ko: string[] = [];
const pass = (m: string) => { ok.push(m); console.log("  OK  ", m); };
const fail = (m: string) => { ko.push(m); console.log("  FAIL", m); };
const check = (c: unknown, m: string) => (c ? pass(m) : fail(m));

/** La chiave del lock, calcolata come la calcola il prodotto. */
const CHIAVE_HOME = "page-content:home";

const contenuto = (titolo: string) => ({
  blocks: [],
  sections: { close: { heading: titolo, body: "" } },
});

const main = async () => {
  // ── Una connessione di servizio, per guardare il database da fuori mentre
  //    lo store ci lavora dentro. E' un secondo osservatore, non lo strumento
  //    in prova.
  const spia = new Pool({ connectionString: CONNESSIONE });
  const q = async (testo: string, valori: unknown[] = []) =>
    (await spia.query(testo, valori)).rows as Record<string, unknown>[];

  await q(`CREATE TABLE IF NOT EXISTS "page_content" (
             "id" text PRIMARY KEY, "page" text NOT NULL, "content" text NOT NULL,
             "authorId" text, "createdAt" timestamp NOT NULL DEFAULT now())`);
  await q(`TRUNCATE "page_content"`);

  const righe = async () => Number((await q(`SELECT count(*)::int AS n FROM "page_content"`))[0].n);
  const ultima = async () =>
    (await q(`SELECT "id" FROM "page_content" ORDER BY "createdAt" DESC, "id" DESC LIMIT 1`))[0]
      ?.id as string | undefined;

  // Lo store DI PRODUZIONE. Non `creaStorePagine`: il modulo cablato.
  const { savePageContent } = await import("@/lib/server/page-content-store");
  const { NON_SALVATO, REVISIONE_SUPERATA } = await import(
    "../src/lib/server/page-content-core"
  );
  const { chiudiDbTx } = await import("@/db/drizzle-tx");

  // ══ 1. IL CABLAGGIO SCRIVE DAVVERO, E PASSA DA `getDbTx` ══════════════════
  // `db` (neon-http) non puo' raggiungere questo PostgreSQL: parla il protocollo
  // HTTP di Neon, che qui non esiste. Se la riga compare, l'unica strada che
  // puo' averla scritta e' la connessione transazionale.
  const primo = await savePageContent({
    page: "home",
    content: contenuto("Primo titolo"),
    authorId: null,
    revisioneAttesa: null,
  });
  check(primo.ok === true, `lo store di produzione pubblica davvero (${JSON.stringify(primo)})`);
  check((await righe()) === 1, `e la riga e' nel database (${await righe()})`);
  check(
    primo.ok && (await ultima()) === primo.revisione,
    "la revisione dichiarata e' l'id della riga che c'e' davvero",
  );

  // Il contenuto salvato e' quello RIPULITO, non quello grezzo.
  const salvato = (await q(`SELECT "content" FROM "page_content" LIMIT 1`))[0].content as string;
  check(
    JSON.parse(salvato).sections.close.heading === "Primo titolo",
    "il contenuto nel database e' quello ripulito dallo store",
  );

  // ══ 2. IL LOCK C'E', E VIENE PRESO PRIMA DELL'INSERIMENTO ═════════════════
  // Non si legge un log e non si ispeziona una stringa: si TIENE il lock da
  // fuori e si guarda lo store fermarsi.
  const guardiano = new Pool({ connectionString: CONNESSIONE });
  const tenuta = await guardiano.connect();
  await tenuta.query("BEGIN");
  await tenuta.query(`SELECT pg_advisory_xact_lock(hashtextextended($1, 0))`, [CHIAVE_HOME]);

  const primaDelBlocco = await righe();
  const revisioneCorrente = (await ultima()) ?? null;

  let risolto = false;
  const bloccata = savePageContent({
    page: "home",
    content: contenuto("Scritto mentre il lock e' tenuto"),
    authorId: null,
    revisioneAttesa: revisioneCorrente,
  }).then((esito) => {
    risolto = true;
    return esito;
  });

  // Un'attesa CORTA e con uno scopo: non «speriamo che basti», ma «in questo
  // tempo, se non fosse bloccata, avrebbe gia' finito» — il salvataggio libero
  // qui sopra ha impiegato pochi millisecondi.
  await new Promise((r) => setTimeout(r, 1500));

  check(risolto === false, "con il lock tenuto da un altro, la pubblicazione ASPETTA");
  check(
    (await righe()) === primaDelBlocco,
    `e mentre aspetta non ha inserito niente (${await righe()} = ${primaDelBlocco}): il lock viene PRIMA della INSERT`,
  );

  // Chi aspetta e' visibile in `pg_locks`, sulla chiave esatta del prodotto.
  const attese = await q(
    `SELECT granted FROM pg_locks
      WHERE locktype = 'advisory'
        AND ((classid::bigint << 32) | objid::bigint) = hashtextextended($1, 0)`,
    [CHIAVE_HOME],
  );
  check(
    attese.some((r) => r.granted === true) && attese.some((r) => r.granted === false),
    `sulla chiave «${CHIAVE_HOME}» c'e' chi lo tiene e chi aspetta (${JSON.stringify(attese.map((r) => r.granted))})`,
  );

  await tenuta.query("COMMIT"); // il lock si libera SOLO qui
  tenuta.release();
  const esitoSbloccato = await bloccata;
  check(
    esitoSbloccato.ok === true,
    `appena il lock si libera, la pubblicazione va a buon fine (${JSON.stringify(esitoSbloccato)})`,
  );
  check((await righe()) === primaDelBlocco + 1, "e adesso la riga c'e'");
  await guardiano.end();

  // ══ 3. IL GUASTO DI TRASPORTO SI CHIUDE ═══════════════════════════════════
  // Si sposta il proxy su una porta dove non risponde nessuno: il pool non si
  // apre, e lo store non deve dichiarare riuscito niente.
  await chiudiDbTx(); // il pool e' memorizzato: senza questo si riuserebbe quello buono
  puntaIlPonte(PONTE_MORTO);
  const primaDelGuasto = await righe();
  const guasto = await savePageContent({
    page: "home",
    content: contenuto("Non deve entrare"),
    authorId: null,
    revisioneAttesa: await ultima() ?? null,
  });
  check(guasto.ok === false, "trasporto morto: la pubblicazione fallisce");
  check(
    !guasto.ok && guasto.error === NON_SALVATO,
    `e dice che non si e' scritto niente, non che c'e' un conflitto (${!guasto.ok ? guasto.error : ""})`,
  );
  check(
    !guasto.ok && guasto.conflitto !== true,
    "non manda a ricaricare per un guasto che ricaricare non risolve",
  );
  check(
    (await righe()) === primaDelGuasto,
    `e non ha scritto niente (${await righe()} = ${primaDelGuasto})`,
  );

  await chiudiDbTx();
  puntaIlPonte(PONTE); // si torna al ponte vero

  // ══ 4. ANTI-PROVA: SENZA IL LOCK, LE DUE SCRITTURE PASSANO TUTTE E DUE ════
  // Il controllo dentro la INSERT, da solo, non protegge: sotto READ COMMITTED
  // due transazioni sovrapposte fotografano lo stesso «ultimo id». Qui si
  // riproduce **senza** lock, con l'SQL guardato dello store, per dimostrare
  // che il difetto e' reale e che quindi il lock serve.
  await q(`TRUNCATE "page_content"`);
  await q(
    `INSERT INTO "page_content" ("id","page","content","authorId") VALUES ('base','home',$1,NULL)`,
    [JSON.stringify(contenuto("base"))],
  );

  const INSERIMENTO_GUARDATO = `
    INSERT INTO "page_content" ("id", "page", "content", "authorId")
    SELECT $1, 'home', $2, NULL
    WHERE (
      SELECT "id" FROM "page_content"
      WHERE "page" = 'home' ORDER BY "createdAt" DESC, "id" DESC LIMIT 1
    ) IS NOT DISTINCT FROM $3
    RETURNING "id"`;

  const senzaLock = new Pool({ connectionString: CONNESSIONE });
  const a = await senzaLock.connect();
  const b = await senzaLock.connect();
  await a.query("BEGIN");
  await b.query("BEGIN");
  // Le due INSERT si sovrappongono davvero: la seconda comincia mentre la
  // prima non ha ancora confermato.
  const ra = await a.query(INSERIMENTO_GUARDATO, ["a", JSON.stringify(contenuto("A")), "base"]);
  const rb = await b.query(INSERIMENTO_GUARDATO, ["b", JSON.stringify(contenuto("B")), "base"]);
  await a.query("COMMIT");
  await b.query("COMMIT");
  a.release();
  b.release();
  await senzaLock.end();

  check(
    ra.rowCount === 1 && rb.rowCount === 1,
    `SENZA lock, due scritture dalla stessa revisione passano tutte e due (${ra.rowCount} e ${rb.rowCount}): il difetto e' reale`,
  );
  check(
    (await righe()) === 3,
    `e in tabella restano tre righe da una base sola (${await righe()})`,
  );

  // ══ 5. CON LO STORE VERO, NE PASSA UNA SOLA ═══════════════════════════════
  await q(`TRUNCATE "page_content"`);
  await q(
    `INSERT INTO "page_content" ("id","page","content","authorId") VALUES ('base','home',$1,NULL)`,
    [JSON.stringify(contenuto("base"))],
  );

  // Due redattori partiti dalla STESSA revisione, davvero in parallelo.
  const [uno, due] = await Promise.all([
    savePageContent({
      page: "home",
      content: contenuto("Redattore uno"),
      authorId: "uno",
      revisioneAttesa: "base",
    }),
    savePageContent({
      page: "home",
      content: contenuto("Redattore due"),
      authorId: "due",
      revisioneAttesa: "base",
    }),
  ]);

  const riusciti = [uno, due].filter((e) => e.ok).length;
  const conflitti = [uno, due].filter((e) => !e.ok && e.conflitto).length;
  check(
    riusciti === 1,
    `con lo store vero passa una sola pubblicazione (riuscite: ${riusciti})`,
  );
  check(
    conflitti === 1,
    `e l'altra riceve un conflitto, non un successo silenzioso (conflitti: ${conflitti})`,
  );
  const perso = [uno, due].find((e) => !e.ok);
  check(
    perso && !perso.ok && perso.error === REVISIONE_SUPERATA,
    "con il messaggio che manda a ricaricare, non con «database muto»",
  );
  check(
    (await righe()) === 2,
    `e in tabella c'e' la base piu' UNA riga sola (${await righe()})`,
  );

  // ── Il lock e' per pagina, non per tutto lo store ──
  // Se fosse uno solo, pubblicare su /prezzi aspetterebbe la home.
  await q(`TRUNCATE "page_content"`);
  const [home, prezzi] = await Promise.all([
    savePageContent({ page: "home", content: contenuto("H"), authorId: null, revisioneAttesa: null }),
    savePageContent({
      page: "prezzi",
      content: { blocks: [], sections: { hero: { heading: "P", body: "" } } },
      authorId: null,
      revisioneAttesa: null,
    }),
  ]);
  check(
    home.ok === true && prezzi.ok === true,
    "due pagine diverse si pubblicano insieme: il lock e' per pagina",
  );

  // ══ 6. IL GUASTO DELL'INVALIDAZIONE SI VEDE, E NON FA FALLIRE LA SCRITTURA ═
  // Non c'e' niente da simulare: `page-content-store.ts` passa
  // `revalidateTag`, e qui — fuori da una richiesta Next — quella funzione
  // lancia davvero («Invariant: static generation store missing»). E' la stessa
  // cosa che il 15/8 faceva restituire `NON_SALVATO` a una riga gia' scritta.
  //
  // Quindi si guarda il comportamento nuovo con il cablaggio VERO: nessun
  // `segnala` iniettato, solo quello predefinito.
  await q(`TRUNCATE "page_content"`);
  const originale = console.error;
  const detto: string[] = [];
  console.error = (...argomenti: unknown[]) => {
    detto.push(argomenti.map((a) => (a instanceof Error ? a.message : String(a))).join(" "));
  };
  let conCache;
  try {
    conCache = await savePageContent({
      page: "home",
      content: contenuto("Con la cache che lancia"),
      authorId: null,
      revisioneAttesa: null,
    });
  } finally {
    console.error = originale;
  }

  check(conCache.ok === true, `la scrittura resta riuscita (${JSON.stringify(conCache)})`);
  check((await righe()) === 1, "e la riga c'e' davvero nel database");
  const suCache = detto.filter((r) => /cache non si è invalidata/.test(r));
  check(
    suCache.length === 1,
    `il guasto della cache e' segnalato una volta sola dal cablaggio vero (${suCache.length}): ${suCache[0]?.slice(0, 90) ?? "niente"}`,
  );
  check(
    /Invariant: static generation store missing/.test(suCache[0] ?? ""),
    "e la segnalazione porta l'errore vero, non solo una frase generica",
  );

  await spia.end();
  await chiudiDbTx();
};

void main()
  .catch((e) => {
    fail(`eccezione: ${(e as Error).message}`);
  })
  .finally(() => {
    console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
    if (ko.length) {
      for (const m of ko) console.log("  FALLITO:", m);
      process.exit(1);
    }
    process.exit(0);
  });
