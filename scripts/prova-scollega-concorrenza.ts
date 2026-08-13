// ─────────────────────────────────────────────────────────────────────────────
// «DUE SCOLLEGAMENTI INSIEME POSSONO CHIUDERE FUORI DI CASA?» — CONTRO POSTGRES
// VERO (voce 57, 13/8)
//
// ── PERCHE' NON STA IN `tests/` ──
// Le prove unitarie di `tests/scollega-account.test.ts` devono restare verdi su
// una macchina senza database, e ci riescono perche' provano la REGOLA. Ma la
// regola non e' il punto: il punto e' se DUE RICHIESTE SIMULTANEE possono
// togliere una porta a testa e lasciarne zero. Quella domanda ha una sola
// risposta onesta, e la da' Postgres.
//
// Quindi questo file NON e' nella suite: si lancia a mano. Se manca la
// connessione si FERMA con un messaggio — non si salta in silenzio. Una prova
// saltata che stampa verde e' esattamente il difetto che questo lavoro esiste
// per evitare.
//
// ── ⚠️ SCRIVE DAVVERO ──
// Crea utenti finti e cancella righe di `account`. Contro il database di
// produzione toccherebbe account veri. Per questo pretende `--ramo-di-prova` e
// si rifiuta se trova troppe righe reali. Alla fine ripulisce sempre, anche se
// una prova esplode a meta'.
//
// ── COME SI LANCIA ──
//   1) contro un ramo di prova Neon (la misura piu' fedele: stesso driver della
//      produzione)
//        DOTENV_CONFIG_PATH=.env.prova npx tsx -r dotenv/config \
//          scripts/prova-scollega-concorrenza.ts --ramo-di-prova
//
//   2) contro un Postgres locale in un contenitore, passando dal ponte
//      WebSocket che il driver Neon pretende:
//        DATABASE_URL=postgres://… NEON_WS_PROXY=localhost:5433 \
//          npx tsx scripts/prova-scollega-concorrenza.ts --ramo-di-prova \
//          --crea-tabelle
//
//      ⚠️ **In questo secondo modo il motore e' Postgres vero e il codice
//      provato e' quello vero, ma il servizio NON e' Neon.** La domanda sotto
//      esame — «due transazioni simultanee possono lasciare zero porte?» — la
//      decide il motore, quindi la risposta vale; ma va detto a voce alta di
//      dove viene, invece di lasciar credere che sia girata in produzione.
// ─────────────────────────────────────────────────────────────────────────────
import { neonConfig } from "@neondatabase/serverless";
import { sql } from "drizzle-orm";

import { chiudiDbTx, getDbTx } from "@/db/drizzle-tx";
import { rowsOf } from "@/lib/server/sql-rows";
import { scollegaProvider } from "@/lib/server/scollega-provider";

const argomenti = new Set(process.argv.slice(2));
const MARCA = "prova-scollega";

// ── IL PONTE PER IL POSTGRES LOCALE ─────────────────────────────────────────
// Il driver di Neon parla WebSocket. Contro un Postgres normale serve un ponte
// (`ghcr.io/neondatabase/wsproxy`): si configura QUI, prima che `getDbTx()`
// apra il pool, perche' `neonConfig` e' un oggetto solo per tutto il processo.
const ponte = process.env.NEON_WS_PROXY;
if (ponte) {
  // ⚠️ **IL PERCORSO E' `/v1`, E VA SCRITTO.** Misurato il 13/8 su
  // `ghcr.io/neondatabase/wsproxy`: `/v2` risponde 404, `/v1` risponde 400 a
  // una richiesta che non e' un aggiornamento a WebSocket — cioe' esiste. Il
  // valore predefinito del driver e' `/v2`, che vale per il servizio Neon vero
  // e non per questo ponte.
  //
  // ⚠️ E si passa una STRINGA, non una funzione: quando `wsProxy` e' una
  // stringa il driver ci attacca da solo `?address=<host>:<porta>`, che e'
  // COME il ponte sa dove andare. Una funzione che torna il solo indirizzo del
  // ponte lascia il ponte senza destinazione, e la risposta e' 404.
  //
  // ⚠️ Sul contenitore del ponte NON va impostato `APPEND_PORT`: quello serve
  // quando il client manda l'indirizzo senza porta. Qui la porta c'e' gia', e
  // impostarlo produce `pg57:5432pg57:5432` — «too many colons in address».
  neonConfig.wsProxy = `${ponte}/v1`;
  neonConfig.useSecureWebSocket = false;
  neonConfig.pipelineTLS = false;
  neonConfig.pipelineConnect = false;
}

// ── IL BANCO DI PROVA ───────────────────────────────────────────────────────
let passate = 0;
let fallite = 0;
const rossi: string[] = [];

const prova = async (nome: string, corpo: () => Promise<void>) => {
  try {
    await corpo();
    passate += 1;
    console.log(`  ok   ${nome}`);
  } catch (e) {
    fallite += 1;
    const msg = e instanceof Error ? e.message : String(e);
    rossi.push(`${nome}\n       ${msg}`);
    console.log(`  ROSSO ${nome}\n       ${msg}`);
  }
};

const uguale = (visto: unknown, atteso: unknown, cosa: string) => {
  if (visto !== atteso) throw new Error(`${cosa}: visto ${String(visto)}, atteso ${String(atteso)}`);
};

/** Lancia `n` operazioni DAVVERO insieme. `Promise.all` su thunk gia' avviati. */
const insieme = async <T,>(n: number, fai: (i: number) => Promise<T>): Promise<T[]> =>
  Promise.all(Array.from({ length: n }, (_, i) => fai(i)));

// ── LE FIXTURE ──────────────────────────────────────────────────────────────
let contatore = 0;

const creaUtente = async (opts: { password: boolean; provider: string[] }) => {
  const tx = await getDbTx();
  contatore += 1;
  const id = `${MARCA}-${contatore}-${process.pid}`;
  const email = `${id}@immaginia.test`;
  await tx.execute(sql`
    INSERT INTO "user" ("id", "name", "email", "password")
    VALUES (${id}, ${"Prova 57"}, ${email}, ${opts.password ? "$2a$10$finto.hash.che.non.apre.niente" : null})
  `);
  let n = 0;
  for (const p of opts.provider) {
    n += 1;
    await tx.execute(sql`
      INSERT INTO "account" ("userId", "type", "provider", "providerAccountId")
      VALUES (${id}, ${"oauth"}, ${p}, ${`${id}-${p}-${n}`})
    `);
  }
  return id;
};

/** Le porte che restano DAVVERO a questa persona, lette dal database. */
const porte = async (userId: string) => {
  const tx = await getDbTx();
  const u = rowsOf<{ haPassword: boolean; c: number }>(
    await tx.execute(sql`
      SELECT ("password" IS NOT NULL AND "password" <> '') AS "haPassword",
             (SELECT count(*) FROM "account" WHERE "userId" = ${userId}) AS "c"
      FROM "user" WHERE "id" = ${userId}
    `),
  );
  if (!u.length) throw new Error("l'utente non esiste piu': lo abbiamo cancellato per sbaglio");
  return { haPassword: u[0].haPassword === true, righe: Number(u[0].c) };
};

const metodiDi = async (userId: string) => {
  const p = await porte(userId);
  return p.righe + (p.haPassword ? 1 : 0);
};

// ── LE PROVE ────────────────────────────────────────────────────────────────
const tutte = async () => {
  // ⚠️ LA PROVA CHE VALE PIU' DI TUTTE LE ALTRE.
  //
  // ⚠️ **SI RIPETE, E IL NUMERO NON E' DECORATIVO.** Il 13/8, togliendo
  // `FOR UPDATE` dal modulo per vedere se questa prova se ne accorgeva, con UN
  // SOLO giro e' rimasta VERDE: con due sole richieste la finestra in cui si
  // pestano i piedi e' stretta, e capita spesso che si mettano in fila da sole.
  // Una prova che resta verde su un difetto vero e' peggio di una prova che non
  // c'e', perche' fa credere che quel caso sia sorvegliato. Con quindici giri
  // diventa rossa. Se un domani questo numero viene abbassato «perche' e'
  // lento», la prova torna a mentire.
  const GIRI = 15;
  await prova(
    `due scollegamenti SIMULTANEI, ${GIRI} volte: ogni volta ne passa uno solo`,
    async () => {
      for (let giro = 1; giro <= GIRI; giro += 1) {
        const id = await creaUtente({ password: false, provider: ["google", "github"] });
        uguale(await metodiDi(id), 2, `giro ${giro}: porte prima`);

        const esiti = await insieme(2, (i) => scollegaProvider(id, i === 0 ? "google" : "github"));
        const nomi = esiti.map((e) => e.esito);

        uguale(nomi.filter((n) => n === "fatto").length, 1, `giro ${giro}: quanti sono passati`);
        uguale(
          nomi.filter((n) => n === "ultimo-metodo").length,
          1,
          `giro ${giro}: quanti sono stati rifiutati`,
        );
        uguale(await metodiDi(id), 1, `giro ${giro}: porte dopo`);
      }
    },
  );

  await prova("doppio clic sullo STESSO provider: una sola cancellazione", async () => {
    const id = await creaUtente({ password: false, provider: ["google", "github"] });
    const esiti = await insieme(2, () => scollegaProvider(id, "google"));
    const nomi = esiti.map((e) => e.esito).sort();
    uguale(nomi.filter((n) => n === "fatto").length, 1, "una sola cancellazione");
    uguale(nomi.filter((n) => n === "gia-scollegato").length, 1, "il secondo clic non e' un errore");
    uguale(await metodiDi(id), 1, "resta github");
  });

  await prova("otto richieste insieme non lasciano MAI zero porte", async () => {
    // Il caso A con piu' pressione: se il lucchetto avesse una crepa, qui si
    // vede. Il numero di rifiuti non e' fisso — dipende da chi arriva prima —
    // ma il minimo garantito e' uno solo: che resti una porta.
    const id = await creaUtente({ password: false, provider: ["google", "github"] });
    const esiti = await insieme(8, (i) => scollegaProvider(id, i % 2 === 0 ? "google" : "github"));
    uguale(esiti.filter((e) => e.esito === "fatto").length, 1, "una sola cancellazione riuscita");
    uguale(await metodiDi(id), 1, "porte dopo");
  });

  await prova("l'ULTIMO metodo e' rifiutato anche saltando l'interfaccia", async () => {
    // Questa chiamata E' il salto dell'interfaccia: nessun pulsante, nessuna
    // schermata, si parla direttamente al server come farebbe un `fetch` dalla
    // console del browser.
    const id = await creaUtente({ password: false, provider: ["google"] });
    const esito = await scollegaProvider(id, "google");
    uguale(esito.esito, "ultimo-metodo", "esito");
    uguale(await metodiDi(id), 1, "la porta e' ancora li'");
  });

  await prova("con la password, l'unico provider si scollega davvero", async () => {
    const id = await creaUtente({ password: true, provider: ["google"] });
    const esito = await scollegaProvider(id, "google");
    uguale(esito.esito, "fatto", "esito");
    const p = await porte(id);
    uguale(p.righe, 0, "righe account rimaste");
    uguale(p.haPassword, true, "la password e' ancora li'");
  });

  await prova("due righe dello STESSO provider contano come una porta sola", async () => {
    // Il pulsante toglie tutte le righe «google»: se fossero due e non ci fosse
    // altro, toglierle lascerebbe zero porte.
    const id = await creaUtente({ password: false, provider: ["google", "google"] });
    uguale((await porte(id)).righe, 2, "righe prima");
    const esito = await scollegaProvider(id, "google");
    uguale(esito.esito, "ultimo-metodo", "esito");
    uguale((await porte(id)).righe, 2, "nessuna delle due e' stata tolta");
  });

  await prova("provider inesistente: rifiutato, e non cancella niente", async () => {
    const id = await creaUtente({ password: true, provider: ["google", "github"] });
    for (const cattivo of ["facebook", "", "GOOGLE", "'; DELETE FROM account; --"]) {
      const esito = await scollegaProvider(id, cattivo);
      uguale(esito.esito, "provider-sconosciuto", `esito per «${cattivo}»`);
    }
    uguale((await porte(id)).righe, 2, "le righe sono tutte al loro posto");
  });

  await prova("una sessione che punta a un utente sparito non fa danni", async () => {
    const esito = await scollegaProvider(`${MARCA}-inesistente-${process.pid}`, "google");
    uguale(esito.esito, "utente-sconosciuto", "esito");
  });

  await prova("DOPO TUTTE LE PROVE: nessun utente e' rimasto senza porte", async () => {
    // ⚠️ La domanda finale, e la piu' importante: qualcuno e' rimasto chiuso
    // fuori? Si guarda il database, non gli esiti restituiti.
    const tx = await getDbTx();
    const senzaPorte = rowsOf<{ id: string }>(
      await tx.execute(sql`
        SELECT u."id"
        FROM "user" u
        WHERE u."id" LIKE ${`${MARCA}-%`}
          AND (u."password" IS NULL OR u."password" = '')
          AND NOT EXISTS (SELECT 1 FROM "account" a WHERE a."userId" = u."id")
      `),
    );
    uguale(senzaPorte.length, 0, `utenti rimasti senza nessun modo di entrare: ${senzaPorte.map((r) => r.id).join(", ")}`);
  });
};

// ── LE DIGHE, LA PULIZIA, L'AVVIO ───────────────────────────────────────────
const pulisci = async () => {
  const tx = await getDbTx();
  // `account` se ne va da solo: la chiave esterna e' ON DELETE CASCADE.
  await tx.execute(sql`DELETE FROM "user" WHERE "id" LIKE ${`${MARCA}-%`}`);
};

const creaTabelle = async () => {
  // ⚠️ SOLO per il Postgres in contenitore, che nasce vuoto. Contro un ramo
  // Neon le tabelle ci sono gia' e questo pezzo non si esegue. La forma e'
  // quella di `src/db/schema.ts`: chiave primaria composta su (provider,
  // providerAccountId) — che e' PROPRIO il motivo per cui due righe «google»
  // sono possibili — e chiave esterna a cascata.
  const tx = await getDbTx();
  await tx.execute(sql`
    CREATE TABLE IF NOT EXISTS "user" (
      "id" text PRIMARY KEY,
      "name" text,
      "email" text NOT NULL,
      "emailVerified" timestamp,
      "image" text,
      "password" text
    )
  `);
  await tx.execute(sql`
    CREATE TABLE IF NOT EXISTS "account" (
      "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
      "type" text NOT NULL,
      "provider" text NOT NULL,
      "providerAccountId" text NOT NULL,
      "refresh_token" text,
      "access_token" text,
      "expires_at" integer,
      "token_type" text,
      "scope" text,
      "id_token" text,
      "session_state" text,
      PRIMARY KEY ("provider", "providerAccountId")
    )
  `);
};

const main = async () => {
  if (!process.env.DATABASE_URL) {
    console.error(
      "\nFERMO: manca DATABASE_URL.\n\n" +
        "Questa prova esiste per rispondere a una domanda che solo Postgres puo'\n" +
        "decidere. Senza connessione non c'e' niente da misurare, e stampare\n" +
        "verde sarebbe una bugia. Vedi la testa di questo file per i due modi di\n" +
        "lanciarla.\n",
    );
    process.exit(2);
  }
  if (!argomenti.has("--ramo-di-prova")) {
    console.error(
      "\nFERMO: serve --ramo-di-prova.\n\n" +
        "Questa prova CREA utenti e CANCELLA righe di `account`. Contro il\n" +
        "database di produzione toccherebbe account veri.\n",
    );
    process.exit(2);
  }

  if (argomenti.has("--crea-tabelle")) await creaTabelle();

  // La diga contro il database sbagliato: se qui dentro ci sono utenti veri,
  // non e' un ramo di prova.
  const tx = await getDbTx();
  const quanti = Number(
    rowsOf<{ c: string }>(await tx.execute(sql`SELECT count(*) AS "c" FROM "user"`))[0]?.c ?? 0,
  );
  const nostri = Number(
    rowsOf<{ c: string }>(
      await tx.execute(sql`SELECT count(*) AS "c" FROM "user" WHERE "id" LIKE ${`${MARCA}-%`}`),
    )[0]?.c ?? 0,
  );
  if (quanti - nostri > 20 && !argomenti.has("--anche-con-dati-veri")) {
    console.error(
      `\nFERMO: la tabella «user» ha ${quanti - nostri} righe che non sono nostre.\n\n` +
        "Non sembra un ramo di prova. Se lo e' davvero, ripeti con\n" +
        "--anche-con-dati-veri.\n",
    );
    process.exit(2);
  }

  // ⚠️ Questi tre valori li dice il DATABASE, non questo file: sono la prova
  // che le righe «ok» qui sotto vengono da un motore vero e non da una sonda
  // che stampa verde. Chi rilegge il registro puo' controllarli.
  const chiSono = rowsOf<{ versione: string; adesso: string; db: string; utente: string }>(
    await tx.execute(sql`
      SELECT version() AS "versione",
             now()::text AS "adesso",
             current_database() AS "db",
             current_user AS "utente"
    `),
  )[0];

  console.log(
    `\nProve di concorrenza sullo scollegamento (voce 57)` +
      `\n  motore:   ${chiSono?.versione ?? "SCONOSCIUTO"}` +
      `\n  database: ${chiSono?.db} (utente ${chiSono?.utente})` +
      `\n  ora del server: ${chiSono?.adesso}` +
      `\n  arrivo da: ${ponte ? `ponte WebSocket ${ponte} — NON e' Neon` : "connessione diretta (ramo Neon)"}` +
      `\n  righe «user» non nostre: ${quanti - nostri}\n`,
  );

  await pulisci();
  try {
    await tutte();
  } finally {
    await pulisci();
    await chiudiDbTx();
  }

  console.log(`\n  ${passate} verdi, ${fallite} rosse`);
  if (fallite) {
    console.log("\nROSSE:\n  " + rossi.join("\n  "));
    process.exit(1);
  }
  console.log("\nNessuna richiesta simultanea e' riuscita a togliere l'ultima porta.\n");
};

main().catch(async (e) => {
  await chiudiDbTx().catch(() => {});
  console.error("\nESPLOSO:", e instanceof Error ? e.message : String(e), "\n");
  process.exit(1);
});
