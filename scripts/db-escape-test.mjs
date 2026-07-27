// ─────────────────────────────────────────────────────────────────────────────
// I DATI SI RIESCONO A PORTARE VIA? (27/7)
//
// ── LA DOMANDA CHE DECIDE LA MIGRAZIONE ──
// Neon ha esaurito la quota di TRASFERIMENTO e risponde 402 a ogni query fatta
// dal driver HTTP dell'applicazione. Ma migrare su un altro Postgres vuol dire
// LEGGERE tutto il database — cioè trasferire dati, cioè proprio la risorsa
// esaurita.
//
// Se anche la connessione diretta è bloccata, i dati sono chiusi dentro fino
// all'azzeramento della quota, e la migrazione non può nemmeno cominciare.
// Questa è l'unica cosa da sapere prima di pianificare qualunque cosa, e finora
// nessuno l'aveva verificata.
//
// ── PERCHÉ NON USA IL DRIVER DELL'APPLICAZIONE ──
// L'app usa `@neondatabase/serverless`, che parla HTTP e prende il 402 dal
// bordo. `pg` apre una connessione Postgres vera sulla 5432: è una strada
// diversa, e potrebbe non essere contata allo stesso modo. Provarla costa un
// comando; darla per persa costerebbe una settimana di attesa.
//
// ── COSA LEGGE, E PERCHÉ POCHISSIMO ──
// Legge lo SCHEMA (nomi di tabella e conteggi), non i contenuti. Se la quota è
// davvero il vincolo, sprecarla in un test sarebbe assurdo: qui si vuole sapere
// se la porta si apre, non portare fuori i mobili.
//
//   node scripts/db-escape-test.mjs
//
// Legge `DATABASE_URL` dall'ambiente o da `.env.local`. Per averlo in locale:
//   npx vercel env pull .env.local
// e cancellalo appena finito: contiene tutti i segreti di produzione.
// ─────────────────────────────────────────────────────────────────────────────
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const leggiEnvLocale = () => {
  const file = resolve(process.cwd(), ".env.local");
  if (!existsSync(file)) return null;
  for (const riga of readFileSync(file, "utf8").split("\n")) {
    const m = riga.match(/^\s*DATABASE_URL\s*=\s*(.*)\s*$/);
    if (m) return m[1].replace(/^["']|["']$/g, "").trim();
  }
  return null;
};

const url = process.env.DATABASE_URL || leggiEnvLocale();
if (!url) {
  console.error(
    "Manca DATABASE_URL.\n" +
      "  npx vercel env pull .env.local\n" +
      "poi rilancia. (E cancella .env.local quando hai finito.)",
  );
  process.exit(2);
}

// Non stampare MAI l'indirizzo intero: contiene utente e password.
const host = (() => {
  try {
    return new URL(url).host;
  } catch {
    return "?";
  }
})();
console.log(`Provo una connessione Postgres diretta a ${host}\n`);

const { default: pg } = await import("pg");
const client = new pg.Client({
  connectionString: url,
  ssl: { rejectUnauthorized: false },
  // Se la porta è chiusa o filtrata, meglio saperlo in quindici secondi che
  // restare appesi a guardare un cursore.
  connectionTimeoutMillis: 15_000,
  query_timeout: 20_000,
});

const inizio = Date.now();
try {
  await client.connect();
  console.log(`✓ connessione aperta (${Date.now() - inizio} ms)`);
} catch (errore) {
  console.error(`✗ la connessione NON si apre: ${errore?.message ?? errore}`);
  console.error(
    "\nSe il messaggio parla di quota o di piano, i dati sono chiusi dentro\n" +
      "fino all'azzeramento. Se parla di rete o di password, e' un altro\n" +
      "problema e si risolve.",
  );
  process.exit(1);
}

try {
  const tabelle = await client.query(
    `select table_name from information_schema.tables
      where table_schema = 'public' order by table_name`,
  );
  console.log(`✓ lo schema si legge: ${tabelle.rowCount} tabelle`);

  // Una riga sola da una tabella vera: e' la prova che si leggono anche i DATI
  // e non solo i metadati. Un byte, non un megabyte.
  const prima = tabelle.rows[0]?.table_name;
  if (prima) {
    const conta = await client.query(`select count(*)::int as n from "${prima}"`);
    console.log(`✓ i dati si leggono: "${prima}" ha ${conta.rows[0].n} righe`);
  }

  console.log(
    "\n═══ ESITO: LA PORTA E' APERTA ═══\n" +
      "La connessione diretta funziona anche con la quota esaurita.\n" +
      "La migrazione si puo' fare adesso: serve `pg_dump` (PostgreSQL client\n" +
      "per Windows) e poi il restore sul Postgres di ServerPlan.",
  );
} catch (errore) {
  const messaggio = String(errore?.message ?? errore);
  console.error(`✗ la connessione si apre ma la lettura fallisce: ${messaggio}`);
  if (/quota|exceeded|402|plan/i.test(messaggio)) {
    console.error(
      "\n═══ ESITO: I DATI SONO CHIUSI DENTRO ═══\n" +
        "La quota blocca anche la connessione diretta. Due strade:\n" +
        "  · aspettare l'azzeramento a inizio mese (sito giu' fino ad allora)\n" +
        "  · un mese di piano a pagamento usato NON per restare, ma per\n" +
        "    portare via i dati e chiudere",
    );
  }
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
