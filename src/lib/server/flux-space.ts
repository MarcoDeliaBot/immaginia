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

/**
 * Perché una generazione non ha prodotto byte. Parole nostre, elenco chiuso.
 *
 * ⚠️ Sono NOVE e non una sola, e la differenza si paga in assistenza: «l'invio
 * è stato rifiutato» (quota ZeroGPU finita, Space addormentato) e «lo
 * scaricamento è fallito» mandano a fare due cose diverse. Un unico «non ha
 * funzionato» le appiattirebbe, e i registri non saprebbero distinguerle.
 *
 * ⚠️ L'elenco è CHIUSO anche per una seconda ragione, che vale più della prima:
 * queste parole finiscono nella risposta al browser e nei registri. Essendo
 * scritte qui — e non composte con testo che arriva da fuori — un motivo non
 * può contenere una credenziale, un prompt o l'identità di nessuno.
 */
export type MotivoSpace =
  | "senza-token"
  | "misura-non-esprimibile"
  | "invio-rifiutato"
  | "senza-evento"
  | "flusso-rifiutato"
  | "errore-nel-flusso"
  | "senza-file"
  | "file-non-attendibile"
  | "scaricamento-fallito";

export type EsitoSpace =
  | { readonly stato: "arrivata"; readonly dati: Buffer; readonly type: string }
  | {
      readonly stato: "non-arrivata";
      readonly motivo: MotivoSpace;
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
}

/** Le frasi che una persona può leggere. In italiano, come il resto della pagina. */
const FRASI: Record<MotivoSpace, string> = {
  "senza-token":
    "il servizio di generazione non è configurato: riprova più tardi.",
  "misura-non-esprimibile":
    "quella proporzione non è fra quelle che il servizio sa generare, e non te la consegniamo ritagliata.",
  "invio-rifiutato":
    "il generatore gratuito non ha accettato la richiesta: di solito è la quota condivisa esaurita. Riprova fra qualche minuto.",
  "senza-evento":
    "il generatore ha risposto senza aprire il lavoro: riprova fra qualche minuto.",
  "flusso-rifiutato":
    "il generatore ha aperto il lavoro ma non ne ha dato notizia: riprova fra qualche minuto.",
  "errore-nel-flusso":
    "il generatore si è interrotto durante il disegno: riprova fra qualche minuto.",
  "senza-file":
    "il generatore ha finito senza consegnare nessuna immagine: riprova fra qualche minuto.",
  "file-non-attendibile":
    "il generatore ha indicato l'immagine in un posto che non è il suo: non l'abbiamo scaricata, e non ti consegniamo un file di cui non sappiamo la provenienza.",
  "scaricamento-fallito":
    "l'immagine è stata prodotta ma non siamo riusciti a scaricarla: riprova fra qualche minuto.",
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

/**
 * Le tre tappe dello Space: invio, flusso, scaricamento.
 *
 * ⚠️ UNA SOLA GENERAZIONE, SEMPRE. Non c'è nessun ciclo di tentativi qui
 * dentro: un guasto torna indietro con il suo motivo e chi chiama decide. Una
 * riprova automatica consumerebbe due volte la quota ZeroGPU — che è condivisa
 * con tutti gli altri utenti dell'account — per un lavoro che magari è già
 * stato disegnato.
 */
export const generaConSpace = async (
  richiesta: RichiestaSpace,
  { fetch: rete }: DipendenzeSpace,
): Promise<EsitoSpace> => {
  // ⚠️ PRIMA DI TOCCARE LA RETE. Senza credenziale non si parte: una chiamata
  // anonima allo Space non è «un tentativo in più», è una richiesta che finisce
  // nella coda pubblica a nome di nessuno.
  if (!richiesta.token) return { stato: "non-arrivata", motivo: "senza-token" };

  const intestazioni = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${richiesta.token}`,
  };

  // ⚠️ OGNI TAPPA È AVVOLTA, E NON PER PRUDENZA GENERICA. `fetch` non torna
  // sempre una risposta: SOLLEVA se la rete cade, se il DNS non risolve, se il
  // certificato non torna. Lo stesso vale per `.json()` su un corpo che non è
  // JSON e per `.arrayBuffer()` su una connessione interrotta a metà.
  // Lasciandole passare, un'eccezione risalirebbe fin nella rotta portandosi
  // dietro il messaggio grezzo della libreria — che finisce nella risposta e
  // nei registri **senza essere ripulito**. Qui ogni guasto diventa invece un
  // esito dichiarato, con un motivo che sappiamo leggere.
  const guasto = (motivo: MotivoSpace, dettaglio?: string): EsitoSpace => ({
    stato: "non-arrivata",
    motivo,
    dettaglio: dettaglio ? ripulisci(dettaglio, richiesta.token) : undefined,
  });

  // ── 1. L'INVIO ────────────────────────────────────────────────────────────
  // I parametri sono POSIZIONALI, e l'ordine è il contratto:
  // infer(prompt, seed, randomize_seed, width, height, num_inference_steps)
  let invio: Response;
  try {
    invio = await rete(`${SPACE_BASE}/gradio_api/call/infer`, {
      method: "POST",
      headers: intestazioni,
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
    return guasto("invio-rifiutato", "rete-interrotta");
  }
  if (!invio.ok) return guasto("invio-rifiutato", String(invio.status));

  let evento: string | undefined;
  try {
    ({ event_id: evento } = (await invio.json()) as { event_id?: string });
  } catch {
    // Una risposta che non è JSON è indistinguibile da una senza lavoro aperto:
    // in tutti e due i casi non abbiamo un evento da seguire.
    return guasto("senza-evento", "risposta-illeggibile");
  }
  if (!evento) return guasto("senza-evento");

  // ── 2. IL FLUSSO ──────────────────────────────────────────────────────────
  let testoDelFlusso: string;
  try {
    const flusso = await rete(`${SPACE_BASE}/gradio_api/call/infer/${evento}`, {
      headers: { Authorization: intestazioni.Authorization },
    });
    if (!flusso.ok) return guasto("flusso-rifiutato", String(flusso.status));
    testoDelFlusso = await flusso.text();
  } catch {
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
          dettaglio: dettaglioDiErrore(rotto, richiesta.token),
        }
      : { stato: "non-arrivata", motivo: "senza-file" };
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

  // ── 3. LO SCARICAMENTO ────────────────────────────────────────────────────
  try {
    const file = await rete(indirizzo, {
      headers: { Authorization: intestazioni.Authorization },
    });
    if (!file.ok) return guasto("scaricamento-fallito", String(file.status));
    return {
      stato: "arrivata",
      // ⚠️ I BYTE, non un data URL: la consegna deve poter MISURARE il file. È
      // l'invariante da cui nasce tutta la voce 106.
      dati: Buffer.from(await file.arrayBuffer()),
      type: file.headers.get("content-type") || "image/webp",
    };
  } catch {
    return guasto("scaricamento-fallito", "rete-interrotta");
  }
};
