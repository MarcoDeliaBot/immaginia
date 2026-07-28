// ─────────────────────────────────────────────────────────────────────────────
// CONDIVIDERE IL VIDEO ESPORTATO (28/7).
//
// ── PERCHÉ QUESTO, E PERCHÉ ADESSO ──
// Marco chiede la pubblicazione diretta su Instagram, Facebook e YouTube.
// Costruirla davvero significa: OAuth server-side, revisione dell'applicazione
// da parte di Meta e Google, dominio verificato, verifica dell'azienda con
// documenti societari, e per Instagram un hosting pubblico temporaneo del file
// — perché Meta non accetta i byte, si scarica il video da una URL che gli
// passi tu. Fra lavoro e attese di revisione sono settimane, e buona parte non
// dipende da noi.
//
// `navigator.share` con un file fa il 90% di quel lavoro in mezza giornata:
// apre il foglio di condivisione del SISTEMA, che su un telefono contiene già
// Instagram, TikTok, YouTube, WhatsApp e tutto il resto. Nessuna chiave,
// nessuna revisione, nessun canone, nessun dato che passa da noi.
//
// Non sostituisce i connettori veri — non programma i post e non funziona su
// desktop — ma è ciò che si può avere subito, e resta utile anche dopo.
//
// ── LA VERIFICA CHE SERVE DAVVERO ──
// Non basta `"share" in navigator`: su desktop esiste ma rifiuta i file, e
// Safari lo espone solo in risposta a un gesto dell'utente. L'unico controllo
// che dice la verità è `canShare({ files })` con il file VERO — motivo per cui
// qui si passa il file, non il suo tipo.
// ─────────────────────────────────────────────────────────────────────────────

export type ShareEsito =
  /** Il foglio di condivisione si è aperto e l'utente ha scelto qualcosa. */
  | "condiviso"
  /** L'utente ha chiuso il foglio: non è un errore, e non va segnalato come tale. */
  | "annullato"
  /** Questo browser non sa condividere file. */
  | "non-supportato"
  /** Ha provato e non è riuscito. */
  | "errore";

/**
 * Il browser sa condividere QUESTO file?
 *
 * Si interroga con il file vero perché le regole cambiano col tipo e con la
 * dimensione: un browser può accettare un'immagine e rifiutare un MP4 da 200 MB.
 */
export const puoCondividere = (file: File): boolean => {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean;
    share?: (data: ShareData) => Promise<void>;
  };
  if (typeof nav.share !== "function" || typeof nav.canShare !== "function") {
    return false;
  }
  try {
    return nav.canShare({ files: [file] });
  } catch {
    // Certi browser lanciano invece di rispondere `false`. Un'eccezione qui
    // significa comunque «no», e non deve far cadere l'interfaccia.
    return false;
  }
};

/**
 * Apre il foglio di condivisione del sistema con il video allegato.
 *
 * Va chiamata DIRETTAMENTE dentro il gestore del clic: i browser consentono la
 * condivisione solo in risposta a un gesto dell'utente, e un `await` messo
 * prima farebbe perdere quel diritto — l'errore diventerebbe un
 * `NotAllowedError` che sembra un rifiuto dell'utente e non lo è.
 */
export const condividiVideo = async (
  file: File,
  titolo: string,
): Promise<ShareEsito> => {
  if (!puoCondividere(file)) return "non-supportato";
  const nav = navigator as Navigator & { share: (d: ShareData) => Promise<void> };
  try {
    await nav.share({ files: [file], title: titolo });
    return "condiviso";
  } catch (e) {
    // `AbortError` è l'utente che chiude il foglio: è una scelta legittima e
    // mostrargli un errore rosso sarebbe sbagliato.
    if (e instanceof DOMException && e.name === "AbortError") return "annullato";
    return "errore";
  }
};

/**
 * Riporta un `blob:` URL a un `File` con nome e tipo.
 *
 * L'esportazione conserva una URL, non il file: per condividerlo serve
 * l'oggetto vero. Il `fetch` su un blob URL è locale — non tocca la rete.
 */
export const fileDaBlobUrl = async (
  url: string,
  nome: string,
  tipo = "video/mp4",
): Promise<File | null> => {
  try {
    const risposta = await fetch(url);
    const blob = await risposta.blob();
    return new File([blob], nome, { type: blob.type || tipo });
  } catch {
    return null;
  }
};
