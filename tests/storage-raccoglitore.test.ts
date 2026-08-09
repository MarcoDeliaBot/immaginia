import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  CONTROLLI_PRIMA_DI_ARRENDERSI,
  MASSIME_PER_CORSA,
  esitoDalFallimento,
  quandoRiguardare,
  quanteNeGuardo,
  tettoClassB,
} from "../src/features/storage/prenotazione-logica";

// ─────────────────────────────────────────────────────────────────────────────
// IL RACCOGLITORE E L'ELENCO PAGINATO (8/8)
//
// ⚠️ Come per il tetto, queste prove NON toccano il database: su questa macchina
// non c'e'. Le decisioni pure si provano davvero; per le altre si legge il
// SORGENTE e si verifica che certe cose ci siano e certe altre no. Una prova
// che legge il sorgente e' debole e va detto — ma «il raccoglitore non chiama
// mai `delete`» e' un'affermazione sul codice, e sul codice si puo' controllare.
// ─────────────────────────────────────────────────────────────────────────────

const leggi = (percorso: string) =>
  readFileSync(new URL(percorso, import.meta.url), "utf8");

const RACCOGLITORE = leggi("../src/lib/server/storage-raccoglitore.ts");
const PROVIDER = leggi("../src/lib/storage/s3-provider.ts");
const CRON = leggi("../src/app/api/cron/storage/route.ts");
const MIGRAZIONI = leggi("../src/lib/server/admin-migrations.ts");
const GUARDIA = leggi("../src/lib/server/storage-guard.ts");

/** Il sorgente senza commenti: un commento che spiega non e' codice che fa. */
const senzaCommenti = (s: string) =>
  s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const CODICE_RACCOGLITORE = senzaCommenti(RACCOGLITORE);

// ── QUANDO RIGUARDARE ──────────────────────────────────────────────────────

test("l'attesa raddoppia a ogni controllo fallito", () => {
  const zero = new Date("2026-08-08T00:00:00Z");
  const minuti = (n: number) => {
    const d = quandoRiguardare(n, zero);
    assert.ok(d, `il controllo ${n} doveva produrre una data`);
    return (d.getTime() - zero.getTime()) / 60_000;
  };
  assert.equal(minuti(0), 15);
  assert.equal(minuti(1), 30);
  assert.equal(minuti(2), 60);
  assert.equal(minuti(3), 120);
});

test("l'attesa si ferma a un giorno, non cresce all'infinito", () => {
  const zero = new Date("2026-08-08T00:00:00Z");
  for (let n = 0; n < CONTROLLI_PRIMA_DI_ARRENDERSI; n += 1) {
    const d = quandoRiguardare(n, zero);
    assert.ok(d && (d.getTime() - zero.getTime()) / 60_000 <= 24 * 60,
      `il controllo ${n} rimanda di piu' di un giorno`);
  }
});

test("dopo troppi controlli non si riguarda PIU' in automatico", () => {
  // ⚠️ E' cio' che impedisce di pagare una HEAD in eterno per una prenotazione
  // indecidibile: gli oggetti caricati prima dell'8/8 non hanno lo sha256 nei
  // metadati, quindi il verdetto sara' «non decidibile» per sempre.
  assert.equal(quandoRiguardare(CONTROLLI_PRIMA_DI_ARRENDERSI, new Date()), null);
  assert.equal(quandoRiguardare(CONTROLLI_PRIMA_DI_ARRENDERSI + 5, new Date()), null);
});

// ── QUANTO PUO' SPENDERE ───────────────────────────────────────────────────

test("una corsa non guarda mai piu' del suo tetto", () => {
  assert.equal(
    quanteNeGuardo({ classBUsate: 0, massimoPerCorsa: 200, candidate: 5000 }),
    200,
  );
});

test("con la riserva Class B finita non guarda NIENTE", () => {
  // ⚠️ Il raccoglitore spende dalla riserva di sistema: se e' esaurita si ferma,
  // invece di sfondare il tetto per «sistemare» qualcosa.
  assert.equal(
    quanteNeGuardo({
      classBUsate: tettoClassB("sistema"),
      massimoPerCorsa: 200,
      candidate: 100,
    }),
    0,
  );
});

test("il conto non diventa mai negativo", () => {
  assert.equal(
    quanteNeGuardo({
      classBUsate: tettoClassB("sistema") + 10_000,
      massimoPerCorsa: 200,
      candidate: 100,
    }),
    0,
  );
});

// ── QUELLO CHE IL RACCOGLITORE NON FA ──────────────────────────────────────

test("il raccoglitore non cancella NIENTE da R2", () => {
  // La cancellazione su R2 e' rimandata per decisione di Marco. Qui non c'e'.
  assert.doesNotMatch(CODICE_RACCOGLITORE, /\.delete\s*\(/,
    "il raccoglitore contiene una cancellazione");
});

test("il raccoglitore non spende NEMMENO UNA operazione Class A", () => {
  // ⚠️ Class A e' la classe scarsa: 1 milione contro 10. Un elenco costerebbe
  // Class A, una HEAD costa Class B. Il raccoglitore usa solo HEAD.
  assert.doesNotMatch(CODICE_RACCOGLITORE, /\.elenca\s*\(|\.list\s*\(|\.put\s*\(/,
    "il raccoglitore usa un'operazione Class A");
  assert.match(CODICE_RACCOGLITORE, /storage\.head\(/,
    "il raccoglitore non usa la HEAD");
});

test("annulla() si raggiunge SOLO quando la richiesta non e' mai partita", () => {
  // ⚠️ E' l'unica liberazione automatica di byte del sistema, e la sua unica
  // giustificazione e' `inviata_il IS NULL` — un dato scritto nel NOSTRO
  // database prima di ogni chiamata di rete, non un'osservazione su R2.
  const i = CODICE_RACCOGLITORE.indexOf("annulla(");
  assert.ok(i > 0, "annulla non viene mai chiamata");
  const prima = CODICE_RACCOGLITORE.slice(Math.max(0, i - 400), i);
  assert.match(prima, /inviataIl === null/,
    "annulla non e' protetta dalla condizione 'mai inviata'");
});

test("nessun verdetto su R2 puo' produrre un annullamento", () => {
  // Il verdetto arriva da `verdettoRaccoglitore`, che non ha una via verso
  // l'annullamento (provato in storage-tetto.test.ts). Qui si controlla che il
  // raccoglitore non ne aggiunga una per conto suo.
  const dopoVerdetto = CODICE_RACCOGLITORE.slice(CODICE_RACCOGLITORE.indexOf("const v = verdetto"));
  assert.doesNotMatch(dopoVerdetto, /annulla\(/,
    "c'e' un annullamento dopo aver guardato R2");
});

test("un guasto di rete NON diventa un verdetto", () => {
  // «Non lo so» non e' «non c'e'»: il catch deve solo marcare R2 irraggiungibile.
  assert.match(CODICE_RACCOGLITORE, /catch\s*\{\s*raggiungibile = false;/);
});

// ── DUE CORSE INSIEME ──────────────────────────────────────────────────────

test("il posto della corsa NON si prende con un WHERE NOT EXISTS", () => {
  // ⚠️ `INSERT … WHERE NOT EXISTS` non e' atomico sotto l'isolamento normale di
  // PostgreSQL: due corse guardano entrambe prima che l'altra scriva e passano
  // tutte e due. E' lo stesso difetto che aveva gia' fatto respingere un
  // disegno delle prenotazioni.
  assert.doesNotMatch(CODICE_RACCOGLITORE, /NOT EXISTS/i,
    "il posto si prende con un controllo non atomico");
});

test("l'unicita' della corsa la garantisce un indice del database", () => {
  assert.match(MIGRAZIONI, /CREATE UNIQUE INDEX IF NOT EXISTS "una_sola_raccolta_viva"/);
  assert.match(MIGRAZIONI, /WHERE "finita_il" IS NULL/);
});

test("una corsa morta non blocca per sempre quelle dopo", () => {
  assert.match(CODICE_RACCOGLITORE, /esito" = 'interrotta'/,
    "manca lo sblocco delle corse morte");
});

test("il posto si chiude SEMPRE, anche se la corsa esplode", () => {
  assert.match(CODICE_RACCOGLITORE, /finally\s*\{[\s\S]{0,200}chiudiIlPosto/);
});

// ── LA CODA NON SI AFFAMA ──────────────────────────────────────────────────

test("le indecidibili escono dalla coda invece di occuparla per sempre", () => {
  // Senza questo filtro le piu' vecchie — che sono anche le indecidibili —
  // riempirebbero tutti i posti a ogni corsa, e una prenotazione nuova non
  // verrebbe guardata mai.
  assert.match(CODICE_RACCOGLITORE, /"controlli" < \$\{CONTROLLI_PRIMA_DI_ARRENDERSI\}/);
  assert.match(CODICE_RACCOGLITORE, /ORDER BY "riguarda_dopo" ASC NULLS FIRST/);
});

test("una prenotazione appena nata viene guardata (riguarda_dopo NULL)", () => {
  // ⚠️ `prenota()` non scrive `riguarda_dopo`, quindi nasce NULL. Se la query
  // pretendesse un valore NON nullo, il raccoglitore non vedrebbe MAI una riga
  // nuova — e sarebbe verde lo stesso.
  assert.match(CODICE_RACCOGLITORE, /"riguarda_dopo" IS NULL OR "riguarda_dopo" <= now\(\)/);
});

// ── LA SERRATURA DELLA ROTTA ───────────────────────────────────────────────

test("senza CRON_SECRET la corsa NON parte", () => {
  assert.match(CRON, /if \(!atteso\)/);
  assert.match(CRON, /status: 503/);
});

test("il confronto della chiave e' a tempo costante", () => {
  assert.match(CRON, /timingSafeEqual/);
  assert.match(CRON, /x\.length === y\.length/,
    "timingSafeEqual lancia su lunghezze diverse: la lunghezza va confrontata prima");
});

test("la cadenza e' giornaliera: il piano Hobby rifiuta il deploy se e' piu' fitta", () => {
  const vercel = JSON.parse(leggi("../vercel.json")) as {
    crons: { path: string; schedule: string }[];
  };
  const nostro = vercel.crons.find((c) => c.path === "/api/cron/storage");
  assert.ok(nostro, "il lavoro pianificato non e' registrato");
  // Un'espressione con `*/n` o con `*` nell'ora gira piu' di una volta al
  // giorno, e su Hobby fa fallire il deploy.
  const [minuto, ora] = nostro.schedule.split(" ");
  assert.doesNotMatch(minuto, /[*/,-]/, "il minuto non e' fisso");
  assert.doesNotMatch(ora, /[*/,-]/, "l'ora non e' fissa: girerebbe piu' volte al giorno");
});

// ── L'ELENCO PAGINATO ──────────────────────────────────────────────────────

test("elenca() NON inghiotte gli errori: chi riconcilia deve saperlo", () => {
  // ⚠️ E' la differenza che conta. `list()` risponde «elenco vuoto» sia quando
  // il bucket e' vuoto sia quando e' irraggiungibile: chi conta gli orfani
  // leggerebbe un guasto di rete come «non c'e' niente».
  const corpo = PROVIDER.slice(
    PROVIDER.indexOf("async elenca("),
    PROVIDER.indexOf("async list("),
  );
  assert.ok(corpo.length > 100, "elenca() non trovata");
  assert.doesNotMatch(senzaCommenti(corpo), /catch/,
    "elenca() nasconde gli errori");
});

test("il segnalibro si prende solo se R2 dice che l'elenco e' troncato", () => {
  // Fidarsi del solo token porterebbe a rigirare all'infinito sull'ultima pagina.
  assert.match(PROVIDER, /res\?\.IsTruncated \? \(res\.NextContinuationToken \?\? null\) : null/);
});

test("list() resta indulgente, ed e' scritto perche'", () => {
  const corpo = PROVIDER.slice(PROVIDER.indexOf("async list("));
  assert.match(corpo.slice(0, 400), /catch \{\s*return \[\];/);
});

test("elencaTutto dichiara se e' arrivato in fondo", () => {
  // ⚠️ Un elenco parziale scambiato per completo dichiara orfani migliaia di
  // oggetti veri. Il campo `completo` esiste per impedirlo.
  assert.match(PROVIDER, /completo: proseguiDa === null/);
  assert.match(PROVIDER, /massimePagine/);
});

// ── I DUE DIFETTI TROVATI DALLA CONTRO-VERIFICA ────────────────────────────

test("lo storage assente si scopre PRIMA di prenotare", () => {
  // ⚠️ `inviata = true` viene assegnata una riga prima del `put()`: senza questo
  // controllo, un guasto dimostrabilmente precedente all'invio finiva a
  // `esitoDalFallimento({inviata: true})`, che risponde «ambiguo» senza guardare
  // l'errore — e `annulla()` non era raggiungibile dal prodotto.
  // ⚠️ Dal 9/8 la porta chiama `prenotaOppureRiusa`, che riusa la prenotazione
  // gia' viva invece di sbatterci contro l'indice unico. L'invariante provata
  // qui non cambia — solo il nome di chi la esegue.
  const i = GUARDIA.indexOf("isConfigured()");
  const j = GUARDIA.indexOf("await prenotaOppureRiusa({");
  assert.ok(i > 0 && j > 0 && i < j,
    "il controllo sullo storage non precede la prenotazione");
});

test("il riconoscitore combacia col messaggio VERO del provider nullo", () => {
  // Il messaggio e' «Storage **oggetti** non configurato»: il confronto piu'
  // lungo non combaciava con niente.
  const indice = leggi("../src/lib/storage/index.ts");
  const messaggio = /Storage oggetti non configurato/.test(indice)
    ? "Storage oggetti non configurato: impostare le env STORAGE_*"
    : "";
  assert.ok(messaggio, "il messaggio del provider nullo e' cambiato: aggiorna questa prova");
  assert.equal(
    esitoDalFallimento({ inviata: false, errore: new Error(messaggio) }),
    "annullato",
    "un guasto certo PRIMA dell'invio deve poter annullare",
  );
});

test("il tetto per corsa esiste e non e' assurdo", () => {
  assert.ok(MASSIME_PER_CORSA > 0 && MASSIME_PER_CORSA <= 1000);
});
