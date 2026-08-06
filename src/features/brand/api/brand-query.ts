// La richiesta condivisa del Brand Kit: **solo** la chiamata, senza nessuna
// logica di pulizia. Sta da sola perché i due consumatori hanno bisogni
// diversi — la pagina vuole il kit intero, l'editor soltanto i colori — e
// tenendo qui la sola `fetch` ciascuno importa quello che usa davvero. La
// chiave è la stessa per entrambi, quindi la lettura del database resta **una**
// per sessione: il 26/7 la quota Neon è finita sul serio.

export const CHIAVE_BRAND_KIT = ["brand-kit"] as const;

/** Il corpo della risposta: `data` e' il kit ATTIVO, `kit` l'elenco (v26). */
export interface RispostaBrand {
  data: unknown;
  kit?: { id: string; nome: string; attivo: boolean; colori: string[] }[];
  /**
   * Quanti kit dà il piano di chi ha chiesto (5/8). Facoltativo perché una
   * risposta vecchia in cache non ce l'ha: chi legge ripiega su 1, cioè il
   * piano più povero. Offrire meno del dovuto è un fastidio; offrire più del
   * dovuto è un pulsante che il server poi rifiuta.
   */
  max?: number;
  /** Il piano risolto, per i messaggi: «col Pro ne hai cinque». */
  piano?: string;
}

/**
 * Torna il corpo grezzo: la normalizzazione la fa chi legge, con cio' che gli
 * serve.
 *
 * Dal 30/7 torna il corpo INTERO e non piu' solo `data`: il pannello ha bisogno
 * dell'elenco dei kit, l'editor dei soli colori del kit attivo, e la chiave
 * della richiesta resta **una** — cioe' una lettura del database per sessione,
 * che dal 26/7 e' una regola e non una preferenza.
 */
export const leggiBrandKit = async (): Promise<RispostaBrand | null> => {
  const risposta = await fetch("/api/brand");
  // Senza sessione o senza tabella non si lancia: un kit assente non deve
  // rompere l'editor, che ha ben altro da fare.
  if (!risposta.ok) return null;
  const corpo = await risposta.json().catch(() => null);
  if (!corpo) return null;
  return { data: corpo.data ?? null, kit: Array.isArray(corpo.kit) ? corpo.kit : [] };
};
