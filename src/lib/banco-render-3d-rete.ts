// ─────────────────────────────────────────────────────────────────────────────
// DOVE SI PUÒ ANDARE A PRENDERE UN FILE, E A CHI SI DICE CHI SIAMO.
//
// ⚠️ IL DIFETTO CHE QUESTO FILE ESISTE PER CHIUDERE (P0, 14/8).
// Lo Space risponde con un flusso a eventi in cui c'è **un indirizzo scelto da
// lui**. La prima stesura del banco prendeva quell'indirizzo e ci faceva un
// `fetch` con dentro `Authorization: Bearer <HF_TOKEN>`. Vuol dire che bastava
// una risposta manomessa — Space compromesso, proxy in mezzo, un giorno storto
// di Hugging Face — perché il nostro token finisse a `https://evil.example`.
// Un token che se ne va non torna indietro: si revoca, e nel frattempo qualcun
// altro ha la nostra quota e i nostri modelli privati.
//
// La regola, adesso, è una sola e sta tutta qui dentro: **si scarica soltanto
// dalla stessa origine esatta della ricetta, e il token si manda soltanto lì.**
// Fuori da quell'origine non si omette il token: non si scarica proprio. Un
// file che arriva da un host che non conosciamo non è nemmeno una misura utile,
// perché la corsa non potrebbe più dire da quale motore vengono i suoi byte.
//
// «Origine esatta» è `protocollo + host + porta`: `http` invece di `https` è
// un'altra origine, un sottodominio è un'altra origine, una porta diversa è
// un'altra origine. E un indirizzo con le credenziali dentro
// (`https://tizio@…`) si rifiuta comunque, anche se l'host combacia: è la forma
// classica con cui un occhio distratto legge un host e ne visita un altro.
//
// ⚠️ Anche i **redirect** sono rifiutati (`redirect: "error"`), e non per
// pignoleria: seguire un redirect vorrebbe dire ritrovarsi su un'origine che
// nessuno ha controllato, con la richiesta già partita.
// ─────────────────────────────────────────────────────────────────────────────

export interface FileDalloSpazio {
  readonly url?: unknown;
  readonly path?: unknown;
}

export interface EsitoIndirizzo {
  /** L'indirizzo da chiamare, oppure `null` se non si può chiamare niente. */
  readonly url: string | null;
  /** Si può dire chi siamo? Vero **solo** sull'origine esatta della ricetta. */
  readonly conToken: boolean;
  /** Perché sì o perché no: finisce nel manifesto, non in un `console.log`. */
  readonly motivo: string;
}

const RIFIUTA = (motivo: string): EsitoIndirizzo => ({ url: null, conToken: false, motivo });

/** Ogni pezzo di percorso codificato, ma le barre restano barre. */
const percorsoSicuro = (grezzo: string): string =>
  grezzo
    .split("/")
    .map((pezzo) => encodeURIComponent(pezzo))
    .join("/");

/**
 * L'indirizzo del file prodotto da una generazione, e il permesso di
 * identificarsi.
 *
 * Due strade, tutte e due controllate allo stesso modo:
 *   · `url` — arriva dalla risposta, quindi è **dato non fidato**;
 *   · `path` — arriva dalla risposta pure lui, e va incollato dentro un
 *     indirizzo nostro: si codifica pezzo per pezzo e poi si **ricontrolla**
 *     l'indirizzo costruito, perché un percorso che comincia per `//` o che
 *     contiene uno schema riuscirebbe altrimenti a spostare l'host.
 */
export const indirizzoFileSpazio = (
  file: FileDalloSpazio | null | undefined,
  spazio: string,
): EsitoIndirizzo => {
  let base: URL;
  try {
    base = new URL(spazio);
  } catch {
    return RIFIUTA("la ricetta non contiene un indirizzo valido per lo Space");
  }

  const grezzo =
    typeof file?.url === "string" && file.url.length > 0
      ? file.url
      : typeof file?.path === "string" && file.path.length > 0
        ? `${base.origin}/gradio_api/file=${percorsoSicuro(file.path)}`
        : null;

  if (!grezzo) return RIFIUTA("la risposta non contiene né un indirizzo né un percorso");

  let candidato: URL;
  try {
    candidato = new URL(grezzo);
  } catch {
    return RIFIUTA(`indirizzo non valido: ${grezzo.slice(0, 80)}`);
  }

  if (candidato.protocol !== "https:" && candidato.protocol !== "http:") {
    return RIFIUTA(`schema non ammesso: ${candidato.protocol}`);
  }
  if (candidato.username !== "" || candidato.password !== "") {
    return RIFIUTA("l'indirizzo porta delle credenziali dentro: si rifiuta anche se l'host combacia");
  }
  if (candidato.origin !== base.origin) {
    // ⚠️ Qui NON si «omette il token e si scarica lo stesso»: non si scarica.
    return RIFIUTA(
      `origine diversa da quella della ricetta (${candidato.origin} invece di ${base.origin})`,
    );
  }
  if (!candidato.pathname.startsWith("/gradio_api/")) {
    return RIFIUTA(`percorso fuori dall'API dello Space: ${candidato.pathname.slice(0, 60)}`);
  }

  return {
    url: candidato.toString(),
    conToken: true,
    motivo: "stessa origine esatta della ricetta",
  };
};

/**
 * Le opzioni del `fetch` di scarico.
 *
 * Esportata perché **si prova senza rete**: la politica sui redirect e la
 * presenza o assenza dell'intestazione di autorizzazione sono due decisioni di
 * sicurezza, e una decisione che non si può guardare è una decisione di cui
 * nessuno si accorge quando cambia.
 */
export const opzioniScarico = (
  conToken: boolean,
  token: string | undefined,
): { headers: Record<string, string>; redirect: "error" } => ({
  headers: conToken && token ? { Authorization: `Bearer ${token}` } : {},
  // ⚠️ Un redirect porterebbe la richiesta su un'origine che nessuno ha
  // controllato: si preferisce un errore chiaro a un byte arrivato da chissà dove.
  redirect: "error",
});

/**
 * L'indirizzo come va **scritto nel manifesto**: origine e percorso, e basta.
 *
 * ⚠️ Il difetto che chiude: il manifesto conservava l'indirizzo intero, e un
 * indirizzo di uno Space può portarsi dietro una **firma nella query** o —
 * peggio — delle credenziali. Il manifesto è la parte del banco che si
 * committa e che si manda in giro per farsi rileggere: dentro non ci va niente
 * che assomigli a una chiave. L'indirizzo intero serve una volta sola, per il
 * `fetch`, e muore lì.
 *
 * Torna `null` se l'indirizzo non si sa leggere: meglio un buco dichiarato che
 * una stringa scritta a metà.
 */
export const indirizzoDaRegistrare = (url: string | null | undefined): string | null => {
  if (!url) return null;
  try {
    const letto = new URL(url);
    // né `username`/`password`, né `search`, né `hash`: si ricompone a mano
    // invece di ripulire, perché una ripulitura dimentica sempre un campo.
    return `${letto.origin}${letto.pathname}`;
  } catch {
    return null;
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// LE REVISIONI: DOVE SI CHIEDONO, E COME SI LEGGONO.
//
// ⚠️ Il difetto che chiude (14/8). La revisione dello Space si chiedeva a
// `/api/spaces/<repo>/runtime`. Quell'indirizzo esiste per dire **stato e
// macchina** — `stage`, `hardware`, `replicas` — e il fatto che il 13/8 abbia
// restituito anche un campo `sha` (misurato: `2569ee41266d…` accanto a
// `stage: RUNNING`) non lo rende il posto giusto per chiederlo: è un campo che
// oggi c'è e domani può non esserci, e il giorno in cui sparisce **nessuna
// corsa diventa più una baseline** — in silenzio, perché `null` non è un
// errore, è solo un dato mancante.
//
// La revisione di un repository si chiede all'indirizzo del repository:
// `/api/spaces/<repo>` e `/api/models/<repo>`. Lo stato resta dov'era, per chi
// gli serve.
//
// Le tre funzioni sono pure e si provano **senza rete**: costruire un indirizzo
// e leggere un campo sono le due cose che possono rompersi in silenzio.
// ─────────────────────────────────────────────────────────────────────────────

// ── COSTRUIRE UN INDIRIZZO CHE NON PUÒ USCIRE DAL RECINTO ───────────────────
//
// ⚠️ IL FALSO VERDE (14/8). La prima stesura codificava i pezzi del nome e si
// accontentava di controllare che la **stringa** non contenesse `../`. Non
// prova niente: `encodeURIComponent("..")` torna `".."` — i punti non sono
// caratteri speciali — e codificarli a mano in `%2E%2E` è peggio, perché lo
// standard degli indirizzi **normalizza** i punti percentuali. Misurato:
//
//     new URL("https://huggingface.co/api/spaces/%2E%2E/%2E%2E/evil").pathname
//     → "/evil"
//
// La stringa non conteneva `../` — la prova era verde — e l'indirizzo era già
// fuori da `/api/spaces/`. Un controllo sul TESTO di un indirizzo non è un
// controllo su DOVE quell'indirizzo va.
//
// Adesso sono due domande separate: si divide in **due** segmenti e si rifiuta
// **prima di codificare** tutto ciò che non è un nome (vuoto, `.`, `..`, un
// numero di pezzi diverso da due); poi si costruisce l'indirizzo e si **rilegge
// il percorso**, pretendendo che sia esattamente quello atteso. È il secondo
// controllo a vedere la normalizzazione, perché la guarda dopo che è avvenuta.

/** I due pezzi di un nome di repository, verificati **prima** di codificarli. */
const segmentiRepo = (repo: string): [string, string] => {
  const pezzi = repo.split("/");
  if (pezzi.length !== 2) {
    throw new Error(
      `nome di repository non valido: «${repo}» (servono esattamente due pezzi, proprietario/nome)`,
    );
  }
  for (const pezzo of pezzi) {
    if (pezzo.length === 0) throw new Error(`nome di repository con un pezzo vuoto: «${repo}»`);
    if (pezzo === "." || pezzo === "..") {
      throw new Error(`nome di repository che prova a risalire: «${repo}»`);
    }
  }
  return [pezzi[0], pezzi[1]];
};

/**
 * L'indirizzo di un repository su Hugging Face, dentro il suo recinto.
 *
 * Solleva se il nome non è un nome, e solleva se il percorso costruito **non
 * resta** dove doveva. Sollevare e non tornare `null` è voluto: un indirizzo
 * storto qui vorrebbe dire che stiamo per chiedere la revisione a qualcun
 * altro, e un `null` finirebbe per diventare «revisione non letta», cioè un
 * difetto travestito da dato mancante.
 */
const urlRepo = (tipo: "spaces" | "models", repo: string): string => {
  const [proprietario, nome] = segmentiRepo(repo);
  const atteso = `/api/${tipo}/${encodeURIComponent(proprietario)}/${encodeURIComponent(nome)}`;
  const url = new URL(atteso, "https://huggingface.co");
  if (url.pathname !== atteso) {
    throw new Error(
      `l'indirizzo non resta sotto /api/${tipo}/: atteso «${atteso}», ottenuto «${url.pathname}»`,
    );
  }
  return url.toString();
};

/** L'indirizzo **info** dello Space: è qui che sta la revisione del repository. */
export const urlInfoSpazio = (repo: string): string => urlRepo("spaces", repo);

/** L'indirizzo **info** del modello. */
export const urlInfoModello = (repo: string): string => urlRepo("models", repo);

/**
 * L'indirizzo dello **stato** dello Space: acceso, spento, che macchina.
 *
 * Non serve alla baseline e non ci si legge nessuna revisione: sta qui perché
 * un domani può servire a spiegare *perché* una corsa non è partita.
 */
export const urlStatoSpazio = (repo: string): string =>
  `${urlInfoSpazio(repo)}/runtime`;

/**
 * La revisione dentro una risposta, o `null`.
 *
 * ⚠️ `null` **non** vuol dire «va bene lo stesso»: vuol dire che la corsa non
 * sarà una baseline. Per questo si accetta soltanto una cosa che ha la forma di
 * una revisione — esadecimale, da 7 a 40 caratteri — e non una stringa
 * qualsiasi: un `sha` che arrivasse valorizzato a `"unknown"` passerebbe per
 * una revisione e renderebbe confrontabili due corse che non lo sono.
 */
export const shaDaPayload = (payload: unknown): string | null => {
  if (typeof payload !== "object" || payload === null) return null;
  const sha = (payload as { sha?: unknown }).sha;
  if (typeof sha !== "string") return null;
  return /^[0-9a-f]{7,40}$/.test(sha) ? sha : null;
};
