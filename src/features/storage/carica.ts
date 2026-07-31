// -----------------------------------------------------------------------------
// CARICARE UN'IMMAGINE, COMPRESSA (31/7).
//
// Un punto solo per tutti i posti che caricano: editor, importa, avatar. Tre
// copie della stessa logica sarebbero tre copie di cui una prima o poi si
// dimentica la compressione -- ed e' esattamente quella che paga il conto.
//
// -- LA PREFERENZA STA NEL BROWSER --
// Chi ha il Pro puo' spegnere la compressione, e la scelta vive in
// `localStorage`: non e' un dato che ha senso sul server, e' una preferenza di
// chi sta lavorando adesso su questa macchina. Si legge in un effetto e mai
// durante il disegno -- il difetto #418, pagato tre volte.
// -----------------------------------------------------------------------------
import { comprimiImmagine } from "./comprimi";
import { pesoLeggibile, risparmio } from "./quota";

export const CHIAVE_COMPRESSIONE = "immaginia.comprimi";

/** `true` se la compressione e' accesa. Accesa e' il valore predefinito. */
export const compressioneAccesa = (): boolean => {
  try {
    return localStorage.getItem(CHIAVE_COMPRESSIONE) !== "0";
  } catch {
    return true;
  }
};

export interface EsitoCaricamento {
  url: string | null;
  /** Cosa dire a chi ha caricato: `null` se non c'e' niente da dire. */
  nota: string | null;
  errore: string | null;
}

/**
 * Comprime e carica. Torna sempre un esito leggibile, mai un'eccezione.
 */
export const caricaImmagine = async (
  file: File,
  pro: boolean,
): Promise<EsitoCaricamento> => {
  const esito = await comprimiImmagine(file, {
    pro,
    compressioneAttiva: compressioneAccesa(),
  });
  const corpo = new FormData();
  corpo.append("file", esito.file);
  try {
    const risposta = await fetch("/api/upload", { method: "POST", body: corpo });
    const dati = await risposta.json().catch(() => null);
    if (risposta.status === 507) {
      // Lo spazio finito NON e' un errore generico: si dice quanto occupi e
      // quanto hai, o non si capisce se cancellare una foto o cinquanta.
      return {
        url: null,
        nota: null,
        errore: `Spazio esaurito: usi ${pesoLeggibile(dati?.usato ?? 0)} su ${pesoLeggibile(dati?.totale ?? 0)}.`,
      };
    }
    if (!risposta.ok || !dati?.url) {
      return { url: null, nota: null, errore: dati?.error ?? "ko" };
    }
    const meno = risparmio(esito.prima, esito.file.size);
    return {
      url: dati.url,
      // Si dice solo quando e' servito a qualcosa: un avviso a ogni
      // caricamento diventa rumore, e il rumore si smette di leggere.
      nota: esito.compressa && meno >= 20 ? `Immagine alleggerita del ${meno}%` : null,
      errore: null,
    };
  } catch {
    return { url: null, nota: null, errore: "ko" };
  }
};
