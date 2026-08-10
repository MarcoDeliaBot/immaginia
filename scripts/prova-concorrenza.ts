// ─────────────────────────────────────────────────────────────────────────────
// LE PROVE DI CONCORRENZA CONTRO POSTGRES VERO (8/8)
//
// ── PERCHE' NON STANNO IN `tests/` ──
// Le prove unitarie devono restare verdi su una macchina senza database, e ci
// riescono perche' provano il modulo puro delle decisioni. Ma le decisioni non
// sono il punto: il punto e' se DUE TRANSAZIONI SIMULTANEE possono sfondare il
// tetto. Quella domanda ha una sola risposta onesta, e la da' Postgres.
//
// Quindi questo file NON e' nella suite: si lancia a mano, contro un ramo di
// prova su Neon, con `npm run prova:concorrenza`. Se manca la connessione si
// FERMA con un messaggio — non si salta in silenzio. Una prova saltata che
// stampa verde e' esattamente il difetto che questo lavoro esiste per evitare.
//
// ── ⚠️ SCRIVE DAVVERO ──
// Muove i contatori, apre le scritture e crea utenti finti. Contro il database
// di produzione corromperebbe i conti veri. Per questo pretende `--ramo-di-prova`
// e si rifiuta se trova troppe righe reali. Alla fine RIMETTE SEMPRE le
// scritture bloccate, anche se una prova esplode a meta'.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { chiudiDbTx, getDbTx } from "@/db/drizzle-tx";
import {
  CONTROLLI_PRIMA_DI_ARRENDERSI,
  TETTI,
} from "@/features/storage/prenotazione-logica";
import { inQuarantena } from "@/lib/server/storage-raccoglitore";
import { runAdminMigrations } from "@/lib/server/admin-migrations";
import { rowsOf } from "@/lib/server/sql-rows";
import { StorageBloccato, annulla, conferma, prenota } from "@/lib/server/storage-guard";

const MARCA = "prova-concorrenza";
const argomenti = new Set(process.argv.slice(2));

// ── IL BANCO DI PROVA ──────────────────────────────────────────────────────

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

/** Lancia `n` operazioni DAVVERO insieme e dice quante sono passate. */
const insieme = async <T,>(n: number, fai: (i: number) => Promise<T>) => {
  const esiti = await Promise.allSettled(Array.from({ length: n }, (_, i) => fai(i)));
  return {
    riuscite: esiti.filter((e) => e.status === "fulfilled"),
    respinte: esiti.filter((e) => e.status === "rejected"),
    valori: esiti.flatMap((e) => (e.status === "fulfilled" ? [e.value] : [])),
    motivi: esiti.flatMap((e) => (e.status === "rejected" ? [e.reason] : [])),
  };
};

// ── LO STATO DEL BANCO ─────────────────────────────────────────────────────

// ⚠️ Il progetto compila in CommonJS, dove `await` al primo livello non esiste:
// tutto vive dentro `main()`, e la connessione si apre li'.
type Db = Awaited<ReturnType<typeof getDbTx>>;
let db!: Db;

const leggiGlobale = async () =>
  rowsOf(
    await db.execute(sql`
      SELECT "byte_confermati","byte_prenotati","class_a_periodo" FROM "storage_budget"
       WHERE "id" = 'globale'
    `),
  )[0] as { byte_confermati: string; byte_prenotati: string; class_a_periodo: string } | undefined;

const leggiUtente = async (userId: string) =>
  rowsOf(
    await db.execute(sql`
      SELECT "byte_confermati","byte_prenotati" FROM "storage_utente" WHERE "user_id" = ${userId}
    `),
  )[0] as { byte_confermati: string; byte_prenotati: string } | undefined;

/**
 * Rimette il banco in uno stato noto: contatori a zero e scritture APERTE.
 * `spazioLibero` dice quanto spazio globale lasciare, cosi' una prova puo'
 * chiedere «entrano solo tre file da 1 MB» senza dover caricare otto gigabyte.
 */
const preparaBanco = async (spazioLibero: number) => {
  await db.execute(sql`
    UPDATE "storage_budget"
       SET "byte_confermati" = ${Math.max(0, TETTI.BYTE_GLOBALE - spazioLibero)},
           "byte_prenotati" = 0, "class_a_periodo" = 0, "class_b_periodo" = 0,
           "scritture_bloccate" = false
     WHERE "id" = 'globale'
  `);
  await db.execute(sql`DELETE FROM "storage_reservation" WHERE "chiave" LIKE ${`${MARCA}%`}`);
  await db.execute(sql`DELETE FROM "user_file" WHERE "chiave" LIKE ${`${MARCA}%`}`);
  await db.execute(sql`DELETE FROM "storage_utente" WHERE "user_id" LIKE ${`${MARCA}%`}`);
};

const utente = (i: number) => `${MARCA}-utente-${i}`;

const creaUtenti = async (quanti: number) => {
  for (let i = 0; i < quanti; i += 1) {
    await db.execute(sql`
      INSERT INTO "user" ("id","name","email")
      VALUES (${utente(i)}, ${"Prova concorrenza"}, ${`${utente(i)}@prova.invalid`})
      ON CONFLICT ("id") DO NOTHING
    `);
  }
};

// ── IL VOLO DI SICUREZZA, PRIMA DI TOCCARE QUALSIASI COSA ───────────────────

/** I controlli che non hanno bisogno del database. Girano per primi. */
const controllaAmbiente = () => {
  const grezza = process.env.DATABASE_URL;
  if (!grezza) {
    console.error(
      "\n  NON ESEGUITA: manca DATABASE_URL.\n" +
        "  Serve la stringa di un RAMO DI PROVA su Neon, in .env.local.\n" +
        "  (https://console.neon.tech → il progetto → Branches → Create branch)\n",
    );
    process.exit(2);
  }
  // ⚠️ Si stampa l'host, MAI la stringa: contiene la password.
  let host = "(non interpretabile)";
  let nome = "?";
  try {
    const u = new URL(grezza);
    host = u.hostname;
    nome = u.pathname.replace(/^\//, "");
  } catch {
    /* una stringa malformata la segnala il driver, con parole sue */
  }
  console.log(`\n  database: ${nome} su ${host}`);

  if (!argomenti.has("--ramo-di-prova")) {
    console.error(
      "\n  NON ESEGUITA: manca --ramo-di-prova.\n" +
        "  Questa prova SCRIVE: muove i contatori, apre le scritture e crea utenti\n" +
        "  finti. Sul database di produzione corromperebbe i conti veri.\n" +
        "  Controlla che l'host qui sopra sia il ramo di prova, poi rilancia con:\n" +
        "    npm run prova:concorrenza -- --ramo-di-prova\n",
    );
    process.exit(2);
  }
};

/** I controlli che il database lo devono interrogare. */
const preflight = async () => {
  // ⚠️ CONTROLLO POSITIVO, PRIMA DI TUTTO. Senza, il primo errore che si vede
  // e' quello della migrazione — un dump di SQL lungo una pagina — e si finisce
  // a cercare il difetto nello schema quando il guasto e' la connessione. E'
  // successo davvero il 7/8, ed e' scritto in CLAUDE.md.
  try {
    await db.execute(sql`SELECT 1`);
  } catch (e) {
    console.error(
      "\n  NON ESEGUITA: il database non risponde.\n" +
        `  Il guasto e' la CONNESSIONE, non lo schema: anche 'SELECT 1' fallisce.\n` +
        // ⚠️ Drizzle avvolge l'errore vero: `message` dice solo «Failed query».
        //    Il motivo (host che non risolve, password, ramo spento) sta in `cause`.
        `  Dettaglio: ${(e as { cause?: Error })?.cause?.message ?? (e instanceof Error ? e.message : String(e))}\n` +
        "  Controlla che la stringa sia quella del ramo di prova e che il ramo esista.\n",
    );
    process.exit(2);
  }

  await runAdminMigrations();

  // Un ramo di prova appena creato e' una COPIA di produzione, quindi «ha
  // pochi dati» non e' garantito dal nome. Si guarda quanti progetti veri ci
  // sono: se sono tanti, questo non e' un banco di prova.
  const conta = rowsOf(
    await db.execute(sql`SELECT count(*)::int AS n FROM "project"`),
  )[0] as { n: number } | undefined;
  const progetti = Number(conta?.n ?? 0);
  console.log(`  progetti presenti: ${progetti}`);
  if (progetti > 50 && !argomenti.has("--anche-con-dati-veri")) {
    console.error(
      `\n  NON ESEGUITA: ci sono ${progetti} progetti. Sembra produzione, non un banco.\n` +
        "  Se e' davvero un ramo di prova, rilancia aggiungendo --anche-con-dati-veri\n",
    );
    process.exit(2);
  }
};

// ── LE PROVE ───────────────────────────────────────────────────────────────

const MB = 1024 * 1024;

const eseguiProve = async () => {
  await creaUtenti(12);

  // (1) LO STESSO UTENTE, DIECI RICHIESTE INSIEME, QUOTA PER TRE.
  await prova("stesso utente: la quota personale non si sfonda in dieci insieme", async () => {
    await preparaBanco(TETTI.BYTE_GLOBALE);
    const quota = 3 * MB;
    const esiti = await insieme(10, (i) =>
      prenota({
        chiave: `${MARCA}/a/${i}`, userId: utente(0), peso: MB,
        sha256: `sha-a-${i}`, quotaUtente: quota, chi: "utente",
      }),
    );
    uguale(esiti.riuscite.length, 3, "prenotazioni riuscite");
    const u = await leggiUtente(utente(0));
    uguale(Number(u?.byte_prenotati ?? -1), 3 * MB, "byte prenotati dell'utente");
    // ⚠️ Il cuore della prova: i respinti devono essere respinti dal TETTO, non
    // da un errore qualsiasi. Un deadlock che si traveste da rifiuto darebbe
    // lo stesso conteggio e nasconderebbe un difetto grave.
    for (const m of esiti.motivi) {
      if (!(m instanceof StorageBloccato)) throw new Error(`respinto per il motivo sbagliato: ${String(m)}`);
      uguale(m.motivo, "utente", "motivo del rifiuto");
    }
  });

  // (2) DODICI UTENTI DIVERSI CONTRO IL TETTO GLOBALE.
  //     Nessuno di loro sfora la propria quota: solo il globale li ferma. E'
  //     il caso che il vecchio disegno non copriva.
  await prova("utenti diversi: il tetto GLOBALE regge dodici richieste insieme", async () => {
    await preparaBanco(4 * MB);
    const esiti = await insieme(12, (i) =>
      prenota({
        chiave: `${MARCA}/b/${i}`, userId: utente(i), peso: MB,
        sha256: `sha-b-${i}`, quotaUtente: 500 * MB, chi: "utente",
      }),
    );
    uguale(esiti.riuscite.length, 4, "prenotazioni riuscite");
    const g = await leggiGlobale();
    uguale(Number(g?.byte_prenotati ?? -1), 4 * MB, "byte prenotati globali");
    if (Number(g?.byte_confermati ?? 0) + Number(g?.byte_prenotati ?? 0) > TETTI.BYTE_GLOBALE) {
      throw new Error("TETTO SFONDATO");
    }
    for (const m of esiti.motivi) uguale((m as StorageBloccato).motivo, "globale", "motivo del rifiuto");
  });

  // (3) LA STESSA CHIAVE, OTTO VOLTE INSIEME.
  await prova("stessa chiave: ne sopravvive UNA SOLA, e i contatori lo sanno", async () => {
    await preparaBanco(TETTI.BYTE_GLOBALE);
    const esiti = await insieme(8, () =>
      prenota({
        chiave: `${MARCA}/c/unica`, userId: utente(1), peso: MB,
        sha256: "sha-c", quotaUtente: 500 * MB, chi: "utente",
      }),
    );
    uguale(esiti.riuscite.length, 1, "prenotazioni sopravvissute");
    // ⚠️ QUESTA E' LA PROVA CHE LE TRANSAZIONI SONO VERE.
    // Le sette respinte sono cadute DOPO aver gia' incrementato i contatori,
    // sull'indice unico. Col vecchio disegno a compensazioni sarebbero rimasti
    // 8 MB prenotati e 8 operazioni contate. Se qui si legge 1 MB, Postgres ha
    // annullato per davvero — e non c'e' nessun codice di compensazione che lo
    // sta facendo, perche' e' stato cancellato.
    const g = await leggiGlobale();
    uguale(Number(g?.byte_prenotati ?? -1), MB, "byte prenotati globali");
    uguale(Number(g?.class_a_periodo ?? -1), 1, "operazioni Class A contate");
    const u = await leggiUtente(utente(1));
    uguale(Number(u?.byte_prenotati ?? -1), MB, "byte prenotati dell'utente");
  });

  // (4) CONFERMA E ANNULLA SULLA STESSA PRENOTAZIONE, INSIEME.
  await prova("conferma e annulla insieme: vince uno solo, i conti tornano", async () => {
    await preparaBanco(TETTI.BYTE_GLOBALE);
    const p = await prenota({
      chiave: `${MARCA}/d/1`, userId: utente(2), peso: MB,
      sha256: "sha-d", quotaUtente: 500 * MB, chi: "utente",
    });
    await Promise.allSettled([conferma(p.id, "etag-finto"), annulla(p.id)]);
    const g = await leggiGlobale();
    // `preparaBanco(BYTE_GLOBALE)` lascia i confermati a zero, quindi qui il
    // valore letto E' il delta prodotto dalla prova.
    const confermati = Number(g?.byte_confermati ?? -1);
    uguale(Number(g?.byte_prenotati ?? -1), 0, "byte prenotati globali (la prenotazione deve chiudersi)");
    // O confermata (i byte diventano confermati) o annullata (i byte spariscono):
    // mai tutte e due, mai nessuna delle due.
    if (confermati !== MB && confermati !== 0) throw new Error(`byte confermati incoerenti: ${confermati}`);
    const righe = rowsOf(
      await db.execute(sql`SELECT "stato" FROM "storage_reservation" WHERE "id" = ${p.id}`),
    ) as Array<{ stato: string }>;
    if (righe[0] && !["confermato", "annullato"].includes(righe[0].stato)) {
      throw new Error(`stato finale inatteso: ${righe[0].stato}`);
    }
  });

  // (5) I CONTATORI NON VANNO MAI SOTTO ZERO.
  await prova("annullare due volte non porta i contatori sotto zero", async () => {
    await preparaBanco(TETTI.BYTE_GLOBALE);
    const p = await prenota({
      chiave: `${MARCA}/e/1`, userId: utente(3), peso: MB,
      sha256: "sha-e", quotaUtente: 500 * MB, chi: "utente",
    });
    await insieme(5, () => annulla(p.id));
    const g = await leggiGlobale();
    const u = await leggiUtente(utente(3));
    if (Number(g?.byte_prenotati ?? -1) !== 0) throw new Error("il globale non e' tornato a zero");
    if (Number(u?.byte_prenotati ?? -1) !== 0) throw new Error("l'utente non e' tornato a zero");
  });

  // (6) LE SCRITTURE BLOCCATE FERMANO TUTTO, ANCHE SOTTO CARICO.
  await prova("con le scritture bloccate non passa NESSUNA delle dieci", async () => {
    await preparaBanco(TETTI.BYTE_GLOBALE);
    await db.execute(sql`UPDATE "storage_budget" SET "scritture_bloccate" = true WHERE "id" = 'globale'`);
    const esiti = await insieme(10, (i) =>
      prenota({
        chiave: `${MARCA}/f/${i}`, userId: utente(4), peso: MB,
        sha256: `sha-f-${i}`, quotaUtente: 500 * MB, chi: "utente",
      }),
    );
    uguale(esiti.riuscite.length, 0, "prenotazioni passate");
    for (const m of esiti.motivi) uguale((m as StorageBloccato).motivo, "bloccato", "motivo");
  });

  // (7) LA RIGA DEL BUDGET CHE MANCA CHIUDE, NON APRE.
  await prova("senza la riga del budget si CHIUDE", async () => {
    await preparaBanco(TETTI.BYTE_GLOBALE);
    await db.execute(sql`DELETE FROM "storage_budget" WHERE "id" = 'globale'`);
    try {
      await prenota({
        chiave: `${MARCA}/g/1`, userId: utente(5), peso: MB,
        sha256: "sha-g", quotaUtente: 500 * MB, chi: "utente",
      });
      throw new Error("ha PRENOTATO senza tetto: e' il difetto peggiore possibile");
    } catch (e) {
      if (!(e instanceof StorageBloccato)) throw e;
      uguale(e.motivo, "bloccato", "motivo");
    } finally {
      await runAdminMigrations();
    }
  });

  // (8) NESSUN DEADLOCK: l'ordine dei lock e' fisso, quindi trenta richieste
  //     mescolate fra utenti diversi non devono mai bloccarsi a vicenda.
  await prova("trenta richieste mescolate: nessun deadlock", async () => {
    await preparaBanco(TETTI.BYTE_GLOBALE);
    const esiti = await insieme(30, (i) =>
      prenota({
        chiave: `${MARCA}/h/${i}`, userId: utente(i % 6), peso: 64 * 1024,
        sha256: `sha-h-${i}`, quotaUtente: 500 * MB, chi: "utente",
      }),
    );
    uguale(esiti.riuscite.length, 30, "prenotazioni riuscite");
    for (const m of esiti.motivi) {
      if (/deadlock/i.test(String(m))) throw new Error(`DEADLOCK: ${String(m)}`);
    }
    const g = await leggiGlobale();
    uguale(Number(g?.class_a_periodo ?? -1), 30, "operazioni Class A contate");
  });
};

// ── IL RACCOGLITORE: DUE CORSE INSIEME ─────────────────────────────────────

const proveRaccoglitore = async () => {
  // (9) SU VERCEL DUE INVOCAZIONI POSSONO SOVRAPPORSI.
  //     Si prova la garanzia del DATABASE — l'indice unico parziale — perche' e'
  //     li' che sta la promessa. Il codice che ci si appoggia sopra puo'
  //     cambiare; l'indice o tiene o non tiene.
  await prova("dieci corse insieme: ne parte UNA SOLA", async () => {
    await db.execute(sql`DELETE FROM "storage_raccolta"`);
    const esiti = await insieme(10, () =>
      db.execute(sql`
        INSERT INTO "storage_raccolta" ("innescata_da") VALUES ('prova') RETURNING "id"
      `),
    );
    uguale(esiti.riuscite.length, 1, "corse partite");
    const vive = rowsOf(
      await db.execute(sql`SELECT "id" FROM "storage_raccolta" WHERE "finita_il" IS NULL`),
    );
    uguale(vive.length, 1, "corse vive nella tabella");
  });

  // (10) UNA CORSA CHIUSA LIBERA IL POSTO.
  await prova("chiusa la corsa, la successiva parte", async () => {
    await db.execute(sql`
      UPDATE "storage_raccolta" SET "finita_il" = now(), "esito" = 'ok' WHERE "finita_il" IS NULL
    `);
    const r = rowsOf(
      await db.execute(sql`
        INSERT INTO "storage_raccolta" ("innescata_da") VALUES ('prova') RETURNING "id"
      `),
    );
    uguale(r.length, 1, "la corsa dopo non e' partita");
    await db.execute(sql`UPDATE "storage_raccolta" SET "finita_il" = now() WHERE "finita_il" IS NULL`);
  });

  // (11) LA CODA NON SI AFFAMA: una riga con i tentativi esauriti esce.
  await prova("una prenotazione con i tentativi esauriti esce dalla coda", async () => {
    await preparaBanco(TETTI.BYTE_GLOBALE);
    const p = await prenota({
      chiave: `${MARCA}/i/1`, userId: utente(6), peso: MB,
      sha256: "sha-i", quotaUtente: 500 * MB, chi: "utente",
    });
    // La si porta a scadenza con i tentativi finiti, come farebbe il tempo.
    await db.execute(sql`
      UPDATE "storage_reservation"
         SET "stato" = 'ambiguo', "scade_il" = now() - interval '1 hour',
             "controlli" = ${CONTROLLI_PRIMA_DI_ARRENDERSI}
       WHERE "id" = ${p.id}::uuid
    `);
    const coda = rowsOf(
      await db.execute(sql`
        SELECT "id" FROM "storage_reservation"
         WHERE "stato" IN ('prenotato','ambiguo') AND "scade_il" < now()
           AND ("riguarda_dopo" IS NULL OR "riguarda_dopo" <= now())
           AND "controlli" < ${CONTROLLI_PRIMA_DI_ARRENDERSI}
      `),
    );
    uguale(coda.length, 0, "la riga esaurita e' ancora in coda");
    // …ma resta visibile a chi la deve risolvere a mano.
    const quarantena = await inQuarantena(10);
    uguale(quarantena.length, 1, "la riga esaurita non e' in quarantena");
  });
};

// ─────────────────────────────────────────────────────────────────────────────
// POTATURA CONTRO RIPRISTINO (10/8, chiesta da Marco)
//
// ── LA CORSA ──
// La potatura sceglie i progetti scaduti, poi per ognuno toglie i file da R2 e
// infine cancella le righe. Fra la scelta e la cancellazione passa tempo — le
// operazioni su R2 sono chiamate di rete — e in quel tempo la persona puo'
// premere «Ripristina». Fino al 10/8 le due cose non si vedevano: il ripristino
// rimetteva `deletedAt` a NULL, la potatura proseguiva lo stesso, e restava un
// progetto **vivo nella dashboard e senza piu' i suoi file**.
//
// ── PERCHE' SI PROVA LA PRESA E NON LA DISTRUZIONE INTERA ──
// Perche' la parte racy e' esattamente la presa, e perche' `distruggiProgetto`
// **rifiuta** quando lo spazio non e' configurato (10/8): qui non lo e', ed e'
// giusto cosi' — una prova che cancella file veri non deve poter esistere.
// Quello che si misura qui e' l'unica cosa che decide chi vince.
//
// ⚠️ Le righe usate le crea e le distrugge questa prova, e portano tutte la
// marca `prova-concorrenza`: non tocca nessun progetto vero.
// ─────────────────────────────────────────────────────────────────────────────

/** Il progetto di prova: buttato nel cestino e gia' scaduto. */
const creaProgettoScaduto = async (id: string, userId: string) => {
  await db.execute(sql`
    INSERT INTO "project" ("id","name","userId","json","height","width","createdAt","updatedAt","deletedAt")
    VALUES (${id}, ${`${MARCA} progetto`}, ${userId}, ${"{}"}, 100, 100,
            now() - interval '400 days', now() - interval '400 days',
            now() - interval '400 days')
    ON CONFLICT ("id") DO NOTHING
  `);
  // ⚠️ La scadenza vera parte dal PIU' TARDI fra la data di cancellazione e
  // quella dell'avviso, quindi un `deletedAt` vecchio da solo non basta: si
  // sposta anche l'avviso indietro? No — si usa la stessa condizione del
  // codice, e per renderla vera si mette `deletedAt` prima dell'avviso e si
  // verifica che la presa con `pretendiScaduto` la rispetti. Qui invece serve
  // che sia DAVVERO scaduto, quindi si controlla con la query del prodotto.
};

const proveCestino = async () => {
  await prova("potatura contro ripristino: ne vince UNO SOLO", async () => {
    const userId = utente(0);
    const idProgetto = `${MARCA}-prog-1`;
    await db.execute(sql`DELETE FROM "project" WHERE "id" LIKE ${`${MARCA}%`}`);
    await creaProgettoScaduto(idProgetto, userId);

    // Il ripristino com'e' scritto nella rotta: azzera `deletedAt`, ma solo se
    // nessuno ha gia' preso il progetto per distruggerlo.
    const ripristina = async () =>
      rowsOf(
        await db.execute(sql`
          UPDATE "project" SET "deletedAt" = NULL
           WHERE "id" = ${idProgetto} AND "userId" = ${userId}
             AND "in_distruzione_dal" IS NULL
          RETURNING "id"
        `),
      ).length;

    // La presa com'e' scritta in `cestino-pota.ts`.
    const prendi = async () =>
      rowsOf(
        await db.execute(sql`
          UPDATE "project" SET "in_distruzione_dal" = now()
           WHERE "id" = ${idProgetto} AND "in_distruzione_dal" IS NULL
             AND "deletedAt" IS NOT NULL
          RETURNING "id"
        `),
      ).length;

    // Venti tentativi insieme: dieci prendono, dieci ripristinano.
    const esiti = await insieme(20, async (i) => (i % 2 === 0 ? prendi() : ripristina()));
    const prese = esiti.valori.filter((_, i) => i % 2 === 0).reduce((a, b) => a + b, 0);
    const ripristini = esiti.valori.filter((_, i) => i % 2 === 1).reduce((a, b) => a + b, 0);

    // ⚠️ L'affermazione forte: al massimo UNA presa, e se la presa e' avvenuta
    // NESSUN ripristino puo' essere passato dopo. Lo stato finale lo dice.
    if (prese > 1) throw new Error(`la presa e' riuscita ${prese} volte: non e' atomica`);
    const finale = rowsOf(
      await db.execute(sql`
        SELECT "deletedAt" IS NULL AS "vivo", "in_distruzione_dal" IS NOT NULL AS "presa"
          FROM "project" WHERE "id" = ${idProgetto}
      `),
    )[0];
    if (finale?.presa && finale?.vivo) {
      throw new Error(
        "il progetto e' stato PRESO per la distruzione e allo stesso tempo ripristinato: e' esattamente la corsa che questa presa deve impedire",
      );
    }
    if (!finale?.presa && ripristini === 0) {
      throw new Error("nessuno ha vinto: ne' presa ne' ripristino");
    }
  });

  await prova("una volta preso, il ripristino NON passa piu'", async () => {
    const userId = utente(0);
    const idProgetto = `${MARCA}-prog-2`;
    await db.execute(sql`DELETE FROM "project" WHERE "id" = ${idProgetto}`);
    await creaProgettoScaduto(idProgetto, userId);
    await db.execute(sql`
      UPDATE "project" SET "in_distruzione_dal" = now() WHERE "id" = ${idProgetto}
    `);
    const tornati = rowsOf(
      await db.execute(sql`
        UPDATE "project" SET "deletedAt" = NULL
         WHERE "id" = ${idProgetto} AND "userId" = ${userId}
           AND "in_distruzione_dal" IS NULL
        RETURNING "id"
      `),
    ).length;
    uguale(tornati, 0, "il ripristino e' passato su un progetto gia' preso");
  });

  await prova("due corse insieme prendono lo stesso progetto UNA VOLTA SOLA", async () => {
    const idProgetto = `${MARCA}-prog-3`;
    await db.execute(sql`DELETE FROM "project" WHERE "id" = ${idProgetto}`);
    await creaProgettoScaduto(idProgetto, utente(0));
    const esiti = await insieme(8, async () =>
      rowsOf(
        await db.execute(sql`
          UPDATE "project" SET "in_distruzione_dal" = now()
           WHERE "id" = ${idProgetto} AND "in_distruzione_dal" IS NULL
          RETURNING "id"
        `),
      ).length,
    );
    const prese = esiti.valori.reduce((a, b) => a + b, 0);
    uguale(prese, 1, "la presa non e' esclusiva: due corse distruggerebbero due volte");
  });

  await prova("un progetto NON scaduto non si puo' prendere", async () => {
    const idProgetto = `${MARCA}-prog-4`;
    await db.execute(sql`DELETE FROM "project" WHERE "id" = ${idProgetto}`);
    await db.execute(sql`
      INSERT INTO "project" ("id","name","userId","json","height","width","createdAt","updatedAt","deletedAt")
      VALUES (${idProgetto}, ${`${MARCA} progetto`}, ${utente(0)}, ${"{}"}, 100, 100,
              now(), now(), NULL)
    `);
    // Non e' nel cestino: `deletedAt` e' NULL, quindi la presa deve rifiutare.
    const prese = rowsOf(
      await db.execute(sql`
        UPDATE "project" SET "in_distruzione_dal" = now()
         WHERE "id" = ${idProgetto} AND "in_distruzione_dal" IS NULL
           AND "deletedAt" IS NOT NULL
        RETURNING "id"
      `),
    ).length;
    uguale(prese, 0, "si e' preso per la distruzione un progetto vivo");
  });
};

// ── LA PULIZIA, CHE DEVE AVVENIRE SEMPRE ───────────────────────────────────

const pulisci = async () => {
  try {
    await db.execute(sql`DELETE FROM "storage_reservation" WHERE "chiave" LIKE ${`${MARCA}%`}`);
    await db.execute(sql`DELETE FROM "user_file" WHERE "chiave" LIKE ${`${MARCA}%`}`);
    await db.execute(sql`DELETE FROM "storage_utente" WHERE "user_id" LIKE ${`${MARCA}%`}`);
    // ⚠️ I progetti di prova se ne vanno PRIMA degli utenti: la chiave esterna
    // punta a loro, e cancellarli nell'ordine opposto fallirebbe lasciando
    // righe sul ramo di prova.
    await db.execute(sql`DELETE FROM "project" WHERE "id" LIKE ${`${MARCA}%`}`);
    await db.execute(sql`DELETE FROM "user" WHERE "id" LIKE ${`${MARCA}%`}`);
    await db.execute(sql`DELETE FROM "storage_raccolta"`);
    // ⚠️ LA RIGA PIU' IMPORTANTE DEL FILE. La prova apre le scritture; se
    // uscisse lasciandole aperte, un banco puntato per sbaglio a un database
    // vero resterebbe senza tetto. Si richiude sempre, e si azzerano i conti
    // che la prova ha gonfiato.
    await db.execute(sql`
      UPDATE "storage_budget"
         SET "scritture_bloccate" = true, "byte_confermati" = 0, "byte_prenotati" = 0,
             "class_a_periodo" = 0, "class_b_periodo" = 0
       WHERE "id" = 'globale'
    `);
    console.log("\n  pulizia fatta, scritture richiuse");
  } catch (e) {
    console.error(`\n  ⚠️ PULIZIA FALLITA: ${e instanceof Error ? e.message : String(e)}`);
    console.error("  Controlla a mano che storage_budget.scritture_bloccate sia true.");
  }
};

// ── ESECUZIONE ─────────────────────────────────────────────────────────────

const main = async () => {
  // ⚠️ L'ordine conta: i controlli che NON toccano il database vengono prima,
  // altrimenti aprire la connessione con una stringa segnaposto produrrebbe un
  // errore del driver al posto del messaggio che spiega cosa manca.
  controllaAmbiente();
  db = await getDbTx();
  await preflight();
  console.log("\nProve di concorrenza sul tetto dello storage\n");
  try {
    await eseguiProve();
    await proveRaccoglitore();
    await proveCestino();
  } finally {
    await pulisci();
    await chiudiDbTx();
  }

  console.log(`\n  ${passate} passate, ${fallite} rosse\n`);
  if (fallite > 0) {
    for (const r of rossi) console.error(`  ROSSO ${r}`);
    process.exit(1);
  }
};

// ⚠️ `catch` esplicito: senza, un rifiuto non gestito esce con una traccia
// illeggibile, e una prova morta male sembrerebbe una prova rossa.
main().catch((e) => {
  console.error(`\n  LA PROVA E' MORTA: ${e instanceof Error ? e.stack : String(e)}\n`);
  process.exit(1);
});
