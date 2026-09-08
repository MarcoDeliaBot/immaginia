// ─────────────────────────────────────────────────────────────────────────────
// I WARNING DEL BUILD SONO DICHIARATI, O IL BUILD E' ROSSO (1/8, punto 7
// dell'audit: «trasformare il warning `import.meta` in un controllo bloccante
// prima dei futuri aggiornamenti»).
//
// ── COSA SI PUO' DAVVERO CHIUDERE, E COSA NO ──
// Il warning non e' nostro: sta dentro `@huggingface/transformers`, e non c'e'
// niente da correggere nel nostro codice. Prometterne la sparizione sarebbe una
// bugia. Quello che si puo' fare — ed e' il rischio VERO che l'audit descrive —
// e' impedire che **l'insieme dei warning cambi in silenzio** al prossimo
// aggiornamento di Next o di webpack.
//
// ── ⚠️ IL CONTROLLO GUARDA IN DUE DIREZIONI ──
// Un warning NUOVO e' rosso: e' la ragione per cui questo file esiste. Ma anche
// un warning dichiarato che **sparisce** e' rosso, e non e' pedanteria: vuol
// dire che qualcuno l'ha risolto e la riga qui sotto e' diventata una bugia. E'
// la stessa regola della coda canonica (rel. 73): una lista che promette il
// passato smette di essere una lista.
//
// ── PERCHE' ESEGUE LUI IL BUILD ──
// `npm run build` non si tocca: e' il comando che esegue **Vercel**, e
// infilarci un involucro per catturare l'output vorrebbe dire mettere un mio
// script fra il deploy e la produzione. Non vale il rischio per un log. Qui il
// build si lancia e si cattura, e `.next` resta a disposizione dei budget che
// girano subito dopo — quindi la corsa complessiva non ne fa uno in piu'.
// ─────────────────────────────────────────────────────────────────────────────
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import os from "node:os";

// ── VOCE 195, LA SECONDA CAUSA: il tetto dell'heap (incarico 34) ──
// Il build chiede ~3 GiB di picco (indagine 195 §1c) ma il tetto DI DEFAULT
// dell'heap di node dipende dalla macchina: dove è più piccolo del picco, la
// build muore con «exit 134 · JavaScript heap out of memory» e chi legge
// crede a un rosso di codice che non esiste. Il tetto lo dichiara QUI, in un
// punto solo — questo è il posto legittimo dove la build viene lanciata e
// catturata (vedi il perché qui sotto: `npm run build` resta a Vercel, il
// giudice lo pretende). 8192 come l'heap del typecheck (regola comune 3):
// margine sul picco misurato, non una stretta.
// ⚠️ Non è la cura della PRIMA causa (la swap satura, 11 crolli su 12
// nell'indagine): quella è di sistema — svuotare/allargare la swap,
// vm.swappiness — serve root ed è decisione di Marco.
// 126: esportato — chi lancia la build (`scripts/build.mjs`) legge il numero
// da QUI. Due tetti che un giorno divergono sono due numeri che non significano
// niente.
export const TETTO_HEAP_BUILD_MB = 6144;

// ── I WARNING CHE SAPPIAMO DI AVERE ──
// Uno solo, e con scritto perche' non si chiude: `motivo` risponde alla domanda
// che verrebbe a chiunque legga («e allora perche' non lo sistemate?»).
const DICHIARATI = [
  {
    nome: "import.meta in @huggingface/transformers",
    // La riga com'e' stampata da webpack, accorciata al pezzo stabile: la parte
    // fra parentesi cambia formulazione fra le versioni, il resto no.
    impronta: "Accessing import.meta directly is unsupported",
    pacchetto: "@huggingface/transformers",
    motivo:
      "e' dentro la libreria, non nel nostro codice: `transformers.web.js` accede a " +
      "`import.meta` in un modo che webpack non sa analizzare. Arriva da " +
      "`speech-engine.ts` (i sottotitoli automatici) e non c'e' niente da " +
      "correggere da questa parte. Si chiudera' quando la libreria cambiera' quel " +
      "punto — e quel giorno questo controllo diventera' rosso, che e' il modo " +
      "giusto di accorgersene.",
  },
];

const npm = process.platform === "win32" ? "npm.cmd" : "npm";

const build = () =>
  new Promise((risolvi) => {
    let uscita = "";
    const figlio = spawn(npm, ["run", "build:tetto"], {
      shell: process.platform === "win32",
      env: {
        ...process.env,
        // il tetto dell'heap viaggia coi NODE_OPTIONS del figlio: i worker che
        // next lancia da sé lo ereditano, e qui è l'unico punto in cui è scritto
        NODE_OPTIONS: [
          process.env.NODE_OPTIONS,
          `--max-old-space-size=${TETTO_HEAP_BUILD_MB}`,
        ]
          .filter(Boolean)
          .join(" "),
      },
    });
    // Si stampa MENTRE si cattura: un build che sembra fermo per quattro minuti
    // e' il modo piu' veloce per far premere Ctrl-C a chi guarda.
    const raccogli = (pezzo) => {
      const testo = String(pezzo);
      uscita += testo;
      process.stdout.write(testo);
    };
    figlio.stdout.on("data", raccogli);
    figlio.stderr.on("data", raccogli);
    figlio.on("close", (codice, segnale) => risolvi({ codice, segnale, uscita }));
  });

// ── IL CROLLO DA MACCHINA SI RACCONTA, E SI RIPROVA UNA VOLTA (26/8) ─────────
// Alle 13:22 del 26/8 il build e' morto cosi':
//     Next.js build worker exited with code: null and signal: SIGSEGV
// e la riga qui sotto parlava di warning, come se il codice fosse rosso. Sulla
// macchina: RAM disponibile 10 GB su 14, ma swap 4,0 su 4,0 — 31 MB liberi. La
// stessa build era passata alle 12:08 ed e' ripassata alle 13:28: e' un crollo
// da carico, non un difetto del codice, e chi legge deve saperlo SUBITO, con i
// numeri della memoria di quel momento. La procedura lo sapeva gia' («139 =
// segfault da carico, si rifa'»): adesso lo sa anche questo copione, che il
// giro lo rifa' da solo — UNA volta, dichiarata in chiaro nel log. Un crollo
// sistematico resta rosso, con uscita 139: e' il numero che i livelli sopra
// (publish-run-report) classificano gia' come «macchina» e non come prova
// rossa. Il retry NON tocca i fallimenti normali del build: nascondere un
// rosso vero dietro un secondo giro sarebbe l'opposto di quello che serve.
//
// ── VOCE 195: IL CROLLO DA HEAP ESAURITO E' LA SECONDA SPECIE (incarico 34) ──
//     exit 134 · FatalProcessOutOfMemory / «Ineffective mark-compacts near
//     heap limit Allocation failed - JavaScript heap out of memory»
// E' la firma del TETTO DELL'HEAP, non del segfault: riprodotta a comando
// (incarico 48: heap 512 e 768 MB → 134/134 a swap ferma al 26%). Stessa
// famiglia «macchina, non codice»: stesso racconto, stessa una-volta-sola di
// retry, uscita vera conservata (134) perché i livelli sopra la classifichino.
export const firmaOom = (uscita) =>
  /heap out of memory|Ineffective mark-compacts|FatalProcessOutOfMemory/i.test(uscita);

const eCrolloMacchina = ({ codice, segnale, uscita }) =>
  segnale === "SIGSEGV" ||
  codice === 139 ||
  uscita.includes("SIGSEGV") ||
  codice === 134 ||
  firmaOom(uscita);

const fotografiaMemoria = () => {
  try {
    // RAM da node (uguale su Linux e Windows); la swap resta /proc, dove c'è
    const giga = (n) => `${(n / 1024 / 1024 / 1024).toFixed(1)} GB`;
    let foto = `RAM disponibile ${giga(os.freemem())} su ${giga(os.totalmem())}`;
    try {
      const meminfo = readFileSync("/proc/meminfo", "utf8");
      const g = (nome) => {
        const m = meminfo.match(new RegExp(`^${nome}:\\s+(\\d+) kB`, "m"));
        return m ? `${(Number(m[1]) / 1024 / 1024).toFixed(1)} GB` : "?";
      };
      foto += `, swap libera ${g("SwapFree")} su ${g("SwapTotal")}`;
    } catch {
      // niente /proc (Windows): il pagefile si campiona a parte (tmp/memoria.ps1)
    }
    return foto;
  } catch {
    return "memoria non leggibile";
  }
};

const raccontaCrollo = ({ uscita }) => {
  if (firmaOom(uscita)) {
    console.error(
      "\n⚠ IL BUILD È CADUTO PER MEMORIA: heap di Node esaurito — NON è un errore del codice.",
    );
    console.error(
      `  Il tetto dell'heap della build è dichiarato in UN punto solo: TETTO_HEAP_BUILD_MB = ${TETTO_HEAP_BUILD_MB} in scripts/check-build-warnings.mjs — alzalo lì e rilancia.`,
    );
    console.error(
      "  (${TETTO_HEAP_BUILD_MB} MB sono margine sul picco misurato ~3 GiB: alzare il tetto non è allentare un cancello — indagine 195 §1c.)",
    );
    console.error(
      "  Se cade ancora col tetto alto, la causa candidata è l'altra della voce 195: la swap satura —",
      "rimedio di sistema (svuotare/allargare la swap, vm.swappiness): decisione di Marco, serve root.",
    );
  } else {
    console.error(
      "\n⚠ IL BUILD E' MORTO PER SIGSEGV: crollo da macchina, NON un rosso del codice.",
    );
  }
  console.error(`  In questo istante: ${fotografiaMemoria()}.`);
};

// ── 126: il GUARD ───────────────────────────────────────────────────────────
// Questo file è script (npm run test:warnings) E modulo (build.mjs importa il
// tetto e la firma). Importato, tutto il corpo qui sotto NON deve partire:
// sennò importare il tetto lancerebbe una build — una moneta in aria dentro
// l'import. Il corpo non cambia una riga: sta in main(), e main() parte solo
// da esecuzione diretta.
const main = async () => {
let esito = await build();
if (esito.codice !== 0 && eCrolloMacchina(esito)) {
  raccontaCrollo(esito);
  console.error(
    "  Si rifa' il giro UNA volta, adesso e in chiaro. Se ricrolla, resta rosso macchina.",
  );
  console.error("\n↻ secondo tentativo di build, dopo il crollo da macchina");
  esito = await build();
  if (esito.codice !== 0 && eCrolloMacchina(esito)) {
    raccontaCrollo(esito);
    console.error(
      `  Crollato anche il secondo giro: non e' il codice, e' la macchina. Uscita ${esito.codice ?? 139}.`,
    );
    process.exit(esito.codice ?? 139);
  }
}

const { codice, segnale, uscita } = esito;

// ⚠️ INCARICO 59: la FIRMA decide, non il codice d'uscita. Il master di `next`
// può uscire **0** quando è il worker a morire (voce 195, 1/9): a quel punto le
// stringhe qui sotto sarebbero state DUE BUGIE («il warning è sparito, togli la
// sua riga» + «svuota DICHIARATI») su un build mai finito.
const firmaMorte =
  /heap out of memory|Reached heap limit|Ineffective mark-compacts|FatalProcessOutOfMemory/.test(uscita) ||
  segnale === "SIGSEGV" ||
  codice === 139;
const completato = uscita.includes("Compiled successfully") || uscita.includes("Compiled with warnings");
if (firmaMorte || (codice === 0 && !completato)) {
  const causa = firmaMorte
    ? "è morto di memoria (firma: heap limit / FatalProcessOutOfMemory)"
    : "è uscito 0 SENZA aver stampato il completamento: il worker è morto prima";
  console.error(
    `\n⚠️ NON è un verdetto sui warning: il build ${causa}. ` +
      "DICHIARATI descrive un build VIVO e non si tocca.",
  );
  console.error(`  In questo istante: ${fotografiaMemoria()}.`);
  process.exit(134);
}
if (codice !== 0) {
  console.error("\n✗ il build e' fallito: i warning si guardano dopo, non prima.");
  process.exit(codice ?? 1);
}

console.log("\n──────── warning del build ────────");

const fallite = [];
let totale = 0;
const check = (condizione, messaggio) => {
  totale += 1;
  console.log(condizione ? "  OK" : "  FAIL", messaggio);
  if (!condizione) fallite.push(messaggio);
};

// ── 1) Ogni warning dichiarato c'e' ancora ──
// Se sparisce, la riga qui sopra e' diventata una bugia e va tolta.
for (const voce of DICHIARATI) {
  check(
    uscita.includes(voce.impronta),
    `«${voce.nome}» c'e' ancora — se e' sparito, togli la sua riga da DICHIARATI`,
  );
}

// ── 2) Non ce ne sono di nuovi ──
// Si isola il blocco fra «Compiled with warnings» e la riga successiva del
// build, e si contano le righe che NON appartengono a un warning dichiarato.
// Le righe della «Import trace» si saltano: dicono da dove arriva il warning,
// non ne sono uno nuovo.
const inizio = uscita.indexOf("Compiled with warnings");
if (inizio === -1) {
  check(
    DICHIARATI.length === 0,
    "il build non stampa piu' nessun warning: se e' cosi', svuota DICHIARATI",
  );
} else {
  const blocco = uscita.slice(inizio, inizio + 8_000);
  const fine = blocco.search(/\n\s{3}(Linting|Collecting|Creating|Generating)/);
  const soloWarning = fine > 0 ? blocco.slice(0, fine) : blocco;

  const impronte = DICHIARATI.map((v) => v.impronta);
  const sconosciute = soloWarning
    .split("\n")
    .map((r) => r.trim())
    .filter(Boolean)
    // ⚠️ ANCHE `../`, E NON E' UN ALLARGAMENTO DELLA MAGLIA (10/8, misurato).
    // Le righe che cominciano con un percorso dicono DOVE sta il warning, non
    // ne sono uno nuovo: si saltano da sempre. Ma su un worktree di git
    // `node_modules` e' una giunzione verso l'altro clone, quindi webpack
    // stampa `../immaginia/node_modules/...` invece di `./node_modules/...` —
    // e il cancello dichiarava «un warning nuovo» leggendo il percorso dello
    // stesso warning gia' dichiarato. Su GitHub il checkout ha le sue
    // dipendenze e il path resta `./`, quindi il rosso si vedeva **solo sulla
    // macchina di chi lavora**: una prova verde in CI e rossa qui e' peggio di
    // una rossa in tutti e due i posti, perche' fa cercare un difetto nel
    // codice appena scritto. Il messaggio vero di un warning non comincia mai
    // con un percorso, quindi la maglia non si allarga.
    .filter((r) => !r.startsWith("./") && !r.startsWith("../") && !r.startsWith("Import trace"))
    .filter((r) => !r.startsWith("Compiled with warnings"))
    .filter((r) => !impronte.some((i) => r.includes(i)));

  check(
    sconosciute.length === 0,
    `nessun warning nuovo (${sconosciute.slice(0, 3).join(" · ") || "nessuno"})`,
  );
};

if (fallite.length) {
  console.error(`\n✗ warning del build: ${totale - fallite.length}/${totale}`);
  console.error(fallite.map((f) => `- ${f}`).join("\n"));
  console.error(
    "\nUn warning nuovo NON si aggiunge a DICHIARATI senza averlo capito:\n" +
      "quella lista serve a distinguere «lo sappiamo e sappiamo perche'» da\n" +
      "«e' comparso e nessuno l'ha guardato».",
  );
  process.exit(1);
}

console.log(`\n✓ warning del build: ${totale}/${totale} — nessuno nuovo, nessuno sparito`);
for (const voce of DICHIARATI) {
  console.log(`  · ${voce.nome}: ${voce.motivo.slice(0, 90)}…`);
}

};

// ── il guard, in fondo: solo l'esecuzione diretta accende lo script ──
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
} else {
  console.log("· check-build-warnings importato per il tetto esportato: la build non parte da qui.");
}
