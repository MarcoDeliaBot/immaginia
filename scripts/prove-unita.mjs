// ─────────────────────────────────────────────────────────────────────────────
// LE PROVE DI UNITÀ, CON LA GUARDIA CHE SEPARA UNA PROVA ROSSA DA UN PROCESSO
// UCCISO (voce 194 — 20/8/2026).
//
//   node scripts/prove-unita.mjs
//
// ── PERCHÉ ESISTE ──
// `node --test` lancia un processo figlio per ogni file di prova. Se quel
// processo viene ucciso da un segnale, il TAP scrive:
//
//     not ok 235 - tests/planner.test.ts
//       exitCode: ~
//       signal: 'SIGSEGV'
//
// che per chi guarda il verde e il rosso è indistinguibile da «la prova planner
// è rossa». Ma non è la stessa cosa: nessuna verifica ha fallito, è morta la
// macchina virtuale sotto ai piedi della prova. Nei cinque casi registrati il
// 20 agosto la vittima era ogni volta un file diverso e ogni volta innocente:
// separa-oggetti, video-i18n-avvisi, quest-v2, planner, planner-server-export.
//
// I due core dump conservati in /var/crash su questo computer (17 e 19 agosto)
// dicono dove muore davvero: dentro i thread di raccolta rifiuti di V8
// — `ConcurrentMarking::RunMajor` e `ScavengerCollector::JobTask`, chiamati da
// `node::PlatformWorkerThread`. Nella pila non c'è una riga nostra. E i due
// dump non vengono nemmeno dalle prove: vengono da `next build`.
//
// ── COSA FA ──
// 1. Lancia la suite come prima.
// 2. Se cade qualcosa, separa le due specie: verifica fallita ≠ processo ucciso.
// 3. Se c'è anche una sola verifica fallita → rosso, e NON riprova niente.
// 4. Se sono soltanto processi uccisi → scrive nel registro dei crolli e ripete
//    SOLO quei file, UNA volta, in fila.
// 5. Ripetizione verde → verde, ma con un avviso che non si può non vedere.
//    Ripetizione rossa → rosso.
//
// ⚠️ È UNA GUARDIA, NON UNA CURA. Il difetto di V8 resta, e resta aperto.
// ⚠️ NON riprova MAI una prova rossa: sarebbe un modo elegante di nascondere i
//    difetti intermittenti del prodotto, cioè l'opposto di quello che serve.
// ⚠️ La ripetizione è UNA sola e solo sui file uccisi: se il crollo fosse
//    sistematico, resta rosso.
//
// Controllo positivo: `tests/guardia-crolli.test.ts` — tre casi finti, fra cui
// una prova rossa che NON deve essere ripetuta e un processo che muore sempre,
// che deve restare rosso.
// ─────────────────────────────────────────────────────────────────────────────
import { spawn } from "node:child_process";
import { appendFileSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { homedir, hostname } from "node:os";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const QUI = dirname(fileURLToPath(import.meta.url));
const RADICE = join(QUI, "..");

const CONCORRENZA = process.env.IMMAGINIA_PROVE_CONCORRENZA ?? "4";
const CARTELLA = process.env.IMMAGINIA_PROVE_CARTELLA ?? "tests";

const percorsoRegistro = () =>
  process.env.IMMAGINIA_REGISTRO_CROLLI ??
  join(
    process.env.XDG_STATE_HOME ?? join(homedir(), ".local", "state"),
    "immaginia",
    "crolli.log",
  );

const elencaProve = () => {
  const base = resolve(RADICE, CARTELLA);
  const prefisso = isAbsolute(CARTELLA) ? base : CARTELLA;
  return readdirSync(base)
    .filter((nome) => nome.endsWith(".test.ts"))
    .sort()
    .map((nome) => join(prefisso, nome));
};

// ⚠️ WINDOWS (30/8): `tsx.cmd` via `shell: true` esplode sul limite di
// cmd.exe (8191 caratteri) appena l'elenco delle prove cresce un po' —
// «La riga di comando è troppo lunga», la suite esce senza nemmeno una voce
// «not ok» da leggere, e il rosso non dice il motivo. La via che non ha il
// limite: si salta il .cmd e si passa da `node tsx/dist/cli.mjs`, senza
// shell — CreateProcess regge righe molto più lunghe di cmd.exe.
// ⚠️ E il rapporto va CHIESTO in TAP: con l'output non interattivo node 24
// preferisce il formato «spec», e il parser qui sotto legge righe «not ok» —
// la suite era uscita 1 «senza nessuna voce not ok» anche quando cadeva.
const tsx =
  process.platform === "win32"
    ? process.execPath
    : join(RADICE, "node_modules", ".bin", "tsx");
const tsxArgs =
  process.platform === "win32"
    ? [join(RADICE, "node_modules", "tsx", "dist", "cli.mjs")]
    : [];

// ⚠️ MISURATO IL 20/8, E VALE LA PENA SCRIVERLO. Se nell'ambiente resta la
// variabile `NODE_TEST_CONTEXT` — ci finisce ogni volta che questo copione viene
// lanciato da dentro una prova — `node --test` stampa
//     Warning: node:test run() is being called recursively within a test file.
//     skipping running files.
// ed esce con codice 0 SENZA AVER ESEGUITO NIENTE. Una guardia che eredita quella
// variabile diventa un timbro verde automatico: il caso peggiore possibile.
// Qui viene tolta a mano, e `tests/guardia-crolli.test.ts` la passa apposta.
const ambiente = () => {
  const copia = { ...process.env };
  delete copia.NODE_TEST_CONTEXT;
  return copia;
};

const esegui = (elenco, concorrenza) =>
  new Promise((risolvi) => {
        const figlio = spawn(tsx, [...tsxArgs, "--test", "--test-reporter=tap", `--test-concurrency=${concorrenza}`, ...elenco], {
      cwd: RADICE,
      env: ambiente(),
      stdio: ["inherit", "pipe", "inherit"],
      // Niente `shell: true`: da Node 20.12 `spawn` rifiuta i `.cmd` senza
      // shell, e con `node cli.mjs` la shell non serve più — su nessun SO.
      shell: false,
    });
    let testo = "";
    figlio.stdout.setEncoding("utf8");
    figlio.stdout.on("data", (pezzo) => {
      testo += pezzo;
      process.stdout.write(pezzo);
    });
    figlio.on("error", (errore) => risolvi({ codice: 127, testo, errore: errore.message }));
    figlio.on("close", (codice) => risolvi({ codice, testo }));
  });

// Legge il TAP e separa le due specie. Una voce di primo livello è una riga
// `not ok N - <file>` senza rientro; il blocco rientrato che segue, chiuso da
// `...`, dice se il processo è stato ucciso da un segnale.
const leggiCadute = (testo) => {
  const righe = testo.split("\n");
  const uccisi = [];
  const rosse = [];
  for (let i = 0; i < righe.length; i += 1) {
    const capo = /^not ok \d+ - (.+?)\s*$/.exec(righe[i]);
    if (!capo) continue;
    let segnale = null;
    for (let j = i + 1; j < righe.length; j += 1) {
      if (/^\S/.test(righe[j])) break;
      if (/^\s+\.\.\.\s*$/.test(righe[j])) break;
      const trovato = /^\s+signal:\s*'?(SIG[A-Z0-9]+)'?/.exec(righe[j]);
      if (trovato) {
        segnale = trovato[1];
        break;
      }
    }
    if (segnale) uccisi.push({ file: capo[1], segnale });
    else rosse.push(capo[1]);
  }
  return { uccisi, rosse };
};

// ⚠️ VOCE 285 (incarico 89): IL RIEPILOGO MENTE. `# fail 0` con prove
// cancellate (uccise dal ciclo degli eventi a fine corsa) è il falso verde:
// una prova `cancelled` è una prova MAI ESEGUITA. E il conteggio deve tornare:
// pass + fail + cancelled + skipped + todo === tests, o mancano prove senza
// che nessuna riga lo dica.
const leggiRiassunto = (testo) => {
  const blocchi = [...testo.matchAll(/^# (tests|pass|fail|cancelled|skipped|todo)\s+(\d+)\s*$/gm)];
  if (!blocchi.length) return null;
  const ultimo = new Map();
  for (const b of blocchi) ultimo.set(b[1], Number(b[2]));
  if (!ultimo.has("tests")) return null;
  return {
    tests: ultimo.get("tests"),
    pass: ultimo.get("pass") ?? 0,
    fail: ultimo.get("fail") ?? 0,
    cancelled: ultimo.get("cancelled") ?? 0,
    skipped: ultimo.get("skipped") ?? 0,
    todo: ultimo.get("todo") ?? 0,
  };
};

// I risultati di PRIMO LIVELLO (uno per file lanciato): `ok N - <file>` /
// `not ok N - <file>`. Un file lanciato e assente dal TAP è un processo morto
// prima di dire niente.
const leggiFileRisultati = (testo) => {
  const risultati = new Map();
  for (const m of testo.matchAll(/^(not )?ok \d+ - (\S+)\s*$/gm)) {
    if (!risultati.has(m[2])) risultati.set(m[2], !m[1]);
  }
  return risultati;
};

// ── LA FOTOGRAFIA DELLA MEMORIA (voce 195 — 30/8/2026) ──
// I crolli dal 26/8 in poi sono avvenuti tutti con la swap satura (99,5-100%
// nei file di sar), ma nessuna riga del registro lo diceva: la correlazione
// s'e' dovuta ricostruire a mano, e per i crolli del 17-19/8 non si puo' piu'
// (sysstat tiene 7 giorni). Da oggi ogni riga CROLLO porta i numeri della
// memoria — stessa foto, stesse parole di check-build-warnings.mjs. La foto
// e' scattata alla FINE della corsa, non nell'istante esatto del crollo: per
// il minuto preciso resta sar, che campiona ogni 10.
const fotografiaMemoria = () => {
  try {
    const meminfo = readFileSync("/proc/meminfo", "utf8");
    const giga = (nome) => {
      const m = meminfo.match(new RegExp(`^${nome}:\\s+(\\d+) kB`, "m"));
      return m ? `${(Number(m[1]) / 1024 / 1024).toFixed(1)} GB` : "?";
    };
    return (
      `RAM disponibile ${giga("MemAvailable")} su ${giga("MemTotal")}, ` +
      `swap libera ${giga("SwapFree")} su ${giga("SwapTotal")}`
    );
  } catch {
    return "memoria non leggibile (niente /proc/meminfo)";
  }
};

const scriviRegistro = (riga) => {
  const percorso = percorsoRegistro();
  try {
    mkdirSync(dirname(percorso), { recursive: true });
    appendFileSync(percorso, `${riga}\n`);
    return percorso;
  } catch (errore) {
    console.error(`⚠ registro dei crolli non scritto (${percorso}): ${errore.message}`);
    return null;
  }
};

const prove = elencaProve();
if (prove.length === 0) {
  console.error(`✗ nessun file di prova dentro «${CARTELLA}»`);
  process.exit(2);
}

const primo = await esegui(prove, CONCORRENZA);
// ── IL VERDETTO DI UNA CORSA (voce 285): la firma e il conteggio decidono ──
// Restituisce i motivi per cui la corsa NON è verde. Le «uccisi» da sole sono
// riprova-bili (voce 194); tutto il resto — rosse, cancelled, conteggio che
// non torna, file senza risultato — è rosso qui e subito.
const verdettoCorsa = (corsa, elencoAtteso, ultimoGiro) => {
  const motivi = [];
  const cadute = leggiCadute(corsa.testo);
  if (cadute.rosse.length)
    motivi.push(`prove rosse: ${cadute.rosse.join(", ")}`);
  if (cadute.uccisi.length)
    motivi.push(
      `PROCESSI UCCISI DA UN SEGNALE — non sono prove rosse (voce 194): ` +
        cadute.uccisi.map((u) => `${u.file}:${u.segnale}`).join(", "),
    );
  const riassunto = leggiRiassunto(corsa.testo);
  if (riassunto) {
    if (riassunto.cancelled > 0)
      motivi.push(
        `${riassunto.cancelled} prove CANCELLED dal ciclo degli eventi: mai eseguite, e il riepilogo diceva # fail ${riassunto.fail} (voce 285)`,
      );
    const somma =
      riassunto.pass + riassunto.fail + riassunto.cancelled + riassunto.skipped + riassunto.todo;
    if (somma !== riassunto.tests)
      motivi.push(
        `il conteggio non torna: tests ${riassunto.tests} ≠ ${somma} contati (pass ${riassunto.pass} + fail ${riassunto.fail} + cancelled ${riassunto.cancelled} + skipped ${riassunto.skipped} + todo ${riassunto.todo}) — mancano ${riassunto.tests - somma} prove`,
      );
  } else {
    motivi.push("il TAP non porta nessun riepilogo dei conteggi: la corsa è morta prima di misurare");
  }
  if (ultimoGiro && elencoAtteso) {
    const risultati = leggiFileRisultati(corsa.testo);
    const mancanti = elencoAtteso.filter(
      (f) => !risultati.has(f.replace(/\\/g, "/")) && !risultati.has(f),
    );
    if (mancanti.length)
      motivi.push(`file lanciati senza risultato nel TAP: ${mancanti.join(", ")}`);
  }
  return motivi;
};

// ⚠️ VOCE 285: il codice d'uscita 0 non basta più — si legge il TAP e si
// contano le prove. Le uccisi da sole restano riprova-bili (voce 194); tutto
// il resto (rosse, cancelled, conteggio che non torna, file muto) è rosso.
const motiviPrimo = verdettoCorsa(primo, prove, false);
const riprovaUccisi = motiviPrimo.filter((m) => m.startsWith("PROCESSI UCCISI"));
const motiviDurissimi = motiviPrimo.filter((m) => !m.startsWith("PROCESSI UCCISI"));
if (motiviDurissimi.length) {
  console.error(
    `\n✗ il verde non è tale: ${motiviDurissimi.length} motivi — NON è un problema da riprovare:`,
  );
  for (const m of motiviDurissimi) console.error(`  ✗ ${m}`);
  console.error("  (voce 285: il riepilogo «# fail 0» mentiva; si legge il TAP e si contano)");
  process.exit(1);
}

const { uccisi, rosse } = leggiCadute(primo.testo);
const quando = new Date().toISOString();
const dove = `${hostname()} node ${process.version} concorrenza ${CONCORRENZA} su ${prove.length} file`;

if (uccisi.length > 0) {
  const elenco = uccisi.map((u) => `${u.file}:${u.segnale}`).join(" ");
  scriviRegistro(
    `${quando} CROLLO ${dove} — uccisi: ${elenco} — rosse nella stessa corsa: ${rosse.length} — macchina: ${fotografiaMemoria()}`,
  );
}

if (rosse.length > 0) {
  console.error(`\n✗ ${rosse.length} prove rosse. Non si ripete niente: una prova rossa è una prova rossa.`);
  for (const nome of rosse) console.error(`  ✗ ${nome}`);
  if (uccisi.length > 0) {
    console.error(`⚠ nella stessa corsa ${uccisi.length} processi sono stati anche uccisi (scritti nel registro).`);
  }
  process.exit(primo.codice ?? 1);
}

if (uccisi.length === 0) {
  // Il messaggio si stampa solo se il child è uscito con un codice anomalo:
  // su una corsa VERDE uscire con 0 è il normale buon fine, non un guasto da
  // annunciare (il ✗ su ogni corsa verde insegnava a ignorare il cancello).
  if (primo.codice !== 0) {
    console.error(`\n✗ la suite è uscita con codice ${primo.codice} senza nessuna voce «not ok» da leggere.`);
  }
  process.exit(primo.codice ?? 1);
}

console.error(`\n${"═".repeat(72)}`);
console.error(`⚠ ${uccisi.length} PROCESSI UCCISI DA UN SEGNALE — non sono prove rosse (voce 194)`);
for (const u of uccisi) console.error(`  ☠ ${u.file}  ${u.segnale}`);
console.error(`Ripeto SOLO questi file, UNA volta, in fila.`);
console.error(`${"═".repeat(72)}\n`);

const secondo = await esegui(uccisi.map((u) => u.file), "1");

const motiviSecondo = verdettoCorsa(secondo, null, true);
if (motiviSecondo.length) {
  // La memoria dei crolli si scrive anche qui: la ripetizione rossa è la riga
  // «CROLLO ripetizione ROSSA» che la guardia della voce 194 pretende.
  const dopo = leggiCadute(secondo.testo);
  scriviRegistro(
    `${quando} CROLLO ripetizione ROSSA — uccisi: ${dopo.uccisi.length} rosse: ${dopo.rosse.length} — macchina: ${fotografiaMemoria()}`,
  );
  console.error("\n✗ la ripetizione non è verde:");
  for (const m of motiviSecondo) console.error(`  ✗ ${m}`);
  process.exit(1);
}
if (secondo.codice === 0) {
  const percorso = scriviRegistro(`${quando} CROLLO ripetizione VERDE — ${uccisi.length} file`);
  console.error(`\n${"═".repeat(72)}`);
  console.error(`⚠ LA SUITE È VERDE, MA UN PROCESSO ERA CROLLATO. Non fare finta di niente.`);
  for (const u of uccisi) console.error(`  ☠ ${u.file}  ${u.segnale}  → alla ripetizione è passato`);
  if (percorso) console.error(`Registro dei crolli: ${percorso}`);
  console.error(`Voce 194 della ROADMAP: il difetto è di V8, non delle prove, ed è aperto.`);
  console.error(`${"═".repeat(72)}\n`);
  process.exit(0);
}

const dopo = leggiCadute(secondo.testo);
scriviRegistro(
  `${quando} CROLLO ripetizione ROSSA — uccisi: ${dopo.uccisi.length} rosse: ${dopo.rosse.length} — macchina: ${fotografiaMemoria()}`,
);
console.error(`\n✗ la ripetizione è caduta di nuovo: questo non è un crollo di passaggio.`);
process.exit(secondo.codice ?? 1);
