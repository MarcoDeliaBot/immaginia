// ─────────────────────────────────────────────────────────────────────────────
// COMPRIMERE PRIMA DI CARICARE (31/7).
//
// Il file grande non parte nemmeno: parte gia' piccolo. Comprimere sul server
// vorrebbe dire pagare il traffico in entrata dell'originale E la CPU per
// ridurlo; qui il costo per noi e' zero, perche' il lavoro lo fa il computer di
// chi carica — come per lo sfondo e i sottotitoli.
//
// ── SE QUALCOSA VA STORTO, SI CARICA L'ORIGINALE ──
// Un browser vecchio, un'immagine che il canvas non sa decodificare, un formato
// strano: in tutti questi casi si torna al file di partenza. Perdere un
// caricamento per non essere riusciti a fare un'ottimizzazione sarebbe il
// baratto sbagliato — e' la stessa regola del coupon dei premi.
// ─────────────────────────────────────────────────────────────────────────────
import { QUALITA_WEBP, misureRidotte, vaCompressa } from "./quota";

export interface EsitoCompressione {
  file: File;
  /** Quanto pesava prima: serve a dire il risparmio a chi ha caricato. */
  prima: number;
  compressa: boolean;
}

/**
 * Riduce un'immagine, se conviene e se si puo'.
 *
 * Torna SEMPRE un file utilizzabile: nel peggiore dei casi quello di partenza.
 */
export const comprimiImmagine = async (
  file: File,
  opts: { pro: boolean; compressioneAttiva: boolean },
): Promise<EsitoCompressione> => {
  const originale: EsitoCompressione = { file, prima: file.size, compressa: false };
  if (!vaCompressa({ tipo: file.type, pro: opts.pro, compressioneAttiva: opts.compressioneAttiva })) {
    return originale;
  }
  try {
    const bitmap = await createImageBitmap(file);
    const { w, h, ridotta } = misureRidotte(bitmap.width, bitmap.height);
    const tela = document.createElement("canvas");
    tela.width = w;
    tela.height = h;
    const ctx = tela.getContext("2d");
    if (!ctx) return originale;
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close?.();

    const blob = await new Promise<Blob | null>((r) =>
      tela.toBlob(r, "image/webp", QUALITA_WEBP),
    );
    // Se il risultato pesa PIU' dell'originale si tiene l'originale: succede
    // con le immagini gia' ottimizzate, e caricare la versione peggiore per
    // coerenza sarebbe assurdo.
    if (!blob || (blob.size >= file.size && !ridotta)) return originale;

    const nome = file.name.replace(/\.[^.]+$/, "") + ".webp";
    return {
      file: new File([blob], nome, { type: "image/webp" }),
      prima: file.size,
      compressa: true,
    };
  } catch {
    return originale;
  }
};
