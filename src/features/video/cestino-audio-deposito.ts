// ─────────────────────────────────────────────────────────────────────────────
// VOCE 165, tranche 4 (396) — IL CESTINO SOPRAVVIVE ALLA SESSIONE.
//
// La D1 della 277 dichiarava il cestino di sessione con la pulizia IndexedDB
// rimandata. Qui la tranche 4: le tracce cestinate si DEPOSITANO (chiave =
// traccia.id, con la data del cestinamento) e all'avvio di una sessione
// nuova si RI-IDRATANO — i byte tornano dal deposito asset per assetId, con
// un URL fresco, e l'«Annulla» della sessione nuova riattacca come nella
// sessione vecchia.
//
// ── LA SCADENZA, DETTA ── sette giorni: il cestino serve alla rimozione per
// sbaglio, non all'archiviazione. Le entrate scadute si cancellano dal
// deposito all'apertura, e i byte di chi non c'è più (asset ripulito) con
// loro: un vivo senza byte non torna, e non finge di esserci.
//
// Puro: i byte arrivano da una funzione iniettabile e l'URL si crea con una
// funzione iniettabile (nel browser è URL.createObjectURL, nelle prove un
// finto) — niente IndexedDB né React qui dentro.
// ─────────────────────────────────────────────────────────────────────────────
import type { TracciaAudio } from "../durata/audio";

export const SCADENZA_CESTINO_GIORNI = 7;
export const SCADENZA_CESTINO_MS = SCADENZA_CESTINO_GIORNI * 24 * 60 * 60 * 1000;

/** Ciò che il deposito ricorda di una traccia cestinata. */
export interface EntrataCestino {
  traccia: TracciaAudio;
  durataSorgente: number;
  /** Quando è stata cestinata: è la misura della scadenza. */
  cestinatoAt: number;
}

/** Il vivo ricostruito: la stessa forma che `riattaccaAudio` già consuma. */
export interface VivoRiattenaccabile {
  traccia: TracciaAudio;
  file: File;
  url: string;
  durataSorgente: number;
}

export const separaScadute = (
  entrate: readonly EntrataCestino[],
  adesso: number,
  scadenzaMs: number = SCADENZA_CESTINO_MS,
): { validi: EntrataCestino[]; scadute: EntrataCestino[] } => {
  const validi: EntrataCestino[] = [];
  const scadute: EntrataCestino[] = [];
  for (const e of entrate) {
    (adesso - e.cestinatoAt >= scadenzaMs ? scadute : validi).push(e);
  }
  return { validi, scadute };
};

export interface CestinoRiaporato {
  /** I vivi tornati con i loro byte: finiscono nel cestino della sessione. */
  vivi: VivoRiattenaccabile[];
  /** Superate la scadenza: il chiamante le cancella dal deposito. */
  scadute: EntrataCestino[];
  /** I byte non ci sono più (asset ripulito): si dichiara e si cancella. */
  perse: EntrataCestino[];
}

export const riidrataCestino = async (
  entrate: readonly EntrataCestino[],
  byteDi: (assetId: string) => Promise<Blob | null>,
  opzioni: {
    adesso?: number;
    scadenzaMs?: number;
    creaUrl?: (blob: Blob) => string;
  } = {},
): Promise<CestinoRiaporato> => {
  const adesso = opzioni.adesso ?? Date.now();
  const creaUrl = opzioni.creaUrl ?? ((blob: Blob) => URL.createObjectURL(blob));
  const { validi, scadute } = separaScadute(entrate, adesso, opzioni.scadenzaMs);
  const vivi: VivoRiattenaccabile[] = [];
  const perse: EntrataCestino[] = [];
  for (const e of validi) {
    const blob = await byteDi(e.traccia.assetId).catch(() => null);
    if (!blob || !blob.size) {
      perse.push(e);
      continue;
    }
    const file = new File([blob], e.traccia.name || "audio", {
      type: blob.type || "audio/mpeg",
    });
    vivi.push({
      traccia: e.traccia,
      file,
      url: creaUrl(file),
      durataSorgente: e.durataSorgente,
    });
  }
  return { vivi, scadute, perse };
};
