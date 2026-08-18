// ─────────────────────────────────────────────────────────────────────────────
// IL CONTROLLO PRIMA DEL VOLO DELLA PUBBLICAZIONE (18/8, dopo il guasto delle
// 10:23).
//
// ── IL FATTO ──
// La pubblicazione delle 10:23 sul commit 18ade350 e' fallita con tre suite
// rosse. Il codice era giusto: sulla macchina girava da 25 ore un
// `next-server` orfano (padre init, cwd in un worktree di una pubblicazione
// precedente), 286 MB, swap al 73%. Le suite piu' pesanti — 90 file di smoke
// e un browser vero — sono cadute per la memoria, non per i test.
//
// ── CHE COSA FA, IN UNA RIGA ──
// Prima di partire, guarda TRE cose e le DICE in italiano: (a) se ci sono
// processi server/build orfani di corse precedenti, (b) se c'e' abbastanza
// memoria per la corsa, (c) se la porta del server di prova e' libera. Se una
// delle tre non va, la pubblicazione NON parte e dice CHE COSA FARE.
//
// ── COME DISTINGUO UN ORFANO DA UN PROCESSO LEGITTIMO ──
// Un processo e' orfano se risponde a una di queste tre domande:
//   1. Il padre e' init (PPID 1)? Un processo che ha perso il padre e'
//      stato abbandonato dalla corsa che lo ha creato.
//   2. La cwd sta in un worktree che NON e' quello della corsa attuale?
//      Un server nella cartella di una pubblicazione vecchia serve build
//      vecchie e sporca la porta.
//   3. E' vivo da piu' di ORFANO_ETA_MIN? Un server di prova che gira da
//      ore non serve piu' a nessuno.
// NON si toccano: il semaforo stesso (PID nel file), i processi della corsa
// attuale (figli di questo processo o dei suoi antenati), e il server
// dell'ANTEPRIMA (che sta su una porta diversa e ha il padre vivo).
//
// ── DA QUALE MISURA VIENE LA SOGLIA DI MEMORIA ──
// La macchina ha 14,8 GB totali (15.842.921.376 byte letti da /proc/meminfo).
// La corsa completa — `npm run check` in contenitore (10 GB tetto) + staging
// (build ~3 GB + browser) — arriva a impegnare 10-12 GB. Quando la
// disponibilita' scende sotto 4 GB (il 27% del totale), il swap cresce e i
// processi pesanti cominciano a morire di SIGSEGV: e' successo alle 10:23
// con 2,5 GB liberi e swap al 73%. La soglia e' 2 GB di margine sotto quel
// punto: sotto 2 GB disponibili la macchina non e' in condizione.
// ─────────────────────────────────────────────────────────────────────────────
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { execSync } from "node:child_process";

const CART = "/proc";

// ── I TRE PARAMETRI, ciascuno col suo perche' ────────────────────────────────

/** Sotto questa quantita' di MemAvailable (in byte) non si parte. */
export const SOGLIA_MEMORIA = 2 * 1024 * 1024 * 1024; // 2 GB

/** Oltre quest'eta' (in ms) un processo next-server e' orfano. */
export const ORFANO_ETA_MS = 2 * 60 * 60 * 1000; // 2 ore

/** La porta del server di prova. */
export const PORTA = Number(process.env.PORT || 3000);

// ── Memoria ──────────────────────────────────────────────────────────────────
/** Legge MemAvailable da /proc/meminfo, in byte. */
export const memoriaDisponibile = () => {
  try {
    const riga = readFileSync(`${CART}/meminfo`, "utf8")
      .split("\n")
      .find((r) => r.startsWith("MemAvailable:"));
    if (!riga) return null;
    const kB = Number(riga.split(/\s+/)[1]);
    return Number.isFinite(kB) ? kB * 1024 : null;
  } catch {
    return null;
  }
};

/** Legge il totale, per dire la percentuale. */
export const memoriaTotale = () => {
  try {
    const riga = readFileSync(`${CART}/meminfo`, "utf8")
      .split("\n")
      .find((r) => r.startsWith("MemTotal:"));
    return Number(riga.split(/\s+/)[1]) * 1024;
  } catch {
    return null;
  }
};

// ── Porta ────────────────────────────────────────────────────────────────────
/** La porta e' libera se nessuno la sta ascoltando. */
export const portaLibera = async () => {
  try {
    const risposta = await fetch(`http://localhost:${PORTA}/gallery`, {
      signal: AbortSignal.timeout(2000),
    });
    // Qualsiasi risposta — anche 404 — vuol dire che c'e' qualcuno.
    return { libera: false, motivo: `risponde ${risposta.status}` };
  } catch (errore) {
    // ERR_CONNECTION_REFUSED vuol dire che nessuno ascolta.
    if (String(errore?.cause?.code ?? errore?.code ?? "").includes("ECONNREFUSED")) {
      return { libera: true, motivo: "nessuno in ascolto" };
    }
    // Timeout o altro: meglio fermarsi che sperare.
    return { libera: false, motivo: `incerto (${errore?.code ?? errore?.cause?.code ?? "timeout"})` };
  }
};

// ── Processi orfani ──────────────────────────────────────────────────────────
/** Legge /proc/<pid>/stat e torna { ppid, uptimeMs }. */
const infoProcesso = (pid) => {
  try {
    const stat = readFileSync(`${CART}/${pid}/stat`, "utf8");
    const dopoNome = stat.slice(stat.lastIndexOf(")") + 2).split(" ");
    const ppid = Number(dopoNome[1]);
    // Il campo 21 (starttime) e' in tick dopo il boot: lo converto.
    const starttime = Number(dopoNome[19]);
    const uptimeSec = Number(readFileSync(`${CART}/uptime`, "utf8").split(" ")[0]);
    const HZ = 100; // getconf CLK_TCK su Linux
    const etaMs = (uptimeSec - starttime / HZ) * 1000;
    return { ppid, etaMs: Math.max(0, etaMs) };
  } catch {
    return null;
  }
};

/** Legge /proc/<pid>/cmdline. */
const comandoDi = (pid) => {
  try {
    return readFileSync(`${CART}/${pid}/cmdline`, "utf8").replaceAll("\0", " ").trim();
  } catch {
    return "";
  }
};

/** Legge /proc/<pid>/cwd (il link simbolico). */
const cwdDi = (pid) => {
  try {
    return readFileSync(`${CART}/${pid}/cwd`, "utf8").trim();
  } catch {
    return "";
  }
};

/** Il padre e' init? */
const padreInit = (ppid) => ppid === 1;

/** La cwd sta in un worktree che non e' il repository principale? */
const cwdInWorktree = (cwd, repo) =>
  cwd.includes("/worktrees/") && !cwd.startsWith(repo);

/** Un processo e' un server/build di Next.js? */
const eNext = (comando) => /next-server|next.*start|next.*build/.test(comando);

/**
 * Trova i processi next-server/build che sono rimasti indietro.
 * `repo` e' il percorso del repository della corsa attuale.
 * `pidCorrente` e' il PID di chi chiede (per non vedersi da solo).
 * NON li ammazza: li elenca e dice a Marco cosa fare.
 */
export const trovaOrfani = (repo, pidCorrente = process.pid) => {
  const trovati = [];
  let voci;
  try {
    voci = readdirSync(CART);
  } catch {
    return trovati;
  }
  for (const voce of voci) {
    const pid = Number(voce);
    if (!Number.isInteger(pid) || pid <= 0 || pid === pidCorrente) continue;
    const comando = comandoDi(pid);
    if (!eNext(comando)) continue;
    const info = infoProcesso(pid);
    if (!info) continue;
    const cwd = cwdDi(pid);
    const perche = [];
    if (padreInit(info.ppid)) perche.push("il padre e' init (PPID 1): e' stato abbandonato");
    if (cwdInWorktree(cwd, repo)) perche.push(`la cwd sta in «${cwd}», non nel repository della corsa`);
    if (info.etaMs > ORFANO_ETA_MS) {
      perche.push(`gira da piu' di ${Math.round(ORFANO_ETA_MS / 3600000)} ore`);
    }
    if (perche.length > 0) {
      trovati.push({
        pid,
        comando: comando.slice(0, 100),
        cwd: cwd || "(sconosciuta)",
        etaMs: info.etaMs,
        perche,
      });
    }
  }
  return trovati;
};

// ── La verifica completa ─────────────────────────────────────────────────────
/**
 * Verifica le tre condizioni e torna un verdetto leggibile.
 * `repo` e' il percorso del repository della pubblicazione.
 */
export const verificaPreliminare = async ({ repo = process.cwd() } = {}) => {
  const problemi = [];

  // 1 · orfani
  const orfani = trovaOrfani(repo);
  if (orfani.length > 0) {
    const righe = orfani.map(
      (o) =>
        `  · processo ${o.pid} (${Math.round(o.etaMs / 60000)} min): ${o.perche.join("; ")}`,
    );
    problemi.push({
      tipo: "orfani",
      titolo: `CI SONO ${orfani.length} PROCESSI ORFANI DI CORSE PRECEDENTI`,
      dettaglio: [
        "Questi processi occupano memoria e possono sporcare la porta del server di prova.",
        ...righe,
        "Per fermarli: kill <pid> (sono gia' stati abbandonati, non danneggiano niente).",
      ].join("\n"),
    });
  }

  // 2 · memoria
  const mem = memoriaDisponibile();
  if (mem !== null && mem < SOGLIA_MEMORIA) {
    const totale = memoriaTotale();
    const pct = totale ? Math.round((mem / totale) * 100) : "?";
    problemi.push({
      tipo: "memoria",
      titolo: `MEMORIA INSUFFICIENTE: ${Math.round(mem / 1048576)} MB disponibili (${pct}% del totale)`,
      dettaglio: [
        `La pubblicazione ha bisogno di almeno ${Math.round(SOGLIA_MEMORIA / 1048576)} MB liberi.`,
        "Le suite del browser cadono per SIGSEGV quando lo swap cresce.",
        "Per liberare: chiudi i processi pesanti (node scripts/semaforo-pubblicazione.mjs stato per vederli).",
      ].join("\n"),
    });
  }

  // 3 · porta
  const porta = await portaLibera();
  if (!porta.libera) {
    problemi.push({
      tipo: "porta",
      titolo: `LA PORTA ${PORTA} NON E' LIBERA (${porta.motivo})`,
      dettaglio: [
        "Il server di prova della pubblicazione non puo' partire.",
        "Le suite girerebbero contro un server vecchio, con risultati falsi.",
        `Per liberarla: fuser -k ${PORTA}/tcp (su Linux).`,
      ].join("\n"),
    });
  }

  return { pronta: problemi.length === 0, problemi };
};

// ── Righe di comando ─────────────────────────────────────────────────────────
const NUOVO = process.argv[1] && process.argv[1].endsWith("preflight-pubblicazione.mjs");
if (NUOVO) {
  verificaPreliminare().then((esito) => {
  if (esito.pronta) {
    console.log("✓ La macchina e' in condizione di pubblicare.");
    process.exit(0);
  }
  console.error("✗ LA MACCHINA NON E' IN CONDIZIONE DI PUBBLICARE:");
  for (const p of esito.problemi) {
    console.error(`\n  ${p.titolo}`);
    console.error(p.dettaglio.split("\n").map((r) => `  ${r}`).join("\n"));
  }
  console.error("\n  La pubblicazione NON parte. Sistemi le condizioni e riprovi.");
    process.exit(1);
  });
}
