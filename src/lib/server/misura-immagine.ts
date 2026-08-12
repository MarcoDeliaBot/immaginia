// ─────────────────────────────────────────────────────────────────────────────
// QUANTO MISURA IL FILE CHE È ARRIVATO.
//
// Entra un buffer, esce la misura vera. Il confronto con ciò che era stato
// chiesto sta in `lib/proporzioni-immagine.ts`, che è puro.
//
// Si usa `sharp`, già dipendenza diretta e già il modo in cui il progetto legge
// le immagini (`lib/server/carica-asset.ts`, `api/fit-box`): un lettore di
// intestazioni scritto a mano coprirebbe i formati di oggi e rifiuterebbe come
// «non misurabile» il primo formato nuovo, cioè per un limite nostro.
//
// ⚠️ L'ORIENTAMENTO EXIF VA SCAMBIATO. Un JPEG può dichiarare nei metadati di
// essere ruotato di un quarto di giro: il file misura 1216 × 688 e il browser
// ne mostra 688 × 1216. Contano le misure che si vedono, altrimenti l'editor
// apre una pagina orizzontale intorno a un'immagine verticale. `sharp` riporta
// il valore grezzo in `orientation`: da 5 a 8 i due lati vanno scambiati.
//
// ⚠️ NON SOLLEVA MAI. Un file illeggibile è un esito previsto, e chi chiama deve
// poterlo distinguere da «proporzione sbagliata»: sono due messaggi diversi per
// chi legge. Torna `null`.
// ─────────────────────────────────────────────────────────────────────────────

import sharp from "sharp";

import type { Misura } from "@/lib/proporzioni-immagine";

/** Le misure con cui l'immagine verrà **mostrata**, o `null` se illeggibile. */
export const misuraImmagine = async (
  dati: Buffer | Uint8Array,
): Promise<Misura | null> => {
  try {
    const dati_ = Buffer.isBuffer(dati) ? dati : Buffer.from(dati);
    if (dati_.length === 0) return null;
    const meta = await sharp(dati_).metadata();
    const width = meta.width ?? 0;
    const height = meta.height ?? 0;
    if (width <= 0 || height <= 0) return null;
    const ruotata =
      typeof meta.orientation === "number" &&
      meta.orientation >= 5 &&
      meta.orientation <= 8;
    return ruotata
      ? { width: height, height: width }
      : { width, height };
  } catch {
    return null;
  }
};
