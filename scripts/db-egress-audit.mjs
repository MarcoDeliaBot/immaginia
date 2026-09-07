// ─────────────────────────────────────────────────────────────────────────────
// DOVE VA IL TRAFFICO DEL DATABASE (26/7).
//
// Neon ha esaurito i 5 GB mensili di trasferimento di rete del piano gratuito e
// ha avvisato che il compute rischia la sospensione. Prima di toccare qualsiasi
// cosa serve sapere DOVE va quel traffico — altrimenti si ottimizza a caso e si
// scopre il mese prossimo di aver risolto niente.
//
// ── PERCHÉ QUESTA MISURA NON INTERROGA IL DATABASE ──
// Sembrerebbe naturale collegarsi e misurare le tabelle. Sarebbe sbagliato per
// due ragioni: interrogare Neon **consuma altro traffico** proprio mentre è
// esaurito, e le dimensioni delle righe non dicono quante volte vengono lette.
// Il traffico è `peso × letture`, e le letture stanno nel codice.
//
// Quindi si legge il codice, e si cercano le tre cose che fanno traffico:
//
//   1. **Pagine pubbliche che interrogano il database a OGNI visita.** Una
//      landing senza cache moltiplica il peso per il numero di visitatori: è la
//      voce che cresce da sola mentre si dorme.
//   2. **Selezioni con `select *`** dove servono tre colonne. Un progetto porta
//      con sé il suo JSON — che può pesare megabyte — anche quando alla lista
//      serve solo il nome.
//   3. **Immagini scritte DENTRO il database.** Un `data:` URL nel JSON di un
//      progetto viaggia per intero a ogni apertura e a ogni salvataggio. È
//      l'amplificatore peggiore, perché non si vede: la riga sembra una riga.
//
// Il rapporto è indicativo per costruzione. Non serve a dare un numero esatto,
// serve a dire da dove cominciare — che è la domanda vera.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const root = process.cwd();

const walk = (dir) => {
  let out = [];
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry === ".next" || entry === ".git") continue;
    const abs = path.join(dir, entry);
    out = out.concat(statSync(abs).isDirectory() ? walk(abs) : [abs]);
  }
  return out;
};

const files = walk(path.join(root, "src")).filter((f) => /\.(ts|tsx)$/.test(f));
const rel = (f) => path.relative(root, f).replace(/\\/g, "/");

const leggi = (f) => readFileSync(f, "utf8");

// ── 1 · Pagine che leggono il database ────────────────────────────────────────
const LETTURA = /\bdb\s*\.\s*(select|execute|query)\b/;
const pagine = [];
for (const file of files) {
  const nome = rel(file);
  if (!/^src\/app\//.test(nome)) continue;
  if (!/\/(page|layout|route)\.tsx?$/.test(nome)) continue;
  const src = leggi(file);
  if (!LETTURA.test(src)) continue;

  // Va riconosciuto ANCHE l'helper condiviso: cercare solo `unstable_cache`
  // farebbe dire allo strumento "nessuna cache" su una pagina che ce l'ha, e
  // uno strumento che mente e' peggio di uno strumento che manca — porta a
  // rifare un lavoro gia' fatto e a non fidarsi del prossimo rapporto.
  const cache = /unstable_cache|cachedPublicRead/.test(src);
  const revalidate =
    src.match(/revalidate:\s*(\d+)/)?.[1] ??
    (/TTL_IMMAGINE/.test(src) ? "3600" : /cachedPublicRead/.test(src) ? "300" : undefined);
  const forceDynamic = /dynamic\s*=\s*"force-dynamic"/.test(src);
  // protectServer calls auth and redirects guests before returning a session.
  // The admin generations page uses it; caching that private page as public
  // would be the wrong response to an unrecognized authentication helper.
  const pubblica = !/\b(?:auth|protectServer)\(\)/.test(src);
  pagine.push({ nome, cache, revalidate, forceDynamic, pubblica });
}

// ── 2 · Selezioni larghe, PESATE ─────────────────────────────────────────────
// Contare ventisei selezioni tutte uguali non aiuta nessuno: una `select()` su
// `ticket` porta via poche centinaia di byte, la stessa su `project` porta via
// il disegno intero. Il rapporto serve a dire DA DOVE COMINCIARE, quindi
// distingue.
//
// E ce ne sono di legittime: la rotta che apre un progetto nell'editor DEVE
// portarsi via il disegno — e' esattamente quello che il client ha chiesto.
// Segnalarla ogni volta insegnerebbe a ignorare l'elenco. Si marcano con un
// commento `egress-ok:` sulla riga sopra, che e' anche il posto giusto per
// scrivere PERCHE'.
const TABELLE_PESANTI = new Set([
  "projects",
  "projectVersions",
  "publicDesigns",
  "users",
]);

const larghe = [];
for (const file of files) {
  const src = leggi(file);
  const nome = rel(file);
  const righe = src.split(/\r?\n/);
  righe.forEach((riga, i) => {
    if (!/\.select\(\)/.test(riga)) return;
    // La tabella sta quasi sempre sulla riga dopo, in `.from(x)`.
    const contesto = righe.slice(i, i + 3).join(" ");
    const tabella = contesto.match(/\.from\((\w+)\)/)?.[1] ?? "?";
    // Il marcatore si cerca nelle QUATTRO righe sopra, non solo in quella
    // immediatamente precedente: una lettura si scrive spesso su piu' righe
    // (`const x = await db` e poi `.select()`), e pretendere l'adiacenza esatta
    // farebbe fallire il riconoscimento proprio dove il commento e' scritto bene.
    const esentata = righe.slice(Math.max(0, i - 4), i).some((r) => /egress-ok:/.test(r));
    larghe.push({
      dove: `${nome}:${i + 1}`,
      tabella,
      pesante: TABELLE_PESANTI.has(tabella),
      esentata,
    });
  });
}

// ── 3 · Immagini scritte dentro il database ───────────────────────────────────
// Chi mette un `data:` URL in qualcosa che finirà nel JSON del progetto.
const inline = [];
for (const file of files) {
  const src = leggi(file);
  const nome = rel(file);
  src.split(/\r?\n/).forEach((riga, i) => {
    if (/toDataURL\(/.test(riga) && !/thumb|anteprima|preview/i.test(riga)) {
      inline.push(`${nome}:${i + 1}  ${riga.trim().slice(0, 90)}`);
    }
  });
}

// ── Rapporto ──────────────────────────────────────────────────────────────────
console.log("\n▶ Dove va il traffico del database\n");

const senzaCache = pagine.filter((p) => !p.cache);
console.log(`· pagine e rotte che leggono il DB: ${pagine.length}`);
console.log(`· di queste, SENZA cache:           ${senzaCache.length}`);
console.log("");

for (const p of pagine.sort((a, b) => Number(a.cache) - Number(b.cache))) {
  const stato = p.cache ? `cache ${p.revalidate ?? "?"}s` : "NESSUNA CACHE";
  const chi = p.pubblica ? "pubblica" : "con login";
  console.log(`  ${p.cache ? "·" : "✗"} ${p.nome}  [${stato}, ${chi}]`);
}

const pesanti = larghe.filter((l) => l.pesante && !l.esentata);
const leggere = larghe.filter((l) => !l.pesante);
console.log(`\n· selezioni che portano via tutte le colonne: ${larghe.length}`);
console.log(`  di cui su tabelle PESANTI (disegni, utenti): ${pesanti.length}`);
console.log(`  di cui dichiarate legittime (egress-ok:):    ${larghe.length - pesanti.length - leggere.length}`);
for (const l of pesanti) console.log(`  ✗ ${l.dove}  → ${l.tabella}`);
if (!pesanti.length) console.log("  (nessuna: le restanti sono su tabelle leggere)");

console.log(`\n· immagini scritte dentro il progetto (data: URL): ${inline.length}`);
for (const l of inline.slice(0, 12)) console.log(`  ✗ ${l}`);

console.log(`
── Come si legge ──
Una pagina PUBBLICA senza cache è la voce che cresce da sola: ogni visitatore
è una lettura. Una con login costa quanto la usano le persone che hanno un
account, che è un numero molto più piccolo e molto più prevedibile.

Un'immagine dentro il progetto viaggia per intero a ogni apertura E a ogni
salvataggio automatico. Un ritocco da 300 kB su un progetto aperto venti volte
sono sei megabyte che non si vedono da nessuna parte.
`);

// ── Che cosa BOCCIA, e che cosa si limita a segnalare ──
// Boccia soltanto le pagine pubbliche che leggono il database senza cache:
// e' una regressione vera, con un rimedio preciso (`lib/server/cached-read.ts`)
// e nessun falso positivo.
//
// L'elenco dei `toDataURL` NON boccia, e la ragione conta: la maggior parte
// sono export e download, che nel database non arrivano mai. Bocciarli
// significherebbe fermare la consegna per codice legittimo — e un cancello che
// suona a vuoto viene disattivato al terzo tentativo, lasciando scoperto anche
// quello che sorvegliava davvero. Restano nel rapporto come cosa da guardare,
// tanto piu' che dal 26/7 il server toglie da se' le immagini dal progetto
// quando lo salva.
const scoperte = senzaCache.filter((p) => p.pubblica);
if (process.argv.includes("--gate") && scoperte.length > 0) {
  console.error(`✗ ${scoperte.length} pagine pubbliche leggono il database senza cache:`);
  for (const p of scoperte) console.error(`  - ${p.nome}`);
  console.error("  Rimedio: avvolgere la lettura in `cachedPublicRead` (lib/server/cached-read.ts).");
  process.exit(1);
}
if (process.argv.includes("--gate")) {
  console.log("✓ nessuna pagina pubblica legge il database senza cache");
}
