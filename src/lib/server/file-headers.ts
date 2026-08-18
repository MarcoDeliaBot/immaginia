// ─────────────────────────────────────────────────────────────────────────────
// LE INTESTAZIONI DEI FILE DEGLI UTENTI (29/7).
//
// ── PERCHE' ESISTE ──
// Dal 29/7 i file caricati si servono dal NOSTRO dominio
// (`/api/files/...`), scelta giusta e necessaria: l'editor legge le immagini
// con `crossOrigin` e da un dominio esterno fallivano in silenzio.
//
// Ha pero' una conseguenza che non era stata scritta da nessuna parte: da quel
// momento **un file caricato da un utente e' una pagina di www.immaginia.com**.
// E fra i tipi accettati c'era `image/svg+xml`. Un SVG non e' un'immagine come
// le altre: e' un documento XML che puo' contenere `<script>` e `<foreignObject>`
// con HTML dentro. Aperto direttamente, il browser lo ESEGUE — e la nostra
// Content-Security-Policy globale ha `script-src 'self' 'unsafe-inline'`, che
// quello script lo autorizza, perche' arriva dalla nostra origine.
//
// Il risultato e' che chiunque avesse un account poteva pubblicare una finta
// pagina di accesso all'indirizzo `www.immaginia.com/api/files/...`. E' la
// definizione di «pagina ingannevole» per Google Safe Browsing.
//
// ── LA DIFESA, IN DUE STRATI ──
// 1. `image/svg+xml` esce dai tipi accettati in caricamento (`api/upload`):
//    non serviva a niente, perche' l'editor importa gli SVG leggendoli sul
//    computer (`loadSVGFromString`), senza passare dal caricamento.
// 2. Ogni risposta di `/api/files` porta una CSP PROPRIA, molto piu' stretta di
//    quella globale. Quando un browser riceve due CSP le applica **entrambe**,
//    e vince la piu' restrittiva: quindi questa riga vale anche per i file gia'
//    nel bucket, che il primo strato non tocca.
//
// `sandbox` senza `allow-same-origin` mette il documento in un'origine opaca:
// niente script, niente invio di moduli, niente accesso ai nostri cookie. Un
// SVG resta un'immagine e smette di poter essere una pagina.
//
// Non si usa `Content-Disposition: attachment` sulle immagini: le rende
// scaricabili invece che visibili, e le immagini nei progetti degli utenti
// devono continuare a comparire. Si usa solo per i tipi che non sappiamo
// mostrare, dove «scarica» e' gia' il comportamento giusto.
// ─────────────────────────────────────────────────────────────────────────────

/** Tipo servito per estensione. Quello che non e' qui dentro non si mostra. */
export const TIPI_FILE: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  // Resta servibile — i progetti esistenti lo referenziano — ma neutralizzato
  // dalla CSP qui sotto. Toglierlo romperebbe i disegni gia' fatti.
  svg: "image/svg+xml",
  // ⚠️ I VIDEO DELLA TELA (voce 159) — il difetto del 18/8 segnalato da Marco:
  // «esce la forma ma il video non si vede». Senza queste due righe un .mp4
  // usciva come application/octet-stream + attachment + nosniff: il riquadro
  // nasce (le misure le dà il caricamento) ma il <video> non decodifica niente
  // di un «allegato da scaricare». Sono gli stessi due formati che l'upload
  // accetta (FORMATI_VIDEO): niente di più, niente che il browser non sa fare.
  mp4: "video/mp4",
  webm: "video/webm",
};

/**
 * La CSP che accompagna OGNI file dell'utente.
 *
 * `default-src 'none'` toglie tutto; `sandbox` toglie anche l'origine. Non c'e'
 * niente da concedere: un'immagine non ha bisogno di caricare niente.
 */
export const CSP_FILE_UTENTE = "default-src 'none'; sandbox";

/**
 * Le intestazioni, in una forma che `NextResponse` accetta direttamente.
 *
 * `Record<string, string>` e non un'interfaccia coi campi elencati: quella non
 * ha indice, quindi `HeadersInit` la rifiuta e servirebbe un cast — e un cast
 * qui vorrebbe dire togliere il controllo proprio dove serve.
 */
export type IntestazioniFile = Record<string, string>;

/**
 * Le intestazioni con cui si serve `chiave`.
 *
 * Funzione pura e separata dalla rotta perche' e' la parte che ha una regola, e
 * una regola si prova con una tabella di casi invece che con un bucket.
 */
export const intestazioniFile = (chiave: string): IntestazioniFile => {
  const estensione = chiave.split(".").pop()?.toLowerCase() ?? "";
  const tipo = TIPI_FILE[estensione];
  return {
    "content-type": tipo ?? "application/octet-stream",
    "content-security-policy": CSP_FILE_UTENTE,
    // Senza questa riga un file con estensione sconosciuta puo' essere
    // «indovinato» come HTML dal browser, e allora torniamo al punto di prima.
    "x-content-type-options": "nosniff",
    // La chiave contiene gia' un identificativo irripetibile: il contenuto di
    // un indirizzo non cambia mai, quindi si puo' tenere per sempre.
    // ⚠️ 8/8: c'era solo `max-age`, cioe' la cache del BROWSER. Ogni utente
    // nuovo, ogni finestra anonima e ogni cache svuotata tornavano a bussare
    // alla funzione. `s-maxage` e `CDN-Cache-Control` parlano alla cache
    // condivisa: un colpo a vuoto in meno e' un'invocazione in meno e una
    // Class B in meno. Le chiavi sono immutabili, quindi un anno e' sicuro.
    "cache-control": "public, max-age=31536000, immutable",
    "cdn-cache-control": "public, max-age=31536000, immutable",
    // Utile a chi incorpora un disegno pubblico da un altro sito.
    "access-control-allow-origin": "*",
    // Solo per cio' che non sappiamo mostrare: li' «scarica» e' il
    // comportamento giusto, e impedisce al browser di provare a renderlo.
    ...(tipo ? {} : { "content-disposition": "attachment" }),
    // I video (e in generale) si servono a FETTE: senza questa riga il browser
    // non chiede nemmeno un intervallo, e Safari non fa partire un video che
    // non sa leggere a pezzi (voce 177, 18/8).
    "accept-ranges": "bytes",
  };
};

// ── LA RICHIESTA DI INTERVALLO, PURA E PROVABILE (voce 177) ─────────────────
//
// Un <video> che cerca un punto del filmato manda «Range: bytes=500-», e
// aspetta un 206 con Content-Range. Rispondere sempre 200 col file intero
// fa giocare Chrome (scarica tutto), ma il seek salta e Safari non parte
// affatto. La funzione e' pura — niente richiesta, niente risposta — cosi'
// la si prova con una tabella di casi e non con un bucket.
export interface EsitoServizio {
  stato: number;
  corpo: Uint8Array;
  intestazioni: IntestazioniFile;
}

/**
 * Serve `dati` per la `chiave`, onorando una richiesta «Range: bytes=…» se
 * e' ben formata e sta dentro il file. Tutto cio' che non combacia (manca,
 * e' scritta male, chiede intervalli multipli) si serve per intero: un 200
 * onesto vale piu' di un 206 sbagliato.
 */
export const serveFile = (
  dati: Uint8Array,
  chiave: string,
  richiestaRange: string | null,
): EsitoServizio => {
  const base = intestazioniFile(chiave);
  const lunghezza = dati.length;
  const m = richiestaRange?.match(/^bytes=(\d*)-(\d*)$/);
  // Anche «5-1», fine prima dell'inizio: la sintassi dell'intervallo e' gia'
  // sbagliata, e un header sbagliato si IGNORA (200 col file intero), non si
  // interpreta. Il 416 e' per chi chiede oltre la fine del file.
  if (
    !m ||
    (m[1] === "" && m[2] === "") ||
    (m[1] !== "" && m[2] !== "" && Number(m[1]) > Number(m[2]))
  ) {
    return { stato: 200, corpo: dati, intestazioni: base };
  }
  let inizio: number;
  let fine: number;
  if (m[1] === "") {
    // «bytes=-100»: gli ULTIMI 100 byte.
    inizio = Math.max(0, lunghezza - Number(m[2]));
    fine = lunghezza - 1;
  } else {
    inizio = Number(m[1]);
    fine = m[2] === "" ? lunghezza - 1 : Math.min(Number(m[2]), lunghezza - 1);
  }
  if (inizio >= lunghezza || inizio > fine) {
    // Fuori dal file: il 416 dice DOVE finisce, cosi' chi chiede smette di
    // provare alla cieca. Il corpo e' vuoto: non c'e' niente da dire.
    return {
      stato: 416,
      corpo: new Uint8Array(0),
      intestazioni: { ...base, "content-range": `bytes */${lunghezza}` },
    };
  }
  return {
    stato: 206,
    corpo: dati.slice(inizio, fine + 1),
    intestazioni: {
      ...base,
      "content-range": `bytes ${inizio}-${fine}/${lunghezza}`,
    },
  };
};
