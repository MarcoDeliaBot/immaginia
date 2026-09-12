// ─────────────────────────────────────────────────────────────────────────────
// VOCE 135, tranche 1 interfaccia (245) — LA RACCOLTA LATO CLIENT.
//
// La pagina /genera-immagini parla con le rotte della 227 con `fetch` grezzo
// (le rotte sono statement singoli e non entrano nel tipo RPC di Hono — è la
// regola di CLAUDE.md). Qui sta la logica che quel fetch muove: togliere una
// voce dall'elenco, rimetterla DOV'ERA quando qualcuno preme «Annulla»,
// leggere l'esito del server, costruire l'indirizzo della chiave.
//
// Puro: niente fetch qui dentro, niente React — un test decide ogni ramo, e
// i casi del server (200/404/410) sono decisi qui, non sparsi nel componente.
// ─────────────────────────────────────────────────────────────────────────────

/** L'esito di `DELETE /immagini/:chiave`, letto dallo status. */
export type EsitoRimozione = "fatto" | "non-trovata" | "errore";

/** L'esito di `POST /immagini/:chiave/ripristina`: in più il 410 «scaduto». */
export type EsitoRipristino = "fatto" | "non-trovata" | "scaduto" | "errore";

/** La forma di una voce dell'elenco, quel che il GET restituisce. */
export interface VoceRaccolta {
  chiave: string;
  url: string;
  prompt: string;
  width: number;
  height: number;
  createdAt: string;
}

/**
 * L'elenco senza la voce tolta. Le altre restano nello stesso ordine: la
 * rimozione è un filtro, non un riordino.
 */
export const senzaChiave = <T extends { chiave: string }>(
  tenute: readonly T[],
  chiave: string,
): T[] => tenute.filter((t) => t.chiave !== chiave);

/**
 * Rimette `voce` al posto di prima — l'«Annulla» che rimette in coda una
 * foto che stava in mezzo non è un ripristino. Se mentre l'immagine era
 * fuori l'elenco è cresciuto, l'indice di prima può superare la fine: va in
 * coda invece che in errore; negativo, in testa.
 */
export const reinserisci = <T>(tenute: readonly T[], voce: T, indice: number): T[] => {
  const copia = [...tenute];
  const posto = Math.min(Math.max(indice, 0), copia.length);
  copia.splice(posto, 0, voce);
  return copia;
};

/** 200 → fatto, 404 → non era più sua, tutto il resto → errore. */
export const esitoRimozione = (status: number): EsitoRimozione =>
  status === 200 ? "fatto" : status === 404 ? "non-trovata" : "errore";

/** 200 → fatto, 404 → non trovata, 410 → scaduto (finestra di 7 giorni). */
export const esitoRipristino = (status: number): EsitoRipristino =>
  status === 200 ? "fatto" : status === 404 ? "non-trovata" : status === 410 ? "scaduto" : "errore";

/**
 * L'indirizzo della rotta per una chiave.
 *
 * ⚠️ La chiave contiene BARRE (`generate/<utente>/<id>.png`) e il `{.+}` delle
 * rotte della 227 è scritto apposta per prenderle tutte: codificare la chiave
 * intera la spezzerebbe (`%2F`), e la rotta non la riconoscerebbe più. Si
 * codifica segmento per segmento: le barre restano barre, i caratteri fuori
 * dall'ASCII sicuro diventano %xx dentro il loro segmento.
 */
export const indirizzoImmagine = (chiave: string): string =>
  `/api/ai/immagini/${chiave
    .split("/")
    .map((segmento) => encodeURIComponent(segmento))
    .join("/")}`;
