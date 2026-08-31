// ─────────────────────────────────────────────────────────────────────────────
// UPLOAD FONT SICURO (resto voce 138/140, PROMPT 5) — validazione e salvataggio.
//
// ── IL MAGIC NUMBER È LA VALIDAZIONE VERA ──
// L'estensione si rinomina in un clic; i primi byte di un font no:
//   TTF   → 00 01 00 00
//   OTF   → "OTTO" (0x4F 0x54 0x54 0x4F)
//   WOFF2 → "wOF2" (0x77 0x4F 0x46 0x32)
// Un file .txt rinominato .ttf viene rifiutato con un messaggio onesto, non
// salvato per fallire poi nel browser.
//
// ── IL TETTO ── 5 MB per font (capitolato): un file di testo da 6 MB con
// l'estensione giusta non passa per dimensione PRIMA ancora del magic number.
//
// ── SOLO I TUOI FONT ── la chiave di storage porta l'utente nel percorso:
// nessun elenco condiviso, nessun font pre-caricato dall'admin (i 155
// self-hosted sono un'altra cosa e vivono altrove).
// ─────────────────────────────────────────────────────────────────────────────

export const TETTO_FONT_BYTES = 5 * 1024 * 1024;

export type FormatoFont = "ttf" | "otf" | "woff2";

const ESTENSIONI: Record<FormatoFont, string> = {
  ttf: ".ttf",
  otf: ".otf",
  woff2: ".woff2",
};

/** Il magic number dei tre formati: i primi 4 byte decidono. Puro. */
export const riconosciFormato = (bytes: Uint8Array): FormatoFont | null => {
  if (bytes.length < 4) return null;
  const b0 = bytes[0];
  const b1 = bytes[1];
  const b2 = bytes[2];
  const b3 = bytes[3];
  if (b0 === 0x00 && b1 === 0x01 && b2 === 0x00 && b3 === 0x00) return "ttf";
  if (
    b0 === 0x4f && b1 === 0x54 && b2 === 0x54 && b3 === 0x4f // "OTTO"
  )
    return "otf";
  if (
    b0 === 0x77 && b1 === 0x4f && b2 === 0x46 && b3 === 0x32 // "wOF2"
  )
    return "woff2";
  return null;
};

export type EsitoValidazioneFont =
  | { ok: true; formato: FormatoFont; nomePulito: string }
  | { ok: false; motivo: "estensione" | "dimensione" | "magic" | "vuoto" };

/** Validazione completa: estensione nota, dimensione entro il tetto, magic
 * number del formato dichiarato. Pura: byte dentro, verdetto fuori. */
export const validaUploadFont = (
  nome: string,
  bytes: Uint8Array,
): EsitoValidazioneFont => {
  const minuscolo = nome.toLowerCase();
  const estensioneOk =
    minuscolo.endsWith(".ttf") ||
    minuscolo.endsWith(".otf") ||
    minuscolo.endsWith(".woff2");
  if (!estensioneOk) return { ok: false, motivo: "estensione" };
  if (bytes.length === 0) return { ok: false, motivo: "vuoto" };
  if (bytes.length > TETTO_FONT_BYTES) return { ok: false, motivo: "dimensione" };
  const formato = riconosciFormato(bytes);
  if (!formato) return { ok: false, motivo: "magic" };
  const nomePulito = minuscolo
    .slice(0, minuscolo.lastIndexOf("."))
    .replace(/[^a-z0-9 _-]/g, "")
    .trim()
    .replace(/[^a-z0-9_-]*$/g, "")
    .slice(0, 60) || "font-caricato";
  return { ok: true, formato, nomePulito };
};

/** Il contentType per servire il font (voce 274-adiacente: come /api/files). */
export const contentTypeFont = (formato: FormatoFont): string =>
  formato === "woff2" ? "font/woff2" : formato === "otf" ? "font/otf" : "font/ttf";
