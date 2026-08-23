// ─────────────────────────────────────────────────────────────────────────────
// LO SPACE UFFICIALE DI FLUX.1-schnell — la strada, non il ripiego (voce 106, 17/8).
//
// ── PERCHÉ LA GENERAZIONE PASSA DI QUI E NON DAL CLIENT UFFICIALE ───────────
// MISURATO il 17/8/2026 su
// https://huggingface.co/api/models/black-forest-labs/FLUX.1-schnell?expand[]=inferenceProviderMapping :
// il modello ha CINQUE mapping — `nscale`, `fal-ai`, `together`, `replicate`,
// `wavespeed` — e **nessuno** si chiama `hf-inference`. Cioè non esiste una
// strada «inclusa» sul router di Hugging Face: ogni fornitore di quell'elenco è
// un Inference Provider a consumo, e chiamarne uno — nominato, o scelto da
// «auto» — vuol dire spendere.
//
// Lo Space ufficiale è invece ospitato su Hugging Face e attinge alla quota
// ZeroGPU dell'account: è la strada **diretta e gratuita** che la voce chiede,
// ed è anche l'unica che il 16/8 ha generato misure native vere (1216 × 688 e
// 688 × 1216 esatti, commit 83cfc4af).
//
// ── PERCHÉ È UN MODULO A SÉ ────────────────────────────────────────────────
// Perché la rete entri come **parametro**. `generaConSpace` non conosce il
// `fetch` globale: se lo fa dare. È ciò che permette di misurare le tre tappe —
// invio, flusso, scaricamento — senza rete e senza token vero, e di pretendere
// che nessun altro indirizzo venga toccato.
//
// ── IL TOKEN, E LE DUE VIE DA CUI POTEVA USCIRE ────────────────────────────
// Entra come parametro ed esce solo dentro `Authorization`. I motivi di guasto
// sono un'unione chiusa di parole scritte qui dentro, quindi non possono
// contenerlo: non è disciplina, è la forma del tipo.
//
// ⚠️ Ma il 17/8 una revisione indipendente ha trovato DUE vie che aggiravano
// quella forma, e nessuna delle 29 prove di questo modulo le vedeva:
//   1. **l'indirizzo del file**, scelto dal servizio, su cui allegavamo la
//      credenziale senza guardarlo — vedi `indirizzoAttendibile`;
//   2. **il testo d'errore** del servizio, ricopiato tale e quale nel dettaglio
//      del guasto — vedi `ripulisci`.
// Le due protezioni stanno lì, con la loro spiegazione, e le prove che le
// tengono in piedi partono da una risposta OSTILE, non da quella che ci
// aspettiamo: un contratto di rete provato solo col caso onesto non è provato.
// ─────────────────────────────────────────────────────────────────────────────

import { SPACE } from "@/lib/fornitori-immagine";

/**
 * L'indirizzo dello Space ufficiale: un host diverso da quelli a pagamento.
 *
 * ⚠️ Si legge dal contratto invece di riscriverlo: due copie della stessa
 * stringa in due file divergono, e il giorno in cui divergono la riga di
 * registro nomina un indirizzo e la rete ne contatta un altro.
 */
export const SPACE_HOST = SPACE.modello;
export const SPACE_BASE = `https://${SPACE_HOST}`;

/** I passi di diffusione: quattro, come il predefinito dello Space. */
export const PASSI_PREDEFINITI = 4;

// ────────────────────────────────────────────────────────────────────────────────
// UNA SCADENZA NOSTRA, SOTTO QUELLA DELLA PIATTAFORMA (22/8/2026).
//
// ── IL FATTO, MISURATO ──
// Il 22 agosto la generazione ha fallito DIECI volte su dieci in dodici ore.
// Dal registro di Vercel: `504 FUNCTION_INVOCATION_TIMEOUT`, ogni volta
// `Execution Duration 1m / Maximum 1m`. Dal browser: 62,8 · 63,1 · 63,3 · 64,2 ·
// 69,5 secondi. Nessuna sotto i sessanta.
//
// ── PERCHÉ NON SAPEVAMO NIENTE ──
// In questo modulo non c'era **nessun** limite di tempo: le due attese —
// l'invio e la lettura del flusso — duravano finché Vercel non spegneva la
// funzione a 60 secondi. Quando la piattaforma ci spegne non gira nessun
// nostro `catch`, non si scrive nessuna riga di registro, non torna nessun
// motivo. Dieci fallimenti hanno prodotto **zero** informazioni su dove
// fossero finiti i secondi.
//
// ── IL PUNTO NON È FALLIRE PRIMA: È FALLIRE NOI, POTENDO PARLARE ──
// Con una scadenza nostra il guasto torna indietro come esito dichiarato, con
// il suo motivo e i suoi millisecondi. Ogni fallimento futuro insegna qualcosa.
//
// ── I NUMERI, E PERCHÉ QUESTI ──
// Il muro è `maxDuration = 60` in `app/api/[[...route]]/route.ts`. Sotto ci
// stanno TRE tappe di rete più il lavoro che viene dopo — misurare il file con
// sharp, conservarlo, contare la quota, comporre la risposta — e quel lavoro
// oggi non è mai partito, quindi non è mai stato cronometrato.
//   · invio 10 s: è un POST che mette in coda un lavoro. Se non risponde in
//     dieci secondi lo Space è addormentato o sta rifiutando, e aspettare di
//     più non compra niente.
//   · flusso 32 s: è l'attesa vera. FLUX.1-schnell a quattro passi disegna in
//     pochi secondi; tutto il resto è fila su hardware condiviso.
//   · scaricamento 8 s: un webp di qualche centinaio di kB.
// Somma nel caso peggiore: **50 s**, che lascia **10 s** alla parte che deve
// ancora avvenire e alla risposta. Non è un margine largo per eleganza: è la
// misura di ciò che resta da fare dopo che i byte sono arrivati.
//
// ⛔ E NON si alza `maxDuration`: si potrebbe (il piano è Pro, fino a 300) ma
// vorrebbe dire far aspettare cinque minuti prima di dire che è andata male.
// ────────────────────────────────────────────────────────────────────────────────

export interface ScadenzeSpace {
  readonly invioMs: number;
  readonly flussoMs: number;
  readonly scaricamentoMs: number;
}

/** 10 + 32 + 8 = 50 secondi nel caso peggiore, contro un muro a 60. */
export const SCADENZE_SPACE: ScadenzeSpace = {
  invioMs: 10_000,
  flussoMs: 32_000,
  scaricamentoMs: 8_000,
};

/** La somma, esposta perché una prova possa confrontarla col muro invece di fidarsi. */
export const SCADENZA_TOTALE_MS =
  SCADENZE_SPACE.invioMs + SCADENZE_SPACE.flussoMs + SCADENZE_SPACE.scaricamentoMs;

/**
 * Perché una generazione non ha prodotto byte. Parole nostre, elenco chiuso.
 *
 * ⚠️ Sono DODICI e non una sola, e la differenza si paga in assistenza: «l'invio
 * è stato rifiutato» (quota ZeroGPU finita, Space addormentato) e «lo
 * scaricamento è fallito» mandano a fare due cose diverse. Un unico «non ha
 * funzionato» le appiattirebbe, e i registri non saprebbero distinguerle.
 *
 * ⚠️ L'elenco è CHIUSO anche per una seconda ragione, che vale più della prima:
 * queste parole finiscono nella risposta al browser e nei registri. Essendo
 * scritte qui — e non composte con testo che arriva da fuori — un motivo non
 * può contenere una credenziale, un prompt o l'identità di nessuno.
 */
/**
 * ⚠️ È UN ELENCO PRIMA CHE UN TIPO, e non è un vezzo. La prova che pretende
 * «ogni motivo ha la sua frase» aveva l'elenco RICOPIATO a mano dentro di sé, e
 * ne aveva già dimenticato uno (`file-non-attendibile`): quel motivo non è mai
 * stato verificato da nessuno. Scritto qui una volta sola, un motivo nuovo
 * entra nella prova da sé il giorno in cui nasce.
 */
export const MOTIVI_SPACE = [
  "senza-token",
  "misura-non-esprimibile",
  "invio-rifiutato",
  // ⚠️ I TRE «SCADUTO» SONO DISTINTI PER TAPPA, e non uno solo, perché è
  // esattamente la domanda a cui il 22/8 nessuno sapeva rispondere: sapevamo di
  // morire a 60 secondi, non sapevamo DOVE li passavamo. Un unico
  // «tempo-scaduto» rimetterebbe le tre tappe nello stesso silenzio.
  "invio-scaduto",
  "senza-evento",
  "flusso-rifiutato",
  "flusso-scaduto",
  "errore-nel-flusso",
  "senza-file",
  "file-non-attendibile",
  "scaricamento-fallito",
  "scaricamento-scaduto",
] as const;

export type MotivoSpace = (typeof MOTIVI_SPACE)[number];

/**
 * QUANTO È DURATA OGNI TAPPA. `null` = non ci siamo mai arrivati.
 *
 * ⚠️ `null` e `0` sono due cose diverse e il registro le scrive diverse:
 * «non-raggiunta» dice che la tappa non è mai partita, `0ms` direbbe che è
 * partita ed è stata istantanea. Confonderle vorrebbe dire leggere un flusso
 * mai aperto come un flusso velocissimo.
 */
export interface TempiSpace {
  readonly invioMs: number | null;
  readonly flussoMs: number | null;
  readonly scaricamentoMs: number | null;
  readonly totaleMs: number;
  /**
   * L'abbiamo mollata NOI per scadenza.
   *
   * ⚠️ **CORRETTO IL 23/8, leggendo il codice di Gradio 5.43.1 invece di
   * dedurlo.** Qui c'era scritto che il lavoro «può essere ancora in corso»
   * perché «lo Space non ha nessuna rotta per disdire un `event_id` già
   * accettato». La rotta non c'è, ma la disdetta sì, e non serve chiederla:
   * `routes.py` (`queue_data_helper`) chiama `clean_events` appena il client si
   * scollega, e `queueing.py` (`clean_events`, `send_message`) mette
   * `alive = False` sul lavoro e smette di consegnarne i messaggi. Cioè
   * **smettere di ascoltare È annullare**, dal punto di vista del risultato.
   *
   * Quello che resta vero è l'altra metà, ed è la ragione per cui il registro
   * non deve dire «annullato» e basta: la GPU può aver già lavorato, quindi la
   * quota ZeroGPU condivisa può essere stata consumata comunque.
   */
  readonly mollatoDaNoi: boolean;
}

export type EsitoSpace =
  | {
      readonly stato: "arrivata";
      readonly dati: Buffer;
      readonly type: string;
      /** ⚠️ Anche quando va BENE: senza i tempi delle riuscite non esiste un
       * termine di paragone, e «48 secondi» da solo non dice se è tanto. */
      readonly tempi: TempiSpace;
    }
  | {
      readonly stato: "non-arrivata";
      readonly motivo: MotivoSpace;
      readonly tempi: TempiSpace;
      /**
       * Un numero o una frase brevissima che aiuta a leggere il registro: il
       * codice HTTP, o il testo d'errore dello Space troncato. Mai il token —
       * qui non arriva, perché chi costruisce questo campo non ce l'ha.
       */
      readonly dettaglio?: string;
    };

export interface RichiestaSpace {
  readonly prompt: string;
  readonly token: string;
  readonly width: number;
  readonly height: number;
  readonly passi?: number;
  readonly seed?: number;
  readonly randomizzaSeed?: boolean;
}

export interface DipendenzeSpace {
  /** La rete. Entra come parametro apposta: è ciò che rende misurabile tutto. */
  readonly fetch: typeof fetch;
  /**
   * L'orologio. Entra come parametro per la stessa ragione della rete: una
   * prova che vuole affermare «questa tappa è durata 1234 ms» non può
   * aspettare 1234 ms veri, e una misura che si può solo guardare passare non
   * è una misura verificabile.
   */
  readonly adesso?: () => number;
  /**
   * Le scadenze. Si possono abbassare a millisecondi in una prova: è ciò che
   * permette di far scattare davvero il tempo scaduto invece di simularlo.
   */
  readonly scadenze?: ScadenzeSpace;
}

/** Le frasi che una persona può leggere. In italiano, come il resto della pagina. */
const FRASI: Record<MotivoSpace, string> = {
  "senza-token":
    "il servizio di generazione non è configurato: riprova più tardi.",
  "misura-non-esprimibile":
    "quella proporzione non è fra quelle che il servizio sa generare, e non te la consegniamo ritagliata.",
  "invio-rifiutato":
    "il generatore gratuito non ha accettato la richiesta: di solito è la quota condivisa esaurita. Riprova fra qualche minuto.",
  "invio-scaduto":
    "il generatore non ha nemmeno preso in carico la richiesta entro il tempo che gli diamo: di solito il servizio gratuito è addormentato. Riprova fra qualche minuto.",
  "senza-evento":
    "il generatore ha risposto senza aprire il lavoro: riprova fra qualche minuto.",
  "flusso-rifiutato":
    "il generatore ha aperto il lavoro ma non ne ha dato notizia: riprova fra qualche minuto.",
  // ⚠️ QUESTA FRASE È STATA CORRETTA IL 23/8, e la correzione toglie una
  // promessa che il codice di Gradio smentisce. Diceva «il lavoro può essere
  // ancora in corso dall'altra parte»: non è così. Quando smettiamo di
  // ascoltare, il servitore esegue `clean_events`, che mette `alive = False`
  // sul lavoro — e da quel momento nessun messaggio di quel lavoro viene più
  // consegnato a nessuno (`queueing.py`, `send_message`). Quello che stava
  // disegnando, se stava disegnando, va perso. La quota condivisa invece può
  // essere già stata spesa: le due cose non si annullano, e si dicono
  // tutt'e due.
  "flusso-scaduto":
    "il generatore ha preso in carico il disegno e non l'ha finito nel tempo in cui possiamo restare in ascolto: è la fila del servizio gratuito. Quando smettiamo di ascoltare, il generatore chiude il lavoro — quindi quel disegno è perso, anche se la quota condivisa può essere stata spesa lo stesso. Riprova fra un minuto.",
  "errore-nel-flusso":
    "il generatore si è interrotto durante il disegno: riprova fra qualche minuto.",
  "senza-file":
    "il generatore ha finito senza consegnare nessuna immagine: riprova fra qualche minuto.",
  "file-non-attendibile":
    "il generatore ha indicato l'immagine in un posto che non è il suo: non l'abbiamo scaricata, e non ti consegniamo un file di cui non sappiamo la provenienza.",
  "scaricamento-fallito":
    "l'immagine è stata prodotta ma non siamo riusciti a scaricarla: riprova fra qualche minuto.",
  "scaricamento-scaduto":
    "l'immagine è stata disegnata ma lo scaricamento non è finito nel tempo che possiamo aspettare: riprova fra qualche minuto.",
};

// ─────────────────────────────────────────────────────────────────────────────
// RIPULIRE IL TESTO CHE ARRIVA DA UN ALTRO SERVIZIO.
//
// Il flusso porta frasi scritte da terzi, e quelle frasi finiscono nella
// risposta al browser e nei registri. Due cose non devono poterci passare:
//
//   · **la credenziale**, se il servizio ce la rimanda indietro. Un errore che
//     cita l'intestazione ricevuta è la cosa più normale del mondo — e a quel
//     punto saremmo NOI a scrivere il token in un registro, dove resta;
//   · i **caratteri di controllo**, che in un terminale spostano il cursore e
//     colorano il testo. Con quelli una riga di registro si falsifica: si
//     riscrive sopra, o si nasconde ciò che viene dopo.
//
// ⚠️ L'ORDINE NON È INDIFFERENTE: prima si toglie il token, POI si tronca. Al
// contrario, un taglio a metà segreto lascerebbe fuori un pezzo di credenziale
// e la ricerca del token intero non lo troverebbe più — una prova verde su un
// dato ancora sensibile.
// ─────────────────────────────────────────────────────────────────────────────

/** Quanto lungo può essere il testo di terzi che ci portiamo dietro. */
const TAGLIO_DETTAGLIO = 80;

const SEGNAPOSTO_CREDENZIALE = "[credenziale rimossa]";

/** Via i caratteri di controllo, e gli spazi ripetuti che restano al loro posto. */
export const senzaControlli = (testo: string): string =>
  testo
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Via la credenziale, se il servizio ce l'ha rimandata indietro. */
const senzaCredenziale = (testo: string, token: string): string =>
  token ? testo.split(token).join(SEGNAPOSTO_CREDENZIALE) : testo;

/** Le tre cose in fila, nell'ordine che conta. */
const ripulisci = (testo: string, token: string): string =>
  senzaControlli(senzaCredenziale(testo, token)).slice(0, TAGLIO_DETTAGLIO);

/**
 * La frase da mostrare, con il motivo in coda fra parentesi.
 *
 * ⚠️ Il motivo in chiaro serve a chi riceve la segnalazione: «non ha
 * funzionato» costringe a indovinare, `(invio-rifiutato)` dice dove guardare.
 * È una parola dell'unione chiusa qui sopra, quindi non può essere un segreto.
 */
export const spiegaGuastoSpace = (
  motivo: MotivoSpace,
  dettaglio?: string,
): string => {
  // ⚠️ Si ripulisce ANCHE qui, e non è una ripetizione inutile: chi chiama
  // questa funzione può essere codice futuro che il dettaglio se lo costruisce
  // da sé, senza passare da `ripulisci`. La riga di registro non deve poter
  // contenere caratteri che riscrivono il terminale, chiunque l'abbia composta.
  const pulito = dettaglio ? senzaControlli(dettaglio) : "";
  return `${FRASI[motivo]} (${motivo}${pulito ? `: ${pulito}` : ""})`;
};

// ─────────────────────────────────────────────────────────────────────────────
// LA RIGA CHE DICE DOVE SONO FINITI I SECONDI (22/8/2026).
//
// Estende la famiglia `[immagini] …` che il progetto già scrive e che sappiamo
// leggere nei registri di esecuzione di Vercel — accanto a `[immagini]
// fornitore=…` e `[immagini] esito=ambiguo`. Si cerca per `[immagini] tempi`.
//
// ⚠️ NON PUÒ CONTENERE LA CREDENZIALE, e non per disciplina: prende un
// `EsitoSpace` e ne legge SOLO numeri e parole dell'unione chiusa. Il campo
// `dettaglio` — l'unico che porta testo scritto da altri — non entra qui
// dentro. Non è che ci si ricorda di ripulirlo: non lo si tocca proprio.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * In quale delle due fasi è stata scritta questa riga.
 *
 * ⚠️ Serve perché `invio=non-raggiunta` vuol dire due cose opposte a seconda di
 * chi scrive: in una generazione tutta in una volta vuol dire «non siamo
 * nemmeno partiti»; in un ritiro vuol dire «l'invio è avvenuto prima, in
 * un'altra chiamata, ed è cronometrato in un'altra riga». Senza questa parola
 * chi legge il registro non può distinguerle.
 */
export type FaseSpace = "unica" | "accodamento" | "ritiro";

export const rigaDeiTempi = (
  esito: EsitoSpace | EsitoAccodamento,
  fase: FaseSpace = "unica",
): string => {
  // ⚠️ `null` non diventa `0`: vedi `TempiSpace`. Una tappa mai raggiunta e una
  // tappa istantanea sono due letture opposte dello stesso registro.
  const ms = (v: number | null): string => (v === null ? "non-raggiunta" : `${v}ms`);
  const { tempi } = esito;
  return (
    `[immagini] tempi fase=${fase} fornitore=${SPACE.id} modello=${SPACE_HOST} ` +
    `invio=${ms(tempi.invioMs)} flusso=${ms(tempi.flussoMs)} ` +
    `scaricamento=${ms(tempi.scaricamentoMs)} totale=${tempi.totaleMs}ms ` +
    `esito=${esito.stato} ` +
    `motivo=${
      esito.stato === "arrivata" || esito.stato === "accodato"
        ? "nessuno"
        : esito.motivo
    } ` +
    // ⚠️ «forse-ancora-in-corso» e non «annullato»: mollare l'ascolto non
    // disdice niente, e la quota ZeroGPU può essere stata consumata lo stesso.
    `lavoro-dall-altra-parte=${
      tempi.mollatoDaNoi ? "forse-ancora-in-corso" : "non-mollato-da-noi"
    }`
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// L'INDIRIZZO DEL FILE ARRIVA DAL SERVIZIO, E NOI CI ALLEGHIAMO LA CREDENZIALE.
//
// ⚠️ È IL PUNTO PIÙ PERICOLOSO DI TUTTO IL MODULO, e per un giorno è stato
// scoperto. Il flusso dichiara dove sta l'immagine; quel campo lo sceglie lo
// Space, non noi; e su quell'indirizzo partiva un `fetch` **con
// `Authorization: Bearer <HF_TOKEN>`**. Bastava una risposta ostile — servizio
// compromesso, proxy in mezzo, aggiornamento sbagliato — con
// `"url": "https://evil.example/steal"`, e il token di produzione se ne andava
// da noi verso quel server, in chiaro, spedito volontariamente.
//
// ── COME SI VERIFICA, E COME NON SI VERIFICA ────────────────────────────────
// L'indirizzo si SMONTA con il parser di URL e si confronta pezzo per pezzo.
// **Mai per sottostringa.** `includes(SPACE_HOST)` e `endsWith(SPACE_HOST)`
// sono la trappola in persona:
//   · `https://<space>.evil.example/…` CONTIENE il nome giusto;
//   · `https://evil-<space>/…` FINISCE col nome giusto;
//   · `https://<space>@evil.example/…` COMINCIA col nome giusto — e l'host vero
//     è quello dopo la chiocciola, che è la parte che nessuno legge.
//
// I cinque controlli, e cosa fermano:
//   1. `https:` — su `http:` la credenziale viaggerebbe in chiaro;
//   2. hostname ESATTAMENTE quello dello Space — prefissi, suffissi e domini
//      omonimi cadono qui, per confronto di uguaglianza;
//   3. nessuna userinfo — è il travestimento descritto sopra;
//   4. porta standard — un'altra porta sullo stesso nome è un altro servizio;
//   5. il percorso dei file — e si guarda il pathname NORMALIZZATO, quindi un
//      `/../../` che risale non è più dentro quel percorso e viene fermato.
// ─────────────────────────────────────────────────────────────────────────────

/** Il percorso da cui lo Space serve i file prodotti. */
export const PERCORSO_DEI_FILE = "/gradio_api/file=";

/**
 * L'indirizzo normalizzato se è davvero un file dello Space, altrimenti `null`.
 *
 * `null` non è un dettaglio da ingoiare: chi chiama deve **fermarsi**, perché
 * l'alternativa è spedire la credenziale a uno sconosciuto.
 */
export const indirizzoAttendibile = (grezzo: string): string | null => {
  let url: URL;
  try {
    url = new URL(grezzo);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  // Uguaglianza, non somiglianza. `hostname` è già normalizzato in minuscolo e
  // senza la porta dal parser, quindi il confronto è fra due nomi interi.
  if (url.hostname !== SPACE_HOST) return null;
  if (url.username !== "" || url.password !== "") return null;
  // Vuota vuol dire «la standard per lo schema», cioè 443. Qualunque altra è
  // un servizio diverso che gira sulla stessa macchina.
  if (url.port !== "") return null;
  if (!url.pathname.startsWith(PERCORSO_DEI_FILE)) return null;
  return url.href;
};

/** Un blocco del flusso: l'evento dichiarato e la riga di dati che lo segue. */
interface BloccoSse {
  readonly evento: string;
  readonly dati: string;
}

/**
 * Il flusso di Gradio, letto per BLOCCHI e non riga per riga.
 *
 * ⚠️ La versione precedente scorreva soltanto le righe `data:` e ignorava le
 * righe `event:`. Con `event: error` seguito da `data: null` non trovava
 * nessun file e usciva come se il lavoro non avesse prodotto niente: lo stesso
 * silenzio di un flusso vuoto, per due guasti diversi. Il nome dell'evento è
 * l'unica cosa che distingue «si è rotto» da «non ha consegnato».
 */
export const leggiFlusso = (testo: string): readonly BloccoSse[] => {
  const blocchi: BloccoSse[] = [];
  let evento = "message";
  for (const riga of testo.split("\n")) {
    const pulita = riga.trimEnd();
    if (pulita.startsWith("event:")) {
      evento = pulita.slice("event:".length).trim();
      continue;
    }
    if (pulita.startsWith("data:")) {
      blocchi.push({ evento, dati: pulita.slice("data:".length).trim() });
    }
  }
  return blocchi;
};

/**
 * L'indirizzo che il blocco DICHIARA, ancora grezzo e ancora da non credere.
 *
 * ⚠️ Qui non si valida niente, e non è una dimenticanza: «il blocco non nomina
 * nessun file» e «il blocco nomina un file che non è nostro» sono due esiti
 * diversi, e mescolarli farebbe uscire dal ciclo un `senza-file` proprio nel
 * caso in cui qualcuno sta cercando di farci spedire la credenziale altrove.
 * Prima si scopre CHE COSA è stato dichiarato, poi si giudica.
 */
const fileDichiarato = (blocco: BloccoSse): string | null => {
  let letto: unknown;
  try {
    letto = JSON.parse(blocco.dati);
  } catch {
    return null;
  }
  const file = Array.isArray(letto) ? letto[0] : null;
  if (!file || typeof file !== "object") return null;
  const { url, path } = file as { url?: unknown; path?: unknown };
  if (typeof url === "string" && url) return url;
  // ⚠️ Anche questo passa dalla stessa verifica, benché l'host lo mettiamo noi:
  // il PERCORSO lo sceglie il servizio, e un `/../../` risale fino a uscire dal
  // percorso dei file. L'host giusto non basta a rendere legittima la richiesta.
  if (typeof path === "string" && path) {
    return `${SPACE_BASE}${PERCORSO_DEI_FILE}${path}`;
  }
  return null;
};

/**
 * Il testo d'errore dello Space, corto, senza credenziale e senza caratteri che
 * riscrivono un terminale.
 *
 * ⚠️ Ottanta caratteri e non di più: la frase completa passa da
 * `ottieniImmagine`, che taglia a 200. Un dettaglio più lungo si porterebbe via
 * la frase in italiano e lascerebbe alla persona solo un moncone inglese.
 */
const dettaglioDiErrore = (
  blocco: BloccoSse,
  token: string,
): string | undefined => {
  const grezzo = blocco.dati.trim();
  if (!grezzo || grezzo === "null") return undefined;
  let testo = grezzo;
  try {
    const letto: unknown = JSON.parse(grezzo);
    if (typeof letto === "string" && letto) testo = letto;
  } catch {
    /* non è JSON: si usa il testo così com'è */
  }
  const pulito = ripulisci(testo, token);
  return pulito || undefined;
};

// ─────────────────────────────────────────────────────────────────────────────
// LE DUE FASI — ACCODARE, POI RITIRARE (23/8/2026, voce del muro dei 60 s).
//
// ── IL FATTO ──
// La piattaforma spegne una funzione a 60 secondi (`maxDuration` in
// `app/api/[[...route]]/route.ts`). Finché invio, attesa, scaricamento e
// consegna stavano in UNA sola chiamata, quei 60 secondi si dividevano fra
// tutte e quattro: la scadenza dell'attesa era 32 s, e ogni disegno più lento
// di così non poteva essere consegnato nemmeno in linea di principio.
//
// ── LA FORMA ──
// Gradio ha già due passi separati, e sono questi:
//   1. `POST /gradio_api/call/infer` → risponde con un `event_id`. È un invio,
//      non un'attesa: torna in un attimo. → `accodaSuSpace`
//   2. `GET  /gradio_api/call/infer/<event_id>` → il flusso con il risultato.
//      È l'attesa vera, e adesso ha una chiamata tutta sua. → `ritiraDaSpace`
// Ognuna delle due entra in una richiesta HTTP diversa, quindi ognuna ha i suoi
// 60 secondi interi: l'attesa passa da 32 s a 42 s, e l'invio non le toglie più
// niente.
//
// ── ⚠️ E PERCHÉ NON SI PUÒ INTERROGARE PIÙ VOLTE ──
// Verrebbe naturale spezzare ancora: chiedere «è pronto?» ogni dieci secondi
// finché non lo è, e superare così i 60 secondi in totale. **Non funziona, ed è
// una cosa MISURATA sul codice di Gradio 5.43.1** — la versione che lo Space
// dichiara nel suo `/config` — non una supposizione:
//
//   · `routes.py`, `queue_data_helper`: appena il client si scollega, il
//     servitore esegue `await blocks._queue.clean_events(session_hash=…)`;
//   · `queueing.py`, `clean_events`: quella funzione mette `job.alive = False`
//     sui lavori attivi e toglie dalla coda quelli non ancora partiti;
//   · `queueing.py`, `send_message`: `if not event.alive: return` — dopo di
//     che, **nessun messaggio di quel lavoro viene più consegnato a nessuno.**
//
// Cioè: **smettere di ascoltare non è una pausa, è una disdetta.** Riaprire il
// flusso sullo stesso `event_id` non ritroverebbe il lavoro; resterebbe in
// ascolto di una coda in cui non arriverà mai più niente, fino alla propria
// scadenza. Un giro di interrogazioni ripetute non sarebbe «aspettare di più»:
// sarebbe far aspettare la persona una seconda volta per niente.
//
// Perciò il ritiro è UNO, ed è lungo. Se scade, la frase lo dice com'è —
// vedi `flusso-scaduto` fra le `FRASI`.
// ─────────────────────────────────────────────────────────────────────────────

/** Le scadenze quando le due fasi sono due chiamate diverse. */
export const SCADENZE_RITIRO: ScadenzeSpace = {
  // L'accodamento sta da solo dentro i suoi 60 s: dieci bastano e avanzano.
  invioMs: 10_000,
  // ⚠️ I NUMERI DEL RITIRO, E PERCHÉ QUESTI. Il muro è 60 s. Dentro la stessa
  // chiamata devono starci l'attesa, lo scaricamento del file, la misura con
  // sharp, la conservazione e la risposta. 42 + 7 = 49 s lasciano **11 s** a
  // ciò che viene dopo i byte. Non è margine per eleganza: la conservazione
  // scrive su uno spazio remoto e sul database, e nessuno l'ha mai cronometrata
  // in produzione perché fin qui non ci si arrivava mai.
  flussoMs: 42_000,
  scaricamentoMs: 7_000,
};

/** Quanto può durare al massimo una chiamata di ritiro, prima della consegna. */
export const SCADENZA_RITIRO_MS =
  SCADENZE_RITIRO.flussoMs + SCADENZE_RITIRO.scaricamentoMs;

/**
 * L'esito della PRIMA fase: il lavoro è stato accettato, oppure no.
 *
 * ⚠️ «Accodato» non vuol dire «riuscito»: vuol dire che lo Space ha aperto un
 * lavoro e ci ha dato il suo nome. Quello che ne esce si sa solo dopo, e da
 * un'altra chiamata.
 */
export type EsitoAccodamento =
  | {
      readonly stato: "accodato";
      /** Il nome del lavoro dall'altra parte. Serve a ritirarlo. */
      readonly evento: string;
      /**
       * Il codice con cui lo Space ha ACCETTATO il lavoro.
       *
       * ⚠️ Viaggia fino alla seconda fase perché lì serve a scrivere la riga
       * dell'esito ambiguo (`rigaDiEventoAmbiguo`), che esiste per riconciliare
       * la spesa: un lavoro accettato e mai arrivato non viene conteggiato alla
       * persona ma può essere costato lo stesso. Senza questo numero quella
       * riga direbbe «nessuna-risposta» di un invio che una risposta l'ha
       * avuta, cioè scriverebbe nel registro una cosa falsa.
       */
      readonly codice: number;
      readonly tempi: TempiSpace;
    }
  | {
      readonly stato: "non-accodato";
      readonly motivo: MotivoSpace;
      readonly tempi: TempiSpace;
      readonly dettaglio?: string;
    };

/** Che cosa serve per ritirare: il nome del lavoro e la credenziale. */
export interface RichiestaRitiro {
  readonly evento: string;
  readonly token: string;
}

/**
 * IL CRONOMETRO, condiviso dalle due fasi.
 *
 * ⚠️ `stato` è mutabile apposta: `tempi()` lo fotografa nell'istante in cui
 * viene chiamato, ed è la ragione per cui `mollata()` alza il suo bit **prima**
 * di costruire l'esito. Invertire le due cose scriverebbe nel registro
 * «non-mollato-da-noi» proprio nel caso in cui l'abbiamo mollata.
 */
interface StatoDeiTempi {
  invioMs: number | null;
  flussoMs: number | null;
  scaricamentoMs: number | null;
  mollatoDaNoi: boolean;
}

interface Cronometro {
  readonly stato: StatoDeiTempi;
  readonly tempi: () => TempiSpace;
  /** Il dettaglio ripulito. **Ogni** testo di terzi passa di qui. */
  readonly detto: (dettaglio?: string) => string | undefined;
  /** Alza `mollatoDaNoi` e restituisce la frase da mettere nel dettaglio. */
  readonly mollata: (limite: number) => string;
}

const creaCronometro = (adesso: () => number, token: string): Cronometro => {
  // Parte PRIMA di qualunque controllo: anche «senza token» ha un totale, e un
  // totale di 0 ms è già un'informazione (dice che non abbiamo aspettato).
  const partenza = adesso();
  const stato: StatoDeiTempi = {
    invioMs: null,
    flussoMs: null,
    scaricamentoMs: null,
    mollatoDaNoi: false,
  };
  return {
    stato,
    tempi: () => ({ ...stato, totaleMs: adesso() - partenza }),
    detto: (dettaglio) => (dettaglio ? ripulisci(dettaglio, token) : undefined),
    mollata: (limite) => {
      stato.mollatoDaNoi = true;
      return `mollata da noi dopo ${limite} ms`;
    },
  };
};

/**
 * FASE 1 — l'invio. Mette in coda il lavoro e torna il suo nome.
 *
 * I parametri sono POSIZIONALI, e l'ordine è il contratto:
 * infer(prompt, seed, randomize_seed, width, height, num_inference_steps)
 *
 * ⚠️ UNA SOLA VOLTA, SEMPRE. Non c'è nessun ciclo di tentativi qui dentro: un
 * guasto torna indietro con il suo motivo e chi chiama decide. Una riprova
 * automatica consumerebbe due volte la quota ZeroGPU — che è condivisa con
 * tutti gli altri utenti dell'account — per un lavoro che magari è già stato
 * accettato.
 */
export const accodaSuSpace = async (
  richiesta: RichiestaSpace,
  {
    fetch: rete,
    adesso = () => Date.now(),
    scadenze = SCADENZE_SPACE,
  }: DipendenzeSpace,
): Promise<EsitoAccodamento> => {
  const cron = creaCronometro(adesso, richiesta.token);
  const no = (motivo: MotivoSpace, dettaglio?: string): EsitoAccodamento => ({
    stato: "non-accodato",
    motivo,
    dettaglio: cron.detto(dettaglio),
    tempi: cron.tempi(),
  });

  // ⚠️ PRIMA DI TOCCARE LA RETE. Senza credenziale non si parte: una chiamata
  // anonima allo Space non è «un tentativo in più», è una richiesta che finisce
  // nella coda pubblica a nome di nessuno.
  if (!richiesta.token) return no("senza-token");

  // ⚠️ LA SVEGLIA SI CHIEDE A SÉ STESSA SE HA SUONATO, e non si indovina dal
  // testo dell'errore. `fetch` interrotto solleva un oggetto la cui forma
  // dipende dalla libreria, dalla versione e — qui — dal `fetch` che ci è stato
  // iniettato: leggere `err.name === "TimeoutError"` sarebbe una diagnosi
  // fondata su una stringa che nessuno ci garantisce. `sveglia.aborted` è
  // invece il nostro stesso segnale, e risponde alla domanda esatta: «sono
  // stato io a mollare?».
  const inizio = adesso();
  const sveglia = AbortSignal.timeout(scadenze.invioMs);
  let invio: Response;
  try {
    invio = await rete(`${SPACE_BASE}/gradio_api/call/infer`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${richiesta.token}`,
      },
      signal: sveglia,
      body: JSON.stringify({
        data: [
          richiesta.prompt,
          richiesta.seed ?? 0,
          richiesta.randomizzaSeed ?? true,
          richiesta.width,
          richiesta.height,
          richiesta.passi ?? PASSI_PREDEFINITI,
        ],
      }),
    });
  } catch {
    cron.stato.invioMs = adesso() - inizio;
    if (sveglia.aborted) {
      return no("invio-scaduto", cron.mollata(scadenze.invioMs));
    }
    return no("invio-rifiutato", "rete-interrotta");
  }
  if (!invio.ok) {
    cron.stato.invioMs = adesso() - inizio;
    return no("invio-rifiutato", String(invio.status));
  }

  let evento: string | undefined;
  try {
    ({ event_id: evento } = (await invio.json()) as { event_id?: string });
  } catch {
    cron.stato.invioMs = adesso() - inizio;
    // Anche la lettura del corpo sta sotto la stessa sveglia: se è scaduta lì,
    // la notizia è il tempo, non il JSON illeggibile.
    if (sveglia.aborted) {
      return no("invio-scaduto", cron.mollata(scadenze.invioMs));
    }
    // Una risposta che non è JSON è indistinguibile da una senza lavoro aperto:
    // in tutti e due i casi non abbiamo un evento da seguire.
    return no("senza-evento", "risposta-illeggibile");
  }
  cron.stato.invioMs = adesso() - inizio;
  if (!evento) return no("senza-evento");
  return { stato: "accodato", evento, codice: invio.status, tempi: cron.tempi() };
};

/**
 * FASE 2 — l'attesa e lo scaricamento. **È la tappa che ci ammazzava.**
 *
 * ⚠️ `.text()` è il punto: aspetta che il flusso FINISCA. La sveglia copre
 * anche quella lettura, perché copre la richiesta intera — corpo compreso — e
 * non solo l'apertura della connessione. Metterla solo sull'apertura avrebbe
 * lasciato l'attesa vera esattamente dove stava: senza limite.
 */
export const ritiraDaSpace = async (
  { evento, token }: RichiestaRitiro,
  {
    fetch: rete,
    adesso = () => Date.now(),
    scadenze = SCADENZE_SPACE,
  }: DipendenzeSpace,
): Promise<EsitoSpace> => {
  const cron = creaCronometro(adesso, token);
  const guasto = (motivo: MotivoSpace, dettaglio?: string): EsitoSpace => ({
    stato: "non-arrivata",
    motivo,
    dettaglio: cron.detto(dettaglio),
    tempi: cron.tempi(),
  });

  if (!token) return guasto("senza-token");
  // Un ritiro senza nome del lavoro non è un ritiro: è la stessa mancanza che
  // l'invio chiama «senza-evento», e si chiama allo stesso modo perché chi
  // legge il registro non deve imparare due parole per la stessa cosa.
  if (!evento) return guasto("senza-evento", "lavoro-senza-nome");

  const autorizzazione = `Bearer ${token}`;

  // ── L'ATTESA ──────────────────────────────────────────────────────────────
  const inizioFlusso = adesso();
  const svegliaFlusso = AbortSignal.timeout(scadenze.flussoMs);
  let testoDelFlusso: string;
  try {
    const flusso = await rete(`${SPACE_BASE}/gradio_api/call/infer/${evento}`, {
      headers: { Authorization: autorizzazione },
      signal: svegliaFlusso,
    });
    if (!flusso.ok) {
      cron.stato.flussoMs = adesso() - inizioFlusso;
      return guasto("flusso-rifiutato", String(flusso.status));
    }
    testoDelFlusso = await flusso.text();
    cron.stato.flussoMs = adesso() - inizioFlusso;
  } catch {
    cron.stato.flussoMs = adesso() - inizioFlusso;
    if (svegliaFlusso.aborted) {
      return guasto("flusso-scaduto", cron.mollata(scadenze.flussoMs));
    }
    return guasto("flusso-rifiutato", "rete-interrotta");
  }

  const blocchi = leggiFlusso(testoDelFlusso);

  // Il file si cerca dall'ULTIMO blocco: l'anteprima intermedia di Gradio ha la
  // stessa forma di quella finale, e prendere la prima consegnerebbe l'immagine
  // a metà disegno.
  let dichiarato: string | null = null;
  for (let i = blocchi.length - 1; i >= 0 && dichiarato === null; i -= 1) {
    dichiarato = fileDichiarato(blocchi[i]);
  }

  if (dichiarato === null) {
    // ⚠️ Nessun file: l'errore dichiarato vale più del silenzio. Se lo Space ha
    // detto «error», è quella la notizia, non «non ha consegnato».
    const rotto = blocchi.find((b) => b.evento === "error");
    return rotto
      ? {
          stato: "non-arrivata",
          motivo: "errore-nel-flusso",
          dettaglio: dettaglioDiErrore(rotto, token),
          tempi: cron.tempi(),
        }
      : { stato: "non-arrivata", motivo: "senza-file", tempi: cron.tempi() };
  }

  // ⚠️ QUI, PRIMA DI ALLEGARE LA CREDENZIALE. Il perché sta sopra
  // `indirizzoAttendibile`. Non è un controllo di igiene: è l'unica cosa fra
  // una risposta ostile e il nostro token.
  const indirizzo = indirizzoAttendibile(dichiarato);
  if (!indirizzo) {
    // Nel dettaglio va il NOME dell'host rifiutato, non l'indirizzo intero: chi
    // legge il registro deve capire dove voleva mandarci, senza che ci si
    // ricopi dentro un percorso scelto da un estraneo.
    let dove = "indirizzo-illeggibile";
    try {
      dove = new URL(dichiarato).host;
    } catch {
      /* non era nemmeno un indirizzo: resta la parola qui sopra */
    }
    return guasto("file-non-attendibile", dove);
  }

  // ── LO SCARICAMENTO ───────────────────────────────────────────────────────
  const inizioScaricamento = adesso();
  const svegliaFile = AbortSignal.timeout(scadenze.scaricamentoMs);
  try {
    const file = await rete(indirizzo, {
      headers: { Authorization: autorizzazione },
      signal: svegliaFile,
    });
    if (!file.ok) {
      cron.stato.scaricamentoMs = adesso() - inizioScaricamento;
      return guasto("scaricamento-fallito", String(file.status));
    }
    // ⚠️ I BYTE, non un data URL: la consegna deve poter MISURARE il file. È
    // l'invariante da cui nasce tutta la voce 106.
    const dati = Buffer.from(await file.arrayBuffer());
    cron.stato.scaricamentoMs = adesso() - inizioScaricamento;
    return {
      stato: "arrivata",
      dati,
      type: file.headers.get("content-type") || "image/webp",
      tempi: cron.tempi(),
    };
  } catch {
    cron.stato.scaricamentoMs = adesso() - inizioScaricamento;
    if (svegliaFile.aborted) {
      return guasto("scaricamento-scaduto", cron.mollata(scadenze.scaricamentoMs));
    }
    return guasto("scaricamento-fallito", "rete-interrotta");
  }
};

/**
 * Le due fasi UNA DIETRO L'ALTRA, dentro la stessa chiamata.
 *
 * ⚠️ Resta perché la barra dell'editor genera ancora così, e perché è la forma
 * su cui sta il banco di prova delle proporzioni. **Non è la strada consigliata
 * per una superficie nuova**: dentro una sola richiesta HTTP le due attese si
 * dividono gli stessi 60 secondi, che è il difetto da cui nasce la separazione.
 *
 * I tempi delle due fasi si RICUCIONO in un oggetto solo: chi legge il registro
 * deve vedere le tre tappe come le ha sempre viste.
 */
export const generaConSpace = async (
  richiesta: RichiestaSpace,
  dipendenze: DipendenzeSpace,
): Promise<EsitoSpace> => {
  const accodato = await accodaSuSpace(richiesta, dipendenze);
  if (accodato.stato === "non-accodato") {
    return {
      stato: "non-arrivata",
      motivo: accodato.motivo,
      dettaglio: accodato.dettaglio,
      tempi: accodato.tempi,
    };
  }
  const ritirato = await ritiraDaSpace(
    { evento: accodato.evento, token: richiesta.token },
    dipendenze,
  );
  const tempi: TempiSpace = {
    ...ritirato.tempi,
    // L'invio è avvenuto nella prima fase: è lì che è stato cronometrato.
    invioMs: accodato.tempi.invioMs,
    totaleMs: accodato.tempi.totaleMs + ritirato.tempi.totaleMs,
  };
  return ritirato.stato === "arrivata"
    ? { ...ritirato, tempi }
    : { ...ritirato, tempi };
};
