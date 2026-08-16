// ─────────────────────────────────────────────────────────────────────────────
// QUALE FRASE ESCE, PER QUALE GUASTO (15/8, voce 6).
//
// ── PERCHE' ESISTE ──
// Il 15/8 un ritaglio caduto in esportazione mostrava `video.transJoinFailed`,
// cioe' «Le transizioni non sono state applicate: le clip sono state unite con
// tagli netti». Non era una frase generica: era FALSA. Chi perdeva
// l'inquadratura leggeva che si erano rotte le transizioni e cercava il guasto
// dalla parte sbagliata. E se capitavano insieme, la stessa frase usciva due
// volte attaccata a se stessa.
//
// Il difetto non stava nella stringa: stava nel fatto che a SCEGLIERE il
// messaggio fosse la pagina, dove nessuna prova poteva arrivare. Qui la scelta
// e' una funzione pura, quindi si misura: `tests/video-avvisi.test.ts` pretende
// che a un ritaglio perso non risponda mai la frase delle transizioni.
//
// ── PERCHE' `chiave` E NON IL TESTO ──
// La traduzione la fa `t()` nella pagina. Un modulo puro che tornasse frasi
// gia' tradotte avrebbe bisogno del dizionario, cioe' del browser, e non
// sarebbe piu' provabile senza.
// ─────────────────────────────────────────────────────────────────────────────

/** Le chiavi che questo modulo puo' emettere. L'elenco e' chiuso apposta: la
 *  prova i18n lo percorre tutto e pretende che ognuna esista in 36 lingue. */
export type ChiaveAvviso =
  | "video.transJoinFailed"
  | "video.inquadraturaPersa"
  | "video.clipSenzaFile";

export interface Avviso {
  chiave: ChiaveAvviso;
  /** I nomi delle clip coinvolte, senza doppioni e in ordine stabile. */
  clip: string[];
  /**
   * `true` quando il guasto impedisce di andare avanti.
   *
   * Serve alla pagina per scegliere fra un errore (`role="alert"`) e una nota
   * di servizio: annunciare come errore una dissolvenza mancata insegna a
   * ignorare gli errori, e annunciare come nota un file che non c'e' li
   * nasconde.
   */
  grave: boolean;
}

export interface StatoEsportazione {
  transizioniFallite: boolean;
  /** Clip la cui inquadratura non e' arrivata nel file. */
  ritagliPersi: string[];
  /** Clip riaperte senza i loro byte. */
  clipSenzaFile: string[];
}

/** Senza doppioni e in ordine: lo stesso nome puo' arrivare due volte — una
 *  dalla classificazione e una dal ripiego — e ripeterlo farebbe sembrare due
 *  clip rotte invece di una. */
const nomi = (v: string[]): string[] => Array.from(new Set(v)).sort();

/**
 * Gli avvisi da mostrare, in ordine di importanza.
 *
 * Per primo cio' che impedisce di andare avanti: chi legge una riga sola deve
 * leggere quella che conta.
 */
export const avvisiEsportazione = (stato: StatoEsportazione): Avviso[] => {
  const out: Avviso[] = [];
  if (stato.clipSenzaFile.length)
    out.push({ chiave: "video.clipSenzaFile", clip: nomi(stato.clipSenzaFile), grave: true });
  if (stato.transizioniFallite)
    out.push({ chiave: "video.transJoinFailed", clip: [], grave: false });
  if (stato.ritagliPersi.length)
    out.push({ chiave: "video.inquadraturaPersa", clip: nomi(stato.ritagliPersi), grave: false });
  return out;
};

/**
 * L'esportazione deve fermarsi PRIMA di accendere ffmpeg?
 *
 * Partire e morire a meta' lascerebbe un errore che parla di ffmpeg invece che
 * del file che manca; saltare la clip consegnerebbe un montaggio che nessuno ha
 * chiesto.
 */
export const bloccaEsportazione = (clipSenzaFile: string[]): boolean =>
  clipSenzaFile.length > 0;
