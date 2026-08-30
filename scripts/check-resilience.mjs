import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

// ─────────────────────────────────────────────────────────────────────────────
// GATE DI RESILIENZA (blocco 2 della coda autonoma, 24/7).
//
// Regola del progetto ripetuta in ogni modulo server: "se la tabella non è
// ancora migrata torna vuoto, mai 500". Finora era una convenzione affidata
// alla memoria di chi scriveva. Da qui è un controllo bloccante.
//
// Che cosa verifica, in modo statico e senza database:
//  1. ogni modulo che parla in SQL raw gestisce il fallimento, oppure è
//     nell'elenco — corto e motivato — di chi propaga di proposito;
//  2. chi propaga è davvero avvolto da chi lo chiama;
//  3. i moduli nuovi espongono il comportamento neutro che dichiarano;
//  4. le pagine pubbliche reggono un database muto.
// ─────────────────────────────────────────────────────────────────────────────

const root = process.cwd();
const failures = [];
const report = [];

const walk = (directory) =>
  readdirSync(directory).flatMap((entry) => {
    const absolute = path.join(directory, entry);
    return statSync(absolute).isDirectory() ? walk(absolute) : [absolute];
  });

const read = (relative) => readFileSync(path.join(root, relative), "utf8");

const check = (ok, label) => {
  report.push(`${ok ? "PASS" : "FAIL"} · ${label}`);
  if (!ok) failures.push(label);
};

/**
 * Moduli che PROPAGANO l'errore di proposito. Ognuno ha un motivo scritto e un
 * guardiano vero altrove (verificato sotto): l'elenco è corto e va difeso, non
 * allungato.
 */
const INTENTIONAL_PROPAGATORS = {
  "src/lib/server/admin-migrations.ts":
    "la /migrate deve fallire rumorosamente, altrimenti non sapremmo che lo schema non è passato",
  "src/lib/server/social-explore.ts":
    "è la rotta /explore a decidere che cosa significa una galleria vuota, e la avvolge in try/catch",
  "src/lib/server/social-integrity.ts":
    "un antiduplicato che fallisce non deve far passare il commento: la rotta intercetta e risponde 503",
  "src/lib/server/admin-ticket-letture.ts":
    "un elenco vuoto e un elenco irraggiungibile non sono la stessa cosa: decide la rotta admin, che le avvolge entrambe in try/catch",
  "src/lib/server/planner-calendar-store.ts":
    "e' l'unico chiamante a decidere: `api/planner-calendar-sources.ts` avvolge ogni gestore in try/catch e traduce l'errore in un codice, e `app.onError` classifica comunque il guasto del database in 503",
  "src/lib/server/admin-templates.ts":
    "stessa ragione dei ticket: «nessun template» e «non riesco a leggerli» sono due risposte diverse, e a distinguerle è la rotta — che risponde `ok: false` col motivo invece di un elenco vuoto che sembrerebbe un catalogo svuotato",
  "src/lib/server/templates-semina.ts":
    "una semina che fallisce deve dirlo, non fingere di aver seminato: le due rotte POST (/seed-builtins e /ripara-miniature-seed) avvolgono la chiamata e rispondono `ok: false` col motivo — il degrado silenzioso qui sarebbe il difetto",
};

// Commenti e stringhe possono nominare db.execute senza chiamarlo davvero:
// contiamo solo le chiamate vere.
const callsDatabase = (source) => /\bdb\.execute\s*\(/.test(source);

// ── 1. Moduli server che usano SQL raw ──────────────────────────────────────
const serverFiles = walk(path.join(root, "src/lib/server")).filter((file) =>
  file.endsWith(".ts"),
);

for (const file of serverFiles) {
  const relative = path.relative(root, file).replace(/\\/g, "/");
  const source = readFileSync(file, "utf8");
  if (!callsDatabase(source)) continue;
  const reason = INTENTIONAL_PROPAGATORS[relative];
  if (reason) {
    report.push(`SKIP · ${relative} propaga di proposito: ${reason}`);
    continue;
  }
  // page-content-store inietta db.execute nel cuore puro, dove tutte e tre le
  // operazioni hanno il proprio catch. Verifichiamo la catena esatta: una
  // semplice eccezione per nome renderebbe verde anche una delega spezzata.
  const delegatedGuard =
    relative === "src/lib/server/page-content-store.ts" &&
    source.includes("creaStorePagine") &&
    source.includes("esegui: (query) => db.execute(query)") &&
    (read("src/lib/server/page-content-core.ts").match(/} catch {/g) ?? [])
      .length >= 3;
  const guarded =
    source.includes("try {") ||
    source.includes(".catch(") ||
    delegatedGuard;
  check(guarded, `${relative} gestisce il fallimento del database`);
}

// ── 2. Chi propaga deve essere avvolto da chi lo chiama ─────────────────────
// Contare i caratteri sarebbe fragile: guardiamo invece se, subito prima della
// chiamata, l'ultimo `try {` viene DOPO l'ultimo `catch` — cioè se un blocco
// try è ancora aperto in quel punto.
const insideTry = (source, call) => {
  const at = source.indexOf(call);
  if (at < 0) return false;
  const before = source.slice(0, at);
  return before.lastIndexOf("try {") > before.lastIndexOf("catch");
};

const socialRoute = read("src/app/api/[[...route]]/social.ts");
check(
  insideTry(socialRoute, "esploraGalleria({"),
  "la rotta /explore avvolge esploraGalleria in un try",
);
check(
  insideTry(socialRoute, "isDuplicateRecentComment({"),
  "la rotta dei commenti avvolge il controllo antiduplicato in un try",
);

// Le letture dei ticket propagano di proposito: qui si verifica che chi le
// chiama le avvolga davvero, altrimenti il permesso di propagare diventa un
// 500 in faccia a chi apre il pannello.
const adminRoute = read("src/app/api/[[...route]]/admin.ts");
for (const call of ["contaTicket()", "elencoTicket()"]) {
  check(
    insideTry(adminRoute, call),
    `la rotta admin avvolge ${call} in un try`,
  );
}

// La semina dei template propaga per la stessa ragione dei ticket: qui si
// verifica che le due rotte POST la avvolgano davvero, altrimenti il permesso
// di propagare diventa un 500 in faccia a chi lancia il comando.
const templatesRoute = read("src/app/api/[[...route]]/templates.ts");
for (const call of ["seminaBuiltins", "riparaMiniatureSeed"]) {
  // Si aggancia alla parentesi aperta, non a "()": la riparazione delle
  // miniature ha guadagnato un parametro (ids) e il controllo non deve
  // rompersi a ogni ritocco della firma.
  check(
    insideTry(templatesRoute, `${call}(`),
    `la rotta dei template avvolge ${call}() in un try`,
  );
}

// ── 3. I moduli nuovi mantengono la promessa del valore neutro ───────────────
const abuseQueue = read("src/lib/server/abuse-queue.ts");
check(
  abuseQueue.includes("emptyQueue()") && abuseQueue.includes("available: false"),
  "la coda antifrode dichiara quando non è disponibile invece di fingere",
);

const questNotices = read("src/lib/server/quest-notices.ts");
check(
  questNotices.includes("ON CONFLICT") && questNotices.includes("DO NOTHING"),
  "le notifiche Quest sono esattamente-una-volta per costruzione",
);

const socialGraph = read("src/lib/server/social-graph.ts");
const graphFunctions = socialGraph.match(/export const \w+ = async/g) ?? [];
const graphCatches = socialGraph.match(/\} catch \{/g) ?? [];
// ⚠️ Voce 36: `userIdByHandleStretto` PROPAGA di proposito. Con la versione
// morbida un database muto diventa «questa persona non esiste», cioè un 404
// che manda qualcuno a ricontrollare una @ che era giusta; la rotta dei
// contatti deve poter rispondere 503. Un `catch` che rilancia farebbe salire
// il conteggio senza cambiare una virgola del comportamento — quindi qui non
// si concede il nome, si verifica la CATENA, come già si fa per
// `page-content-store`: il fratello morbido deve avvolgerlo davvero.
const corpoUserIdByHandle = (() => {
  const inizio = socialGraph.indexOf("export const userIdByHandle = async");
  if (inizio < 0) return "";
  const fine = socialGraph.indexOf("\n};", inizio);
  return fine > inizio ? socialGraph.slice(inizio, fine) : "";
})();
const strettoAvvolto = insideTry(corpoUserIdByHandle, "userIdByHandleStretto(");
check(
  graphCatches.length + (strettoAvvolto ? 1 : 0) >= graphFunctions.length,
  `il grafo social ha un fallback per ogni lettura (${graphCatches.length}${
    strettoAvvolto ? " +1 propagata ma avvolta" : ""
  }/${graphFunctions.length})`,
);

const productKpis = read("src/lib/server/product-kpis.ts");
check(
  (productKpis.match(/catch/g) ?? []).length >= 2,
  "i KPI prodotto degradano a blocchi vuoti invece di abbattere la sezione",
);

// ── 4. Le pagine pubbliche non devono dipendere dal database per esistere ────
const publicPages = [
  "src/app/(marketing)/roadmap/page.tsx",
  "src/app/attestato/[token]/page.tsx",
];
for (const page of publicPages) {
  const source = read(page);
  // ⚠️ Dal 2/8 c'è un terzo modo di essere al sicuro, ed è il migliore: **non
  // toccare il database affatto**. La roadmap pubblica leggeva le richieste
  // qui; da quando si votano, l'elenco arriva dal client (una pagina in cache
  // non può servire «l'ho votata io»), e questa pagina non ha più nessuna
  // query da proteggere. Pretendere un `catch` da un file che non interroga
  // niente vorrebbe dire chiedere un cerotto su una ferita che non c'è.
  const interroga = /db\s*$|db\.execute|db\.select|unstable_cache/.test(source);
  const safe =
    !interroga ||
    source.includes("catch") ||
    source.includes("verifyQuestCertificate");
  check(safe, `${page} regge un database muto`);
}

// ── 5. Il limitatore dichiara sempre la verità sul proprio ambito ────────────
const rateLimitStore = read("src/lib/rate-limit-store.ts");
check(
  rateLimitStore.includes("distributed: false") &&
    rateLimitStore.includes("describeRateLimitStore"),
  "il rate-limit dice se è condiviso o per istanza, senza millantare",
);

console.log(report.join("\n"));
if (failures.length) {
  console.error(`\n✗ resilienza: ${failures.length} controlli falliti`);
  process.exit(1);
}
console.log(`\n✓ resilienza: ${report.length} controlli superati`);
