// La richiesta condivisa del Brand Kit: **solo** la chiamata, senza nessuna
// logica di pulizia. Sta da sola perché i due consumatori hanno bisogni
// diversi — la pagina vuole il kit intero, l'editor soltanto i colori — e
// tenendo qui la sola `fetch` ciascuno importa quello che usa davvero. La
// chiave è la stessa per entrambi, quindi la lettura del database resta **una**
// per sessione: il 26/7 la quota Neon è finita sul serio.

export const CHIAVE_BRAND_KIT = ["brand-kit"] as const;

/** Torna il corpo grezzo: la normalizzazione la fa chi legge, con ciò che gli serve. */
export const leggiBrandKit = async (): Promise<unknown> => {
  const risposta = await fetch("/api/brand");
  // Senza sessione o senza tabella non si lancia: un kit assente non deve
  // rompere l'editor, che ha ben altro da fare.
  if (!risposta.ok) return null;
  const corpo = await risposta.json().catch(() => null);
  return corpo?.data ?? null;
};
