// ─────────────────────────────────────────────────────────────────────────────
// LO ZIP DELLA GENERAZIONE IN SERIE (voce 266) — da parti renderizzate a file.
//
// Prende i file già renderizzati (ognuno con il suo nome e i suoi byte) e li
// chiude in uno ZIP. La costruzione è IDENTICA nel browser (il pannello scarica
// direttamente) e nel server (la rotta /api/serie risponde con lo stesso
// formato): una sola funzione, due chiamianti, zero divergenze.
//
// JSZip è già dipendenza del progetto (lo zip dei formati hero) e funziona
// uguale nei due mondi: niente dipendenze nuove.
// ─────────────────────────────────────────────────────────────────────────────

/** Una parte: il nome è già quello finale (serie-001.png…) e i byte sono il
 * contenuto del file. */
export interface ParteSerie {
  nome: string;
  bytes: Uint8Array;
}

/** I nomi accettabili: lettere, cifre, trattino, punto, estensione png/pdf.
 * Il nome finisce NELLO ZIP e nei nomi dei file che la gente scarica: non si
 * lascia passare nulla di strano. */
export const nomeParteValido = (nome: string): boolean =>
  /^[A-Za-z0-9][A-Za-z0-9._-]{0,119}\.(png|pdf)$/.test(nome);

/** Il tetto dichiarato dalla voce: massimo 100 file per batch. */
export const MAX_FILE_BATCH = 100;

export type EsitoZip =
  | { stato: "ok"; bytes: Uint8Array; file: number }
  | { stato: "errore"; motivo: "vuoto" | "tetto" | "nome-non-valido" | "zip" };

/** Costruisce lo ZIP, o dice perche' no. Mai lancia. */
export const creaZipSerie = async (
  parti: ParteSerie[],
): Promise<EsitoZip> => {
  if (parti.length === 0) return { stato: "errore", motivo: "vuoto" };
  if (parti.length > MAX_FILE_BATCH) return { stato: "errore", motivo: "tetto" };
  for (const p of parti) {
    if (!nomeParteValido(p.nome)) return { stato: "errore", motivo: "nome-non-valido" };
  }
  try {
    const { default: JSZip } = await import("jszip");
    const zip = new JSZip();
    for (const p of parti) zip.file(p.nome, p.bytes);
    const bytes = await zip.generateAsync({ type: "uint8array" });
    return { stato: "ok", bytes, file: parti.length };
  } catch {
    return { stato: "errore", motivo: "zip" };
  }
};
