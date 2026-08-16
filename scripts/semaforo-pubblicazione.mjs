// ─────────────────────────────────────────────────────────────────────────────
// SEMAFORO DELLA PUBBLICAZIONE (16/8, richiesta di Marco)
//
// «Quando si pubblica, le altre attivita' vanno in pausa; dopo la pubblicazione
// si riprende.»
//
// Perche' esiste, in concreto: il 16/8 alle 18:42 la pubblicazione e' morta con
// un «Segmentation fault» dentro le prove unitarie mentre sulla stessa macchina
// lavoravano altri agenti. Un guasto raro diventa quasi certo quando quattro
// lavori pesanti si contendono memoria e processori: la pubblicazione e' il
// momento in cui la macchina deve essere piu' tranquilla, non meno.
//
// COME FUNZIONA, in una riga: c'e' UN file. Se esiste ed e' valido, la
// pubblicazione e' in corso e chi sta per avviare un lavoro pesante ASPETTA.
// Nessuno viene mai ucciso: si aspetta e basta.
//
//   /home/immaginia/.local/state/immaginia/pubblicazione-in-corso
//
// QUANDO IL SEMAFORO E' "VALIDO" — due condizioni, in quest'ordine:
//   1. il processo che l'ha acceso e' ancora VIVO (`kill(pid, 0)`);
//   2. non e' passata la SCADENZA scritta dentro il file.
// La prima e' la vera guardia: un semaforo il cui processo e' morto viene
// ignorato subito, quindi non serve aspettare nessuna scadenza. La scadenza
// serve solo al caso residuo in cui il processo e' stato ammazzato di brutto
// (SIGKILL, corrente staccata) E il suo numero e' stato riciclato da un altro
// processo, che quindi risulterebbe "vivo" per sbaglio. E' raro, ma un semaforo
// eterno sarebbe peggio del difetto che cura, quindi la scadenza c'e' lo stesso.
// Il valore predefinito e' 4 ore (`DURATA_PREDEFINITA_MS`): abbondante rispetto
// a una pubblicazione vera — controlli, staging con tutte le suite del browser,
// backup — e corto abbastanza perche' un semaforo orfano si liberi dentro la
// stessa giornata di lavoro. Si puo' cambiare con IMMAGINIA_SEMAFORO_DURATA_MS.
//
// DENTRO IL CONTENITORE NON SUCCEDE NIENTE, ED E' VOLUTO. La pubblicazione fa
// girare `npm run check` e `npm run staging` dentro podman, dove viene montata
// solo la cartella del progetto: `/home/immaginia/.local/state/immaginia` li'
// non esiste. Quindi i punti d'ingresso pesanti eseguiti DENTRO la
// pubblicazione non vedono nessun semaforo e non si bloccano da soli. Chi
// invece lavora sul Linux (un altro agente nel suo worktree) lo vede e aspetta.
// Come seconda rete c'e' comunque il controllo di parentela qui sotto.
// ─────────────────────────────────────────────────────────────────────────────

import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

export const DURATA_PREDEFINITA_MS = 4 * 60 * 60 * 1000;
export const ATTESA_PREDEFINITA_MS = 45 * 60 * 1000;
export const ATTESA_LAVORI_PREDEFINITA_MS = 20 * 60 * 1000;
const INTERVALLO_MS = 5_000;

const numeroDaAmbiente = (nome, predefinito) => {
  const grezzo = process.env[nome];
  if (!grezzo) return predefinito;
  const valore = Number(grezzo);
  return Number.isFinite(valore) && valore >= 0 ? valore : predefinito;
};

export const cartellaStato = () =>
  process.env.IMMAGINIA_STATE_DIR || "/home/immaginia/.local/state/immaginia";

export const percorsoSemaforo = () =>
  path.join(cartellaStato(), "pubblicazione-in-corso");

const cartellaAttese = () => path.join(cartellaStato(), "attese-pubblicazione");

// ── È vivo? ──────────────────────────────────────────────────────────────────
// `kill(pid, 0)` non manda nessun segnale: chiede solo «esiste e posso
// toccarlo?». EPERM significa che esiste ma e' di un altro utente — per noi
// conta comunque come vivo, perche' il punto e' sapere se il numero e' occupato.
export const processoVivo = (pid) => {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (errore) {
    return errore?.code === "EPERM";
  }
};

// ── Parentela (solo Linux) ───────────────────────────────────────────────────
// Serve a non bloccare la pubblicazione con il suo stesso semaforo: se il
// processo che ha acceso il semaforo è un mio antenato, quel semaforo è "mio".
const antenati = (pid) => {
  const catena = [];
  if (process.platform !== "linux") return catena;
  let corrente = pid;
  for (let passo = 0; passo < 64 && corrente > 1; passo += 1) {
    let stat;
    try {
      stat = readFileSync(`/proc/${corrente}/stat`, "utf8");
    } catch {
      break;
    }
    // Il nome del comando sta fra parentesi e può contenere spazi: si taglia da
    // lì, altrimenti «(npm run check)» sfasa tutti i campi successivi.
    const dopoNome = stat.slice(stat.lastIndexOf(")") + 2).split(" ");
    const genitore = Number(dopoNome[1]);
    if (!Number.isInteger(genitore) || genitore <= 0) break;
    catena.push(genitore);
    corrente = genitore;
  }
  return catena;
};

const semaforoMio = (dati) => {
  const dichiarato = Number(process.env.IMMAGINIA_PUBBLICAZIONE_PID || 0);
  if (dichiarato && dichiarato === dati.pid) return true;
  return antenati(process.pid).includes(dati.pid);
};

// ── Lettura ──────────────────────────────────────────────────────────────────
export const leggiSemaforo = () => {
  const file = percorsoSemaforo();
  let grezzo;
  try {
    grezzo = readFileSync(file, "utf8");
  } catch {
    return { attivo: false, motivo: "assente" };
  }
  let dati;
  try {
    dati = JSON.parse(grezzo);
  } catch {
    return { attivo: false, motivo: "illeggibile", file };
  }
  const pid = Number(dati.pid);
  const scadenza = Date.parse(dati.scadenza ?? "");
  const base = {
    pid,
    commit: typeof dati.commit === "string" ? dati.commit : "",
    inizio: typeof dati.inizio === "string" ? dati.inizio : "",
    scadenza: typeof dati.scadenza === "string" ? dati.scadenza : "",
    modo: typeof dati.modo === "string" ? dati.modo : "",
    file,
  };
  if (!processoVivo(pid)) return { ...base, attivo: false, motivo: "processo-morto" };
  if (Number.isFinite(scadenza) && Date.now() > scadenza) {
    return { ...base, attivo: false, motivo: "scaduto" };
  }
  return { ...base, attivo: true, motivo: "attivo", mio: semaforoMio(base) };
};

// ── Accensione e spegnimento ─────────────────────────────────────────────────
export const accendiSemaforo = ({
  pid = process.pid,
  commit = "",
  modo = "",
  durataMs = numeroDaAmbiente("IMMAGINIA_SEMAFORO_DURATA_MS", DURATA_PREDEFINITA_MS),
} = {}) => {
  mkdirSync(cartellaStato(), { recursive: true, mode: 0o700 });
  const adesso = Date.now();
  const dati = {
    pid,
    commit,
    modo,
    inizio: new Date(adesso).toISOString(),
    scadenza: new Date(adesso + durataMs).toISOString(),
  };
  writeFileSync(percorsoSemaforo(), `${JSON.stringify(dati, null, 2)}\n`, { mode: 0o644 });
  return dati;
};

// Spegne SOLO il proprio semaforo: se nel frattempo il file appartiene a
// un'altra pubblicazione non lo si tocca, altrimenti uno spegnimento in ritardo
// aprirebbe la strada a lavori pesanti sotto la pubblicazione di qualcun altro.
export const spegniSemaforo = ({ pid = process.pid, forza = false } = {}) => {
  const file = percorsoSemaforo();
  if (!existsSync(file)) return { spento: false, motivo: "assente" };
  if (!forza) {
    try {
      const dati = JSON.parse(readFileSync(file, "utf8"));
      if (Number(dati.pid) !== pid) return { spento: false, motivo: "non-mio" };
    } catch {
      /* file rovinato: lo togliamo, vale meno di zero */
    }
  }
  rmSync(file, { force: true });
  return { spento: true, motivo: "spento" };
};

// ── Chi aspetta ──────────────────────────────────────────────────────────────
const registraAttesa = (etichetta) => {
  try {
    mkdirSync(cartellaAttese(), { recursive: true, mode: 0o700 });
    writeFileSync(
      path.join(cartellaAttese(), `${process.pid}.json`),
      `${JSON.stringify({ pid: process.pid, etichetta, da: new Date().toISOString() })}\n`,
    );
  } catch {
    /* saper elencare chi aspetta e' un lusso: non deve far fallire un'attesa */
  }
};

const dimenticaAttesa = () => {
  try {
    rmSync(path.join(cartellaAttese(), `${process.pid}.json`), { force: true });
  } catch {
    /* idem */
  }
};

export const inAttesa = () => {
  let voci;
  try {
    voci = readdirSync(cartellaAttese());
  } catch {
    return [];
  }
  const vive = [];
  for (const voce of voci) {
    const file = path.join(cartellaAttese(), voce);
    let dati;
    try {
      dati = JSON.parse(readFileSync(file, "utf8"));
    } catch {
      rmSync(file, { force: true });
      continue;
    }
    if (processoVivo(Number(dati.pid))) vive.push(dati);
    else rmSync(file, { force: true });
  }
  return vive;
};

// ── Lavori pesanti gia' in corso ─────────────────────────────────────────────
// Non un registro a cui bisogna iscriversi — quello vedrebbe solo chi collabora
// — ma una lettura della tabella dei processi. Cosi' la pubblicazione si accorge
// anche del lavoro pesante che un agente ha lanciato a mano.
const FIRME = [
  { regola: /scripts\/staging\.mjs/, nome: "staging (build + suite del browser)" },
  { regola: /\bnext\b.*\bbuild\b/, nome: "build di Next.js" },
  { regola: /next-server|\bnext\b.*\bstart\b/, nome: "server di produzione Next.js" },
  { regola: /(tsx|node).*--test/, nome: "prove unitarie" },
  { regola: /e2e\/(run|test-|smoke-)/, nome: "suite del browser" },
  { regola: /playwright|chrome-headless|chromium/, nome: "browser di prova" },
  { regola: /podman run/, nome: "contenitore di verifica" },
];

export const lavoriPesanti = () => {
  if (process.platform !== "linux") return [];
  const miei = new Set([process.pid, ...antenati(process.pid)]);
  const trovati = [];
  let voci;
  try {
    voci = readdirSync("/proc");
  } catch {
    return [];
  }
  for (const voce of voci) {
    const pid = Number(voce);
    if (!Number.isInteger(pid) || pid <= 0 || miei.has(pid)) continue;
    let riga;
    try {
      riga = readFileSync(`/proc/${pid}/cmdline`, "utf8").replaceAll("\0", " ").trim();
    } catch {
      continue;
    }
    if (!riga) continue;
    const firma = FIRME.find(({ regola }) => regola.test(riga));
    if (firma) trovati.push({ pid, nome: firma.nome, comando: riga.slice(0, 120) });
  }
  // Un lavoro pesante ne genera altri (npm → next → il server): elencarli tutti
  // renderebbe il messaggio illeggibile. Si tiene solo il capostipite.
  const censiti = new Set(trovati.map((lavoro) => lavoro.pid));
  return trovati.filter((lavoro) => !antenati(lavoro.pid).some((padre) => censiti.has(padre)));
};

// ── Formattazione dei messaggi ───────────────────────────────────────────────
const oraLeggibile = (iso) => {
  const quando = Date.parse(iso ?? "");
  if (!Number.isFinite(quando)) return "ora ignota";
  return new Date(quando).toLocaleString("it-IT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const daQuanto = (iso) => {
  const quando = Date.parse(iso ?? "");
  if (!Number.isFinite(quando)) return "da quando non si sa";
  const minuti = Math.max(0, Math.round((Date.now() - quando) / 60_000));
  if (minuti < 1) return "da meno di un minuto";
  if (minuti === 1) return "da un minuto";
  if (minuti < 60) return `da ${minuti} minuti`;
  const ore = Math.floor(minuti / 60);
  return `da ${ore} ${ore === 1 ? "ora" : "ore"} e ${minuti % 60} minuti`;
};

const minuti = (ms) => {
  const quanti = Math.max(1, Math.round(ms / 60_000));
  return `${quanti} ${quanti === 1 ? "minuto" : "minuti"}`;
};

// ── L'attesa di chi vuole lavorare mentre si pubblica ────────────────────────
export const attendiPubblicazione = async ({
  etichetta,
  limiteMs = numeroDaAmbiente("IMMAGINIA_ATTESA_LIMITE_MS", ATTESA_PREDEFINITA_MS),
  intervalloMs = numeroDaAmbiente("IMMAGINIA_ATTESA_INTERVALLO_MS", INTERVALLO_MS),
  scrivi = (riga) => process.stderr.write(`${riga}\n`),
} = {}) => {
  let stato = leggiSemaforo();
  if (!stato.attivo || stato.mio) return { atteso: false, motivo: stato.motivo };

  scrivi("");
  scrivi(`⏸  PUBBLICAZIONE IN CORSO — «${etichetta}» aspetta.`);
  scrivi(`   Iniziata ${oraLeggibile(stato.inizio)} (${daQuanto(stato.inizio)}), processo ${stato.pid}.`);
  if (stato.commit) scrivi(`   Commit in pubblicazione: ${stato.commit.slice(0, 12)}`);
  scrivi(`   Riparto da solo appena finisce. Attesa massima: ${minuti(limiteMs)}.`);
  scrivi("   Nessun processo viene interrotto: si aspetta e basta.");
  scrivi("");

  registraAttesa(etichetta);
  const scadenzaAttesa = Date.now() + limiteMs;
  try {
    while (Date.now() < scadenzaAttesa) {
      await new Promise((risolvi) => {
        setTimeout(risolvi, Math.min(intervalloMs, Math.max(0, scadenzaAttesa - Date.now())));
      });
      stato = leggiSemaforo();
      if (!stato.attivo || stato.mio) {
        scrivi(`▶  Pubblicazione finita: «${etichetta}» riparte.`);
        return { atteso: true, ripreso: true };
      }
    }
  } finally {
    dimenticaAttesa();
  }

  scrivi("");
  scrivi(`⚠  Ho aspettato ${minuti(limiteMs)} e la pubblicazione risulta ancora in corso`);
  scrivi(`   (processo ${stato.pid}, iniziata ${oraLeggibile(stato.inizio)}).`);
  scrivi(`   «${etichetta}» riparte lo stesso: i due lavori si daranno fastidio.`);
  scrivi("   Se non era vero, controlla con: node scripts/semaforo-pubblicazione.mjs stato");
  scrivi("");
  return { atteso: true, ripreso: false };
};

// ── L'attesa della pubblicazione, prima di partire ───────────────────────────
export const attendiLavoriPesanti = async ({
  limiteMs = numeroDaAmbiente("IMMAGINIA_ATTESA_LAVORI_MS", ATTESA_LAVORI_PREDEFINITA_MS),
  intervalloMs = numeroDaAmbiente("IMMAGINIA_ATTESA_INTERVALLO_MS", INTERVALLO_MS),
  scrivi = (riga) => process.stderr.write(`${riga}\n`),
} = {}) => {
  let lavori = lavoriPesanti();
  if (!lavori.length) return { atteso: false, residui: [] };

  scrivi("");
  scrivi("⏸  Sulla macchina ci sono lavori pesanti: la pubblicazione aspetta che finiscano.");
  for (const lavoro of lavori) scrivi(`   · ${lavoro.nome} (processo ${lavoro.pid})`);
  scrivi(`   Attesa massima: ${minuti(limiteMs)}. Nessun processo viene interrotto.`);
  scrivi("");

  const scadenzaAttesa = Date.now() + limiteMs;
  while (Date.now() < scadenzaAttesa) {
    await new Promise((risolvi) => {
      setTimeout(risolvi, Math.min(intervalloMs, Math.max(0, scadenzaAttesa - Date.now())));
    });
    lavori = lavoriPesanti();
    if (!lavori.length) {
      scrivi("▶  La macchina è libera: la pubblicazione riparte.");
      return { atteso: true, residui: [] };
    }
  }

  scrivi("");
  scrivi(`⚠  Dopo ${minuti(limiteMs)} questi lavori sono ancora in corso:`);
  for (const lavoro of lavori) scrivi(`   · ${lavoro.nome} (processo ${lavoro.pid})`);
  scrivi("   La pubblicazione va avanti lo stesso — la decide Marco, non questo controllo.");
  scrivi("");
  return { atteso: true, residui: lavori };
};

// ── Il comando di stato ──────────────────────────────────────────────────────
export const testoStato = () => {
  const stato = leggiSemaforo();
  const righe = [];
  if (stato.attivo) {
    righe.push("Pubblicazione: IN CORSO");
    righe.push(`  iniziata: ${oraLeggibile(stato.inizio)} (${daQuanto(stato.inizio)})`);
    righe.push(`  commit:   ${stato.commit ? stato.commit.slice(0, 12) : "non indicato"}`);
    righe.push(`  processo: ${stato.pid}${stato.modo ? ` (percorso ${stato.modo})` : ""}`);
    righe.push(`  scade da sola: ${oraLeggibile(stato.scadenza)}`);
  } else {
    const spiegazione = {
      assente: "nessuna pubblicazione in corso",
      scaduto: "c'era un semaforo, ma è scaduto: non blocca più nessuno",
      "processo-morto": "c'era un semaforo, ma il processo che l'aveva acceso è morto: non blocca più nessuno",
      illeggibile: "il file del semaforo è illeggibile: viene ignorato",
    }[stato.motivo] ?? "nessuna pubblicazione in corso";
    righe.push("Pubblicazione: NO");
    righe.push(`  ${spiegazione}`);
  }

  const attese = inAttesa();
  righe.push(`In attesa che finisca: ${attese.length}`);
  for (const attesa of attese) {
    righe.push(`  · ${attesa.etichetta} (processo ${attesa.pid}, ${daQuanto(attesa.da)})`);
  }

  const lavori = lavoriPesanti();
  righe.push(`Lavori pesanti in corso adesso: ${lavori.length}`);
  for (const lavoro of lavori) righe.push(`  · ${lavoro.nome} (processo ${lavoro.pid})`);

  righe.push(`File del semaforo: ${percorsoSemaforo()}`);
  return righe.join("\n");
};

// ── Riga di comando ──────────────────────────────────────────────────────────
const opzione = (argomenti, nome) => {
  const indice = argomenti.indexOf(nome);
  return indice >= 0 ? argomenti[indice + 1] : undefined;
};

const eseguiComando = async (argomenti) => {
  const comando = argomenti[0];
  switch (comando) {
    case "stato": {
      process.stdout.write(`${testoStato()}\n`);
      return 0;
    }
    case "accendi": {
      const pid = Number(opzione(argomenti, "--pid") ?? process.ppid);
      const dati = accendiSemaforo({
        pid,
        commit: opzione(argomenti, "--commit") ?? "",
        modo: opzione(argomenti, "--modo") ?? "",
      });
      process.stdout.write(`SEMAFORO_ACCESO pid=${dati.pid} scadenza=${dati.scadenza}\n`);
      return 0;
    }
    case "spegni": {
      const pid = Number(opzione(argomenti, "--pid") ?? process.ppid);
      const esito = spegniSemaforo({ pid, forza: argomenti.includes("--forza") });
      process.stdout.write(`SEMAFORO_${esito.spento ? "SPENTO" : "INVARIATO"} (${esito.motivo})\n`);
      return 0;
    }
    case "aspetta": {
      const etichetta = argomenti[1] || "lavoro pesante";
      await attendiPubblicazione({ etichetta });
      return 0;
    }
    case "attendi-lavori": {
      await attendiLavoriPesanti();
      return 0;
    }
    default: {
      process.stderr.write(
        [
          "Uso: node scripts/semaforo-pubblicazione.mjs <comando>",
          "  stato                      dice se si sta pubblicando e chi aspetta",
          "  accendi --commit <sha> --pid <pid> --modo <daily|emergency>",
          "  spegni  --pid <pid> [--forza]",
          "  aspetta <etichetta>        aspetta che la pubblicazione finisca",
          "  attendi-lavori             aspetta che i lavori pesanti finiscano",
          "",
        ].join("\n"),
      );
      return 2;
    }
  }
};

const invocatoDaRigaDiComando =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (invocatoDaRigaDiComando) {
  process.exitCode = await eseguiComando(process.argv.slice(2));
}
