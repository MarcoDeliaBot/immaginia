#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// IL REPORT DELLA CORSA DI PUBBLICAZIONE (voce 182, 18/8 — richiesta di Marco).
//
// Fino a ieri ogni pubblicazione lasciava di sé dodici righe schiacciate e
// tagliate a 1000 caratteri: il resto veniva cancellato dal `trap` dell'agente.
// Il 18/8, con tre suite rosse, il pannello ne ha nominate due — e per sapere
// quale fosse la terza abbiamo rilanciato trenta minuti di staging. Questo
// file esiste perché quel tempo non si butti più.
//
// Che cosa fa, in ordine:
//   probe    — lo stato della macchina (memoria, swap, porte, processi node);
//   genera   — ridà il log letto dal `--log`, LO RIPULISCE dalle credenziali,
//              ne ricava passi, suite e prove fallite, classifica la corsa
//              («prove rosse» contro «macchina non in condizione di provare»),
//              ruota i log più vecchi e scrive `<log>.json`.
//
// ⚠️ TRE REGOLE NON NEGOZIABILI.
//   1. Questo codice gira DOPO la pubblicazione, mai durante: un suo difetto
//      non può fermare né alterare una corsa. Chi lo chiama lo fa con `|| true`.
//   2. Il log si ripulisce PRIMA di essere conservato: un log salvato che
//      contiene una credenziale è peggio del problema che risolve. Le forme
//      dei PAT (`img_pat_`/`img_oat_`, 43 caratteri) sono le stesse già
//      difese da `scripts/immaginia-mcp.mjs` negli errori di trasporto:
//      due copie della stessa espressione divergono, quindi si copia e si
//      scrive qui sotto dove nasce la seconda.
//   3. La classificazione non indovina: ogni verdetto porta le sue prove
//      (segnale di uscita, righe del log, memoria, porte). Senza prove,
//      «ignoto» — che è un'informazione, non un fallimento.
// ─────────────────────────────────────────────────────────────────────────────
import { rename, readFile, readdir, writeFile, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const NASCOSTO = "[NASCOSTO]";
const CONNESSIONE_NASCOSTA = "[CONNESSIONE_NASCOSTA]";
const MAX_PROVE_FALLITE = 40;
const MAX_MOTIVI = 10;
const MAX_LOG_TENUTI = 20;
const MAX_GIORNI_LOG = 30;

// ── LA REDAZIONE ─────────────────────────────────────────────────────────────
// Le stesse due forme di `scripts/immaginia-mcp.mjs`: il PAT personale e il
// token OAuth. Sono separate di proposito laggiù e restano separate qui.
const PAT_OAUTH = [/img_pat_[A-Za-z0-9_-]{43}/g, /img_oat_[A-Za-z0-9_-]{43}/g];

// Ogni schema dichiara che cosa tiene del testo trovato: la parte che resta
// visibile è sempre innocua (lo schema della connessione, il nome del cookie).
const SCHEMI = [
  ...PAT_OAUTH.map((espressione) => ({ espressione, sostituto: () => NASCOSTO })),
  { espressione: /gh[pousr]_[A-Za-z0-9]{20,}/g, sostituto: () => NASCOSTO },
  { espressione: /github_pat_[A-Za-z0-9_]{20,}/g, sostituto: () => NASCOSTO },
  { espressione: /sk-[A-Za-z0-9]{16,}/g, sostituto: () => NASCOSTO },
  { espressione: /xox[baprs]-[A-Za-z0-9-]{10,}/g, sostituto: () => NASCOSTO },
  { espressione: /AKIA[0-9A-Z]{16}/g, sostituto: () => NASCOSTO },
  {
    espressione: /(postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp):\/\/[^\s"'<>]+/g,
    sostituto: (match) => `${match.split("://")[0]}://${CONNESSIONE_NASCOSTA}`,
  },
  { espressione: /Bearer\s+[A-Za-z0-9._~+/-]{16,}/g, sostituto: () => `Bearer ${NASCOSTO}` },
  { espressione: /([?&](?:token|apikey|api_key|access_token|secret)=)[^\s&"'<>]+/gi, sostituto: (match) => `${match.split("=")[0]}=${NASCOSTO}` },
  { espressione: /([Cc]ookie:[^\n=]*=)[^\n;]+/g, sostituto: (match) => `${match.split("=")[0].slice(0, -1)}=${NASCOSTO}` },
  { espressione: /([Ss]et-[Cc]ookie:[^\n=]*=)[^;\n]+/g, sostituto: (match) => `${match.split("=")[0].slice(0, -1)}=${NASCOSTO}` },
];

export const redigiTesto = (testo, valoriEsatti = []) => {
  let risultato = String(testo);
  for (const valore of valoriEsatti) {
    const v = String(valore ?? "").trim();
    if (v.length < 8) continue; // una stringa corta non è un segreto, e sostituirla cancellerebbe testo utile
    risultato = risultato.split(v).join(NASCOSTO);
  }
  for (const { espressione, sostituto } of SCHEMI) {
    risultato = risultato.replace(espressione, sostituto);
  }
  const redazioni = (risultato.match(new RegExp(`${NASCOSTO}|${CONNESSIONE_NASCOSTA}`, "g")) ?? []).length;
  return { testo: risultato, redazioni };
};

// ── LO STATO DELLA MACCHINA ──────────────────────────────────────────────────
const leggiMeminfo = async () => {
  try {
    const grezzo = await readFile("/proc/meminfo", "utf8");
    const valori = {};
    for (const riga of grezzo.split("\n")) {
      const match = riga.match(/^(\w+):\s+(\d+)\s*kB/);
      if (match) valori[match[1]] = Math.round(Number(match[2]) / 1024);
    }
    return valori;
  } catch {
    return null;
  }
};

const portaInAscolto = async (porta) => {
  try {
    for (const file of ["/proc/net/tcp", "/proc/net/tcp6"]) {
      if (!existsSync(file)) continue;
      const grezzo = await readFile(file, "utf8");
      for (const riga of grezzo.split("\n").slice(1)) {
        const campi = riga.trim().split(/\s+/);
        if (campi.length < 4) continue;
        const [indirizzo, stato] = [campi[1], campi[3]];
        if (stato !== "0A") continue; // LISTEN
        if (parseInt(indirizzo.split(":")[1], 16) === porta) return true;
      }
    }
  } catch {
    /* senza permessi si risponde “non so” */
  }
  return false;
};

const contaProcessi = async (nome) => {
  try {
    const voci = await readdir("/proc");
    let totale = 0;
    for (const voce of voci) {
      if (!/^\d+$/.test(voce)) continue;
      try {
        const comm = await readFile(`/proc/${voce}/comm`, "utf8");
        if (comm.trim() === nome) totale += 1;
      } catch {
        /* processo di un altro utente: non si conta, e va bene così */
      }
    }
    return totale;
  } catch {
    return null;
  }
};

export const probe = async () => {
  const meminfo = await leggiMeminfo();
  const [p3000, p3100, nodi] = await Promise.all([
    portaInAscolto(3000),
    portaInAscolto(3100),
    contaProcessi("node"),
  ]);
  return {
    istante: new Date().toISOString(),
    memoriaLiberaMb: meminfo ? meminfo.MemAvailable ?? null : null,
    memoriaTotaleMb: meminfo ? meminfo.MemTotal ?? null : null,
    swapUsataMb: meminfo ? (meminfo.SwapTotal ?? 0) - (meminfo.SwapFree ?? 0) : null,
    porta3000Occupata: p3000,
    porta3100Occupata: p3100,
    processiNode: nodi,
  };
};

// ── IL LOG DIVENTA DATI ──────────────────────────────────────────────────────
const NOMI_PASSI = {
  "1/3": "controlli",
  "2/3": "staging",
  "3/3": "backup",
  push: "push",
  // 23/8: il passo che chiede al sito quale commit sta servendo. Senza questa
  // riga il report lo chiamerebbe comunque "verifica" (il `?? numero` sotto),
  // ma un passo che esiste va scritto dove si leggono i nomi dei passi.
  verifica: "verifica",
};

export const analizzaLog = (testo) => {
  const righe = String(testo).split("\n");
  const passi = [];
  const inizioPer = new Map();
  for (const riga of righe) {
    const inizio = riga.match(/^PROGRESSO inizio (\S+) (\S+)$/);
    if (inizio) {
      inizioPer.set(inizio[1], { inizioAt: inizio[2], fineAt: null, esito: null });
      continue;
    }
    const fine = riga.match(/^PROGRESSO fine (\S+) (\S+) esito=(\d+)$/);
    if (fine && inizioPer.has(fine[1])) {
      const passo = inizioPer.get(fine[1]);
      passo.fineAt = fine[2];
      passo.esito = Number(fine[3]);
    }
  }
  for (const [numero, passo] of inizioPer) {
    const durataMs =
      passo.fineAt && Number.isFinite(Date.parse(passo.inizioAt)) && Number.isFinite(Date.parse(passo.fineAt))
        ? Date.parse(passo.fineAt) - Date.parse(passo.inizioAt)
        : null;
    passi.push({
      passo: NOMI_PASSI[numero] ?? numero,
      numero,
      inizioAt: passo.inizioAt,
      fineAt: passo.fineAt,
      esito: passo.esito === null ? "interrotto" : passo.esito === 0 ? "ok" : "ko",
      durataMs,
    });
  }

  // Le suite: i blocchi `──── nome ────` dello staging, l'esito dal riepilogo
  // finale, la durata dalle righe TEMPO_SUITE che lo staging aggiunge.
  const esiti = new Map();
  const durate = new Map();
  const nomi = [];
  let nelRiepilogo = false;
  for (const riga of righe) {
    if (/^═+ STAGING ═+$/.test(riga.trim())) {
      nelRiepilogo = true;
      continue;
    }
    if (nelRiepilogo) {
      const esito = riga.match(/^([✓✗]) (\S+)$/);
      if (esito) esiti.set(esito[2], esito[1] === "✓" ? "verde" : "rossa");
      continue;
    }
    const blocco = riga.match(/^─+ (.+?) ─+$/);
    if (blocco && !nomi.includes(blocco[1])) nomi.push(blocco[1].replace(/ \(\d+\/\d+\)$/, ""));
    const tempo = riga.match(/^TEMPO_SUITE (\S+) (\d+)ms$/);
    if (tempo) durate.set(tempo[1], Number(tempo[2]));
  }
  const suite = nomi.map((nome) => ({
    nome,
    esito: esiti.get(nome) ?? "?",
    durataMs: durate.has(nome) ? durate.get(nome) : null,
  }));

  // Le prove fallite: i file arrivano dalle righe `✗ <file>` del driver
  // browser, che STAMPANO DOPO l'output del test fallito — quindi un FAIL
  // appartiene al primo marcatore `✗ <file>` che gli viene dopo. I nomi e i
  // messaggi vengono dalle righe di mancato superimento. Chi resta senza file
  // lo dice: si tiene la suite come origine.
  const fileFalliti = [];
  let inFalliti = false;
  for (const riga of righe) {
    if (/^✗ FALLITI:?$/.test(riga.trim())) {
      inFalliti = true;
      continue;
    }
    if (inFalliti) {
      const voce = riga.match(/^\s*· (\S+)(.*)$/);
      if (voce) fileFalliti.push(voce[1] + voce[2].replace(/\s*\(timeout\)$/, ""));
      else if (riga.trim() !== "") inFalliti = false;
      continue;
    }
  }
  const proveFallite = [];
  let suiteCorrente = "";
  let nonAssegnate = [];
  // ⚠️ I ROSSI VOLUTI DI UN CONTROLLO POSITIVO NON SONO GUASTI (misurato il 2/9).
  // `e2e/test-banco-tempi.ts` finisce con un caso costruito per FALLIRE — un
  // fornitore da 70 s dove il codice ne regge 42 — e stampa due righe `FAIL`
  // che sono la sua RIUSCITA: subito dopo scrive «lo strumento sa dire di no:
  // 2 righe rosse, come dovevano essere» e la suite chiude «✓ banco-tempi:
  // 5/5 casi». Il 2/9 questo lettore le ha raccolte come due prove fallite, le
  // ha attribuite al file sbagliato (`test-analisi-link-270.mjs`, che era solo
  // il marcatore `✗` piu' vicino) e le ha messe davanti a Marco come difetti da
  // riparare: due voci su undici del riepilogo erano il contrario di un guasto.
  // Un banco che non sa diventare rosso non vale niente, e un lettore che
  // scambia la sua prova di saperlo fare per un difetto non vale di piu'.
  // NON si nascondono: si contano, e il numero entra nel report.
  let dentroControlloPositivo = false;
  let rossiVoluti = 0;
  for (const riga of righe) {
    // Il blocco comincia col titolo del caso e finisce al titolo successivo o
    // alla riga di riepilogo della suite: si guarda il confine, non la distanza.
    const titoloCaso = riga.match(/^\s*▸\s+(.+)$/);
    if (titoloCaso) {
      dentroControlloPositivo = /CONTROLLO POSITIVO/.test(titoloCaso[1]);
      continue;
    }
    if (/^\s*[✓✗]\s/.test(riga) || /^═+/.test(riga.trim())) dentroControlloPositivo = false;
    const blocco = riga.match(/^─+ (.+?) ─+$/);
    if (blocco) {
      suiteCorrente = blocco[1].replace(/ \(\d+\/\d+\)$/, "");
      dentroControlloPositivo = false;
      continue;
    }
    if (/^═+ STAGING ═+$/.test(riga.trim())) suiteCorrente = "";
    const marcatoreFile = riga.match(/^✗ (\S+?)(?: \(riprovo dopo\)| fallito dopo \d+ tentativi)$/);
    if (marcatoreFile) {
      for (const prova of nonAssegnate) prova.file = marcatoreFile[1];
      nonAssegnate = [];
      continue;
    }
    const browser = riga.match(/^\s*(?:FAIL|❌)\s+(.{4,300})$/);
    if (browser) {
      if (dentroControlloPositivo) {
        rossiVoluti += 1;
        continue;
      }
      const prova = { suite: suiteCorrente, file: null, nome: browser[1].trim(), messaggio: "" };
      proveFallite.push(prova);
      nonAssegnate.push(prova);
      continue;
    }
    const unitaria = riga.match(/^not ok \d+ - (.+)$/);
    if (unitaria) {
      const prova = { suite: suiteCorrente, file: null, nome: unitaria[1].trim(), messaggio: "" };
      proveFallite.push(prova);
      nonAssegnate.push(prova);
    }
  }
  for (const file of fileFalliti) {
    if (!proveFallite.some((p) => p.file === file)) {
      proveFallite.push({ suite: "", file, nome: "", messaggio: "suite rossa senza controllo nominato nel log" });
    }
  }
  if (proveFallite.length > MAX_PROVE_FALLITE) proveFallite.length = MAX_PROVE_FALLITE;

  return { passi, suite, proveFallite, rossiVoluti };
};

// ── LA CLASSIFICAZIONE ───────────────────────────────────────────────────────
// «Le prove sono fallite» e «la macchina non era in condizione di provare» sono
// due problemi diversi con due rimedi diversi. Il 18/8 su tre suite rosse una
// era carico della macchina e le altre due difetti: il pannello non poteva
// dirlo, e costò un'ora di sospetti sul codice sbagliato. Qui ogni verdetto
// nasce da una prova scritta nel report.
export const classificaCorsa = ({ stato, testo, macchinaInizio, analisi }) => {
  const motivi = [];
  if (stato === 0) return { classifica: "ok", motivi: ["corsa riuscita"] };
  if (Number.isInteger(stato) && stato >= 128) {
    motivi.push(`comando terminato da segnale ${stato - 128} (uscita ${stato})`);
  }
  if (/\bSegmentation fault|core dumped\b|signal: SIGSEGV/.test(testo))
    motivi.push("il log contiene la firma del processo ucciso (Segmentation fault o SIGSEGV)");
  if (/\bKilled\b|out of memory|Cannot allocate memory/i.test(testo)) motivi.push("il log contiene la firma della memoria esaurita");
  if (/risponde già: c'è un altro server acceso/.test(testo)) motivi.push("la porta dello staging era già occupata: le prove avrebbero girato contro un server vecchio");
  if (macchinaInizio?.porta3100Occupata) motivi.push("la porta 3100 era occupata PRIMA di iniziare");
  if (macchinaInizio?.porta3000Occupata) motivi.push("la porta 3000 era occupata PRIMA di iniziare");
  if (typeof macchinaInizio?.memoriaLiberaMb === "number" && macchinaInizio.memoriaLiberaMb < 1500) {
    motivi.push(`memoria disponibile all'inizio: ${macchinaInizio.memoriaLiberaMb} MB, sotto i 1500`);
  }
  if (motivi.length) {
    return { classifica: "macchina", motivi: motivi.slice(0, MAX_MOTIVI) };
  }
  const rosse = analisi.suite.filter((s) => s.esito === "rossa").length;
  if (rosse > 0 || analisi.proveFallite.length > 0) {
    motivi.push(rosse > 0 ? `${rosse} suite rosse nel riepilogo dello staging` : `${analisi.proveFallite.length} controlli falliti nel log`);
    return { classifica: "prove-rosse", motivi };
  }
  return { classifica: "ignoto", motivi: ["nessuna prova riconosciuta nel log"] };
};

// ── LA ROTAZIONE ─────────────────────────────────────────────────────────────
// Si tengono le ultime 20 corse; e comunque niente più vecchio di 30 giorni.
// Il disco non si riempie e la prova recente non si perde.
export const ruota = async (dir, ora = Date.now()) => {
  const eliminate = [];
  try {
    const voci = await readdir(dir);
    const logs = [];
    for (const voce of voci) {
      if (!voce.endsWith(".log")) continue;
      const intero = path.join(dir, voce);
      const info = await stat(intero).catch(() => null);
      if (!info) continue;
      logs.push({ file: intero, mtimeMs: info.mtimeMs });
    }
    logs.sort((a, b) => b.mtimeMs - a.mtimeMs);
    for (let i = MAX_LOG_TENUTI; i < logs.length; i += 1) {
      await rimuoviConCompagni(logs[i].file);
      eliminate.push(logs[i].file);
    }
    for (const log of logs) {
      if (ora - log.mtimeMs > MAX_GIORNI_LOG * 86_400_000) {
        await rimuoviConCompagni(log.file);
        eliminate.push(log.file);
      }
    }
  } catch {
    /* la rotazione non può mai diventare il motivo di un fallimento */
  }
  return eliminate;
};

const rimuoviConCompagni = async (logFile) => {
  const { rm } = await import("node:fs/promises");
  await rm(logFile, { force: true });
  await rm(`${logFile}.json`, { force: true });
  await rm(`${logFile.replace(/\.log$/, "")}.inizio.json`, { force: true });
};

// ── IL COMANDO `genera` ──────────────────────────────────────────────────────
const attendiLogStabile = async (file) => {
  // Lo `tee` dell'`exec` di imaginia-publish scarica in maniera asincrona:
  // si legge solo quando la coda ha smesso di crescere, al massimo ~5 secondi.
  let precedente = -1;
  for (let i = 0; i < 12; i += 1) {
    const info = await stat(file).catch(() => null);
    const dimensione = info?.size ?? -1;
    if (dimensione >= 0 && dimensione === precedente) return dimensione;
    precedente = dimensione;
    await new Promise((risolvi) => setTimeout(risolvi, 400));
  }
  return precedente;
};

const genera = async (opzioni) => {
  const { log, stato, inizio: fileInizio, commit, runId, kind, mode, avviatoDa, commandId } = opzioni;
  if (!log || !existsSync(log)) return null;
  await attendiLogStabile(log);

  const valoriEsatti = String(process.env.IMMAGINIA_REDACT_VALUES ?? "")
    .split("\n")
    .map((v) => v.trim())
    .filter(Boolean);

  const grezzo = await readFile(log, "utf8").catch(() => null);
  if (grezzo === null) return null;
  const { testo, redazioni } = redigiTesto(grezzo, valoriEsatti);
  if (testo !== grezzo) {
    // Si scrive passando per un temporaneo: un log mezza ripulito è peggio di uno intero.
    const temporaneo = `${log}.redazione`;
    await writeFile(temporaneo, testo, "utf8");
    await rename(temporaneo, log);
  }

  const macchinaInizio = await readFile(fileInizio ?? "", "utf8")
    .then((t) => JSON.parse(t))
    .catch(() => null);
  const macchinaFine = await probe();
  const analisi = analizzaLog(testo);
  // La classificazione legge solo la CORSA, mai l'intestazione: la testa
  // del log contiene l'elenco dei commit da pubblicare, e un messaggio che
  // DESCRIVE le firme ("riconosce SIGSEGV") le farebbe trovare a torto.
  const inizioCorsaLog = testo.indexOf("PROGRESSO inizio 1/3");
  const corpoCorsa = inizioCorsaLog >= 0 ? testo.slice(inizioCorsaLog) : testo;
  const verdetto = classificaCorsa({ stato, testo: corpoCorsa, macchinaInizio, analisi });

  const primiPassi = analisi.passi.filter((p) => p.inizioAt && Number.isFinite(Date.parse(p.inizioAt)));
  const inizioCorsa = primiPassi.length ? primiPassi[0].inizioAt : null;
  const fineCorsa = new Date().toISOString();
  const report = {
    runId: runId || path.basename(log, ".log"),
    kind: kind === "preview" ? "preview" : "publish",
    mode: mode || "",
    avviatoDa: avviatoDa || "riga di comando",
    commandId: commandId || "",
    commit: /^[0-9a-f]{4,40}$/.test(commit ?? "") ? commit : "",
    branch: "main",
    ok: stato === 0,
    stato,
    inizio: inizioCorsa,
    fine: fineCorsa,
    durataMs: inizioCorsa ? Date.parse(fineCorsa) - Date.parse(inizioCorsa) : null,
    passi: analisi.passi,
    suite: analisi.suite,
    suiteRosse: analisi.suite.filter((s) => s.esito === "rossa").length,
    proveFallite: analisi.proveFallite,
    classifica: verdetto.classifica,
    motivi: verdetto.motivi,
    macchina: { inizio: macchinaInizio, fine: macchinaFine },
    logLocale: log,
    logByte: Buffer.byteLength(testo, "utf8"),
    redazioni,
  };
  const destinazione = `${log}.json`;
  const temporaneo = `${destinazione}.tmp`;
  await writeFile(temporaneo, JSON.stringify(report, null, 2), "utf8");
  await rename(temporaneo, destinazione);
  await ruota(path.dirname(log));
  process.stdout.write(`REPORT_CONSERVATO=${destinazione}\n`);
  return report;
};

// ── LA RIGA DI COMANDO ───────────────────────────────────────────────────────
const argomenti = process.argv.slice(2);
const comando = argomenti[0];
const valoreDi = (nome) => {
  const indice = argomenti.indexOf(nome);
  return indice >= 0 ? argomenti[indice + 1] : undefined;
};

const leggiJson = async (file) =>
  existsSync(file ?? "")
    ? readFile(file, "utf8")
        .then((t) => JSON.parse(t))
        .catch(() => null)
    : null;

// `progresso`: fonde il passo dello script di pubblicazione con la suite che
// lo staging sta girando. Un solo posto decide la forma che il pannello vede.
const progresso = async () => {
  const state = valoreDi("--state");
  const repo = valoreDi("--repo");
  const principale = await leggiJson(path.join(state ?? "", "publish-progress.json"));
  if (!principale?.passo) return;
  const suite =
    principale.passo === "staging"
      ? await leggiJson(path.join(repo ?? "", ".next", "staging-progress.json"))
      : null;
  const corpo = {
    kind: valoreDi("--kind") === "preview" ? "preview" : "publish",
    passo: principale.passo,
    passoInizioAt: principale.passoInizioAt ?? null,
    startedAt: principale.inizioCorsa ?? null,
    ...(valoreDi("--command-id") ? { commandId: valoreDi("--command-id") } : {}),
    ...(suite?.suite ? { suite: suite.suite } : {}),
  };
  process.stdout.write(JSON.stringify(corpo));
};

// `log-payload`: il log conservato diventa un corpo JSON pronto per la spedizione.
const logPayload = async () => {
  const runId = valoreDi("--run-id");
  const file = valoreDi("--file");
  if (!runId || !existsSync(file ?? "")) return;
  const grezzo = await readFile(file, "utf8").catch(() => null);
  if (grezzo === null) return;
  const LIMITE = 400_000;
  const contenuto =
    Buffer.byteLength(grezzo, "utf8") > LIMITE
      ? `${grezzo.slice(0, LIMITE)}\n[LOG TRONCATO A 400000 CARATTERI: il file intero è su Linux]`
      : grezzo;
  process.stdout.write(JSON.stringify({ runId, contenuto }));
};

if (comando === "probe") {
  process.stdout.write(JSON.stringify(await probe()));
} else if (comando === "progresso") {
  await progresso();
} else if (comando === "log-payload") {
  await logPayload();
} else if (comando === "genera") {
  await genera({
    log: valoreDi("--log"),
    stato: Number(valoreDi("--stato") ?? 1),
    inizio: valoreDi("--inizio"),
    commit: valoreDi("--commit"),
    runId: process.env.IMMAGINIA_PUBLISH_RUN_ID,
    kind: process.env.IMMAGINIA_PUBLISH_KIND,
    mode: process.env.IMMAGINIA_PUBLISH_MODE,
    avviatoDa: process.env.IMMAGINIA_PUBLISH_AVVIATO_DA,
    commandId: process.env.IMMAGINIA_PUBLISH_COMMAND_ID,
  });
}

// ⚠️ LE PROVE LOCALI IMPORTANO DA QUI: `genera` e `probe` restano esportati
// anche quando il file gira come comando (scripts/test-publish-run-report.mjs).
export { genera };
