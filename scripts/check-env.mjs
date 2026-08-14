// ─────────────────────────────────────────────────────────────────────────────
// LE VARIABILI D'AMBIENTE DICONO TUTTE LA STESSA COSA (1/8, punto 4 dell'audit).
//
// ── IL DIFETTO ──
// Non era «manca una variabile»: era che **codice, `.env.example` e
// documentazione usavano nomi diversi per la stessa cosa**. Casi veri, tutti
// trovati l'1/8:
//   · la guida diceva `GITHUB_CLIENT_ID`, il codice legge `AUTH_GITHUB_ID`;
//   · `docs/NOTE.md` pretendeva TRE chiavi UploadThing quando ne serve una,
//     con scritto «Missing any one will cause upload failures»;
//   · `.env.example` non nominava nessuna delle sei `STORAGE_*`.
// Nessuno di questi rende la build rossa. Si scoprono in produzione, con una
// funzione spenta e nessun errore da nessuna parte.
//
// ── COSA CONFRONTA ──
// `src/lib/ambiente.ts` e' l'elenco unico. Qui si verifica che:
//   1. ogni `process.env.X` letta dal prodotto sia dichiarata la';
//   2. ogni voce dichiarata compaia in `.env.example`;
//   3. `.env.example` non nomini variabili che non esistono;
//   4. i documenti non promettano variabili che il codice non legge.
//
// ── ⚠️ PERCHE' IL PUNTO 1 NON BASTA DA SOLO ──
// `AUTH_GOOGLE_SECRET` e `AUTH_GITHUB_SECRET` NON compaiono in nessun
// `process.env.` nostro: le legge NextAuth per convenzione sul nome. Un
// controllo che si limitasse a cercare `process.env.` le direbbe morte, e
// qualcuno le toglierebbe spegnendo l'accesso in silenzio. Per questo il
// confronto e' in UNA direzione sola (codice -> elenco), e l'elenco puo'
// contenere di piu': cio' che dichiara in piu', lo dichiara con scritto CHI lo
// legge.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const root = process.cwd();
const read = (p) => readFileSync(resolve(root, p), "utf8");

const fallite = [];
let totale = 0;
const check = (condizione, messaggio) => {
  totale += 1;
  console.log(condizione ? "  OK" : "  FAIL", messaggio);
  if (!condizione) fallite.push(messaggio);
};

// ── L'elenco, letto dal sorgente senza compilarlo ──
// Il file e' TypeScript e questo script e' Node puro: invece di trascinarsi
// dietro un compilatore per leggere un elenco di stringhe, si estraggono i
// `nome:` con una regex. Se un giorno il formato cambia, il primo controllo
// qui sotto se ne accorge subito invece di leggere zero voci e dire OK.
const sorgente = read("src/lib/ambiente.ts");
const dichiarate = [...sorgente.matchAll(/nome:\s*"([A-Z0-9_]+)"/g)].map((m) => m[1]);
check(
  dichiarate.length >= 30,
  `src/lib/ambiente.ts dichiara le variabili (${dichiarate.length} trovate)`,
);

// ── 1) Ogni variabile letta dal PRODOTTO e' dichiarata ──
// Si guarda `src/` e basta: `scripts/` ed `e2e/` sono attrezzi, e le loro
// variabili (CHROMIUM_PATH, E2E_*) non appartengono all'ambiente del prodotto.
const NON_DEL_PRODOTTO = new Set([
  // Le mette la piattaforma, non noi.
  "NODE_ENV", "VERCEL", "VERCEL_ENV", "VERCEL_GIT_COMMIT_SHA", "CI", "PORT",
  "TMP", "TEMP",
  // Attrezzi di prova e di sviluppo.
  "NEXT_PUBLIC_E2E", "BASE_URL", "E2E_BASE_URL", "E2E_SCREENSHOT",
  "E2E_RETRIES", "E2E_TEST_TIMEOUT_MS", "CHROMIUM_PATH",
  // Il bridge MCP gira sulla macchina di chi lo usa, non sul server.
  "IMMAGINIA_API_TOKEN", "IMMAGINIA_URL",
]);

const file = [];
const cammina = (dir) => {
  for (const voce of readdirSync(dir)) {
    const p = join(dir, voce);
    if (statSync(p).isDirectory()) cammina(p);
    else if (/\.(ts|tsx|mjs)$/.test(voce)) file.push(p);
  }
};
cammina(resolve(root, "src"));

/**
 * I nomi locali che in un file SONO l'ambiente: `env`, `ambiente`, qualunque
 * cosa venga da `= process.env`. Si impara dal file invece di indovinarne uno.
 */
const alias = (testo) =>
  new Set(
    [...testo.matchAll(/(\w+)\s*(?::[^=\n]+)?=\s*process\.env\b/g)].map((m) => m[1]),
  );

// ⚠️ SI CERCANO DUE FORME, NON UNA (2/8).
// La prima versione guardava solo `process.env.X`, e non vedeva il modo in cui
// mezzo progetto legge davvero l'ambiente:
//
//   export const f = (env = process.env) => env.QUALCOSA
//
// Scritto cosi', `QUALCOSA` non compare in nessun `process.env.` e il controllo
// diceva OK senza aver guardato — cioe' passava per il motivo sbagliato, che in
// questo progetto e' peggio di un controllo assente. Preso con `VERCEL_ENV` il
// 2/8, dopo averlo notato su `UPLOADTHING_TOKEN` e averlo lasciato aperto: una
// cosa vista e non chiusa torna, e torna piu' tardi.
//
// Il secondo motivo si limita ai file che DICHIARANO quel ripiego, cosi' un
// `env` qualunque (una variabile locale che si chiama uguale) non viene
// scambiato per l'ambiente.
const lette = new Set();
for (const p of file) {
  const testo = readFileSync(p, "utf8");
  for (const m of testo.matchAll(/process\.env\.([A-Z0-9_]+)/g)) lette.add(m[1]);
  // ATTENZIONE AL `\b` QUANDO SI SCRIVE QUESTO FILE DA UNO SCRIPT (2/8).
  // La prima stesura e' passata da un heredoc Python e `\b` e' diventato un
  // carattere BACKSPACE (0x08): la condizione non poteva combaciare con
  // niente, e il controllo indiretto non e' MAI partito. Il gate restava verde
  // perche' non guardava. L'unica cosa che l'ha rivelato e' la controprova che
  // si RIFIUTAVA di diventare rossa: se avessi solo guardato il verde, avrei
  // spedito un controllo che non controlla.
  // ⚠️ E NON BASTAVA CERCARE UN PARAMETRO CHIAMATO `env` (14/8, voce 38).
  // Il ripiego si scrive con qualunque nome:
  //
  //   export const f = (ambiente: Record<string, string | undefined> = process.env) =>
  //     ambiente.FEED_SEGRETO
  //
  // Cinque variabili lette cosi' erano INVISIBILI a questo controllo, che
  // restava verde senza averle guardate — lo stesso difetto del 2/8, con un
  // nome diverso. Adesso si impara dal file QUALI nomi locali sono l'ambiente,
  // invece di indovinarne uno.
  for (const nome of alias(testo)) {
    for (const m of testo.matchAll(new RegExp(`\\b${nome}\\.([A-Z][A-Z0-9_]+)`, "g"))) {
      lette.add(m[1]);
    }
  }
}
const nonDichiarate = [...lette]
  .filter((n) => !NON_DEL_PRODOTTO.has(n))
  .filter((n) => !dichiarate.includes(n))
  .sort();
check(
  nonDichiarate.length === 0,
  `ogni variabile letta da src/ e' dichiarata (fuori: ${nonDichiarate.join(", ") || "nessuna"})`,
);

// ── 2) Ogni voce dichiarata compare in `.env.example` ──
// E' il file che qualcuno copia per far partire il progetto: una variabile che
// non c'e' e' una funzione che resta spenta senza che nessuno sappia perche'.
const esempio = read(".env.example");
const fuoriDaEsempio = dichiarate.filter((n) => !new RegExp(`^${n}=`, "m").test(esempio));
check(
  fuoriDaEsempio.length === 0,
  `.env.example nomina ogni variabile dichiarata (mancano: ${fuoriDaEsempio.join(", ") || "nessuna"})`,
);

// ── 3) `.env.example` non inventa variabili ──
// Il difetto speculare: una riga rimasta li' da una libreria che non usiamo
// piu' fa configurare qualcosa che non serve, e fa credere che serva.
const inEsempio = [...esempio.matchAll(/^([A-Z0-9_]+)=/gm)].map((m) => m[1]);
const inventateEsempio = inEsempio.filter((n) => !dichiarate.includes(n) && !NON_DEL_PRODOTTO.has(n));
check(
  inventateEsempio.length === 0,
  `.env.example non chiede variabili che non esistono (${inventateEsempio.join(", ") || "nessuna"})`,
);

// ── 4) I documenti non promettono variabili che il codice non legge ──
// E' il caso `GITHUB_CLIENT_ID`: chi segue la guida configura una variabile che
// nessuno leggera' mai, poi si chiede perche' l'accesso non funziona.
//
// ⚠️ Le menzioni BARRATE (`~~NOME~~`) non contano: servono a dire «questa non
// vale piu'», che e' l'opposto di una promessa. Toglierle del tutto
// riscriverebbe la storia e farebbe ricomparire la domanda ogni sei mesi.
const DOCUMENTI = [
  "docs/CONFIGURAZIONE-SERVIZI-ESTERNI.md",
  "docs/NOTE.md",
  "docs/MCP.md",
  "LANCIO.md",
  "CLAUDE.md",
];
// ⚠️ NON SI CERCANO I PREFISSI GIUSTI, SI CERCA LA FORMA (1/8).
// La prima versione elencava i prefissi che usiamo — AUTH_, STORAGE_, SMTP_… —
// e non avrebbe mai visto `GITHUB_CLIENT_ID`, che e' PROPRIO il caso da cui
// nasce questo controllo. Ovvio col senno di poi: un nome sbagliato ha quasi
// sempre un prefisso diverso da quello giusto, altrimenti non sarebbe
// sbagliato. L'ha scoperto la controprova, che con la prima versione restava
// verde — cioe' il controllo passava per il motivo sbagliato.
//
// Quindi si riconosce la FORMA di una variabile d'ambiente (MAIUSCOLE con
// almeno un underscore) e si elencano invece le parole che hanno quella forma
// senza esserlo. L'elenco e' chiuso e corto apposta: allungarlo con leggerezza
// e' il modo in cui questo controllo smetterebbe di servire.
const PREFISSI = /\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/g;
const NON_SONO_VARIABILI = new Set([
  // SQL e forme che compaiono nelle spiegazioni.
  "CREATE_TABLE", "IF_NOT_EXISTS", "ADD_COLUMN", "ORDER_BY", "GROUP_BY",
  "DISTINCT_ON", "NOT_NULL", "PRIMARY_KEY", "ON_DELETE",
  // Costanti nostre nominate nei documenti: non sono configurazione.
  "MAX_UPLOAD_MB", "MAX_ASSET_BYTE", "MAX_ASSET_TOTALE_BYTE", "MAX_COMMENTO",
  "FONT_AMMESSI", "CODA_CANONICA", "MIGRATED_TABLES", "AZIONI_MODERAZIONE",
  "API_TOKEN_SCOPES", "GRUPPI_SUITE", "TUTTE_LE_SUITE", "NOMI_GRUPPI",
  "TOKEN_PATTERN", "DEFAULT_API_URL", "NEXT_PUBLIC",
  // OAuth 2.1 (2/8): costanti di `src/lib/oauth/`, non configurazione. Vanno
  // qui perché documentare l'OAuth produce esattamente parole di questa forma
  // — e il gate, giustamente, non sa distinguere una costante da una variabile
  // d'ambiente guardando solo la forma del nome.
  "AMBITI_OAUTH", "AMBITI_RICHIEDIBILI", "AMBITO_PREDEFINITO", "AMBITO_RINNOVO",
  "ERRORI_OAUTH", "METODO_PKCE", "PAT_PATTERN",
  // Codici d'errore citati nelle spiegazioni, non configurazione.
  "ERR_CONNECTION_REFUSED", "ERR_MODULE_NOT_FOUND",
]);
const promesseSbagliate = [];
for (const doc of DOCUMENTI) {
  let testo;
  try {
    testo = read(doc);
  } catch {
    continue; // un documento che non c'e' non promette niente
  }
  const senzaBarrate = testo.replace(/~~[\s\S]*?~~/g, " ");
  for (const m of senzaBarrate.matchAll(PREFISSI)) {
    const nome = m[0];
    if (dichiarate.includes(nome) || NON_DEL_PRODOTTO.has(nome)) continue;
    if (NON_SONO_VARIABILI.has(nome)) continue;
    promesseSbagliate.push(`${doc}: ${nome}`);
  }
}
const uniche = [...new Set(promesseSbagliate)].sort();
check(
  uniche.length === 0,
  `i documenti non promettono variabili inesistenti (${uniche.join(" · ") || "nessuna"})`,
);

// ── 5) UNA VARIABILE DICHIARATA «SERVE A UNA FUNZIONE» DEV'ESSERE LETTA (9/8) ─
//
// ── IL DIFETTO CHE CHIUDE, e c'era davvero ──
// `STRIPE_PRICE_ID` era dichiarata `classe: "funzione"` con scritto «senza, il
// checkout parte e non sa cosa far pagare». Dall'8/8 il checkout sceglie fra
// otto prezzi e **nessuno la legge piu'**: ne' `process.env`, ne' il listino.
// Il pannello dell'ambiente la segnalava mancante, cioe' mandava a cercare un
// guasto che non esiste — e il testo del «senza» era falso, che e' peggio,
// perche' descrive una conseguenza che non puo' avvenire.
//
// ── PERCHE' NON E' SEMPLICEMENTE IL VERSO OPPOSTO DEL CONTROLLO 1 ──
// In cima a questo file c'e' scritto che il confronto e' in UNA direzione sola
// e che «l'elenco puo' contenere di piu'». Resta vero, e questo controllo non
// lo contraddice: guarda **solo** le classi che promettono una conseguenza —
// `funzione` e `obbligatoria` — e lascia stare `storica`, che esiste apposta
// per dire «c'e', non si legge piu'». La riparazione di un rosso qui non e'
// «togli la variabile»: quasi sempre e' «spostala in `storica` e scrivi il
// perche'», che e' esattamente quello che si e' fatto il 9/8.
//
// ── DOVE GUARDA, e perche' anche fuori da `src/` ──
// `APPLE_TEAM_ID`, `APPLE_BUNDLE_ID`, `ANDROID_PACKAGE` e `ANDROID_SHA256` le
// legge `scripts/gen-app-links.ts`, che genera i file dei link delle app: sono
// configurazione vera del prodotto anche se il server non le apre mai.
// Guardare il solo `src/` le avrebbe dichiarate morte tutte e quattro.
//
// ── E TRE FORME DI LETTURA, NON UNA ──
// Oltre a `process.env.X` e al ripiego `env.X` del controllo 1, si conta anche
// il **nome fra virgolette**: meta' dei prezzi si legge con `leggi(env, "X")` e
// la mappa `VARIABILI_PREZZO` contiene i nomi come stringhe. Senza questa terza
// forma il controllo sarebbe diventato rosso su `STRIPE_PRICE_ID_ULTRA`, che
// invece si legge eccome — un falso rosso al primo colpo insegna a spegnere il
// controllo, ed e' il modo piu' rapido di renderlo inutile.
//
// ⚠️ I COMMENTI NON CONTANO, ed e' il cuore della faccenda. `STRIPE_PRICE_ID`
// compariva in `piani.ts` dentro un commento: un controllo che cerca il nome
// nel testo grezzo l'avrebbe trovato e sarebbe stato **verde sul difetto**.
const senzaCommenti = (t) =>
  t.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");

// ⚠️ `file` CONTIENE GIA' TUTTO `src/`: qui NON si richiama `cammina` su `src`,
// che raddoppierebbe l'elenco. Si esclude `ambiente.ts`, altrimenti l'elenco
// dimostrerebbe se stesso — ogni nome e' li' dentro come stringa.
const fileSrc = file.filter((p) => !p.endsWith(join("lib", "ambiente.ts")));
const primaDegliScript = file.length;
cammina(resolve(root, "scripts"));
const fileScript = file.slice(primaDegliScript);

const usate = new Set();
const leggiForme = (p, conVirgolette) => {
  const testo = senzaCommenti(readFileSync(p, "utf8"));
  for (const m of testo.matchAll(/process\.env\.([A-Z0-9_]+)/g)) usate.add(m[1]);
  // ⚠️ STESSO PUNTO CIECO DEL CONTROLLO 1, e va corretto qui dentro o questo
  // dichiara morte le variabili che quello vede vive: un falso ROSSO, che
  // insegna a spegnere il controllo invece che a guardarlo.
  for (const nome of alias(testo)) {
    for (const m of testo.matchAll(new RegExp(`\\b${nome}\\.([A-Z][A-Z0-9_]+)`, "g"))) {
      usate.add(m[1]);
    }
  }
  if (conVirgolette) {
    for (const m of testo.matchAll(/["']([A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+)["']/g)) usate.add(m[1]);
  }
};
// ⚠️ IL NOME FRA VIRGOLETTE VALE SOLO DENTRO `src/`, e la differenza e' voluta.
// Negli script vivono i cancelli, che nominano le variabili per sorvegliarle:
// contare quelle menzioni vorrebbe dire che **questo file stesso** tiene in
// vita una variabile morta scrivendone il nome nell'elenco delle eccezioni.
// Un controllo che si autoconferma e' la forma peggiore di verifica.
for (const p of fileSrc) leggiForme(p, true);
for (const p of fileScript) leggiForme(p, false);

// ⚠️ L'ELENCO DELLE ECCEZIONI E' CORTO E OGNUNA PORTA IL SUO MOTIVO.
// Allungarlo con leggerezza e' il modo in cui questo controllo smetterebbe di
// servire: se una variabile finisce qui senza una ragione scritta, il prossimo
// che legge non sa se e' un'eccezione vera o un rosso zittito.
const LETTE_ALTROVE = new Map([
  ["AUTH_GOOGLE_SECRET", "la legge NextAuth per convenzione sul nome, non il nostro codice"],
  ["AUTH_GITHUB_SECRET", "la legge NextAuth per convenzione sul nome, non il nostro codice"],
]);

// Le classi si leggono accanto al nome: l'elenco e' scritto su piu' forme
// (riga sola o oggetto su piu' righe), quindi si prende la `classe:` piu'
// vicina DOPO il `nome:`. Se un giorno il formato cambia, il primo controllo
// di questo file — che conta le voci — se ne accorge prima di qui.
const PROMETTONO = new Set(["funzione", "obbligatoria"]);
const conClasse = [...sorgente.matchAll(/nome:\s*"([A-Z0-9_]+)",?\s*(?:\n\s*)?classe:\s*"([a-z]+)"/g)];
check(
  conClasse.length >= 30,
  `si legge la classe di ogni variabile (${conClasse.length} lette su ${dichiarate.length} dichiarate)`,
);
const morteMaPromesse = conClasse
  .filter(([, nome, classe]) => PROMETTONO.has(classe))
  .filter(([, nome]) => !usate.has(nome) && !LETTE_ALTROVE.has(nome))
  .map(([, nome]) => nome)
  .sort();
check(
  morteMaPromesse.length === 0,
  `ogni variabile dichiarata necessaria e' letta da qualche parte (morte: ${morteMaPromesse.join(", ") || "nessuna"})`,
);

console.log(
  `\n${fallite.length ? "✗" : "✓"} variabili d'ambiente: ${totale - fallite.length}/${totale}`,
);
if (fallite.length) {
  console.error(fallite.map((f) => `- ${f}`).join("\n"));
  process.exit(1);
}
