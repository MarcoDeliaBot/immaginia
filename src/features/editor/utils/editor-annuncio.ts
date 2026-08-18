// ---------------------------------------------------------------------------
// ANNUNCIO DI INSERIMENTO — MODULO LEGGERO (voce 95, riduzione eager).
//
// Estratto da `editor-elaborazione.ts`: la meta' "senza ancora" di
// `corsaConImmagine` non tocca la macchina a stati ne' i filtri. Vive qui, in un
// modulo indipendente, cosi' che INSERIRE una foto (barra in alto, pannello
// Immagini, cornici) non tiri giu' il chunk contaminato del core+kernel. Una
// sola implementazione; le stesse due garanzie: non rifiuta mai, e `riuscito`/
// `fallito` non si chiamano mai tutti e due sulla stessa corsa.
// ---------------------------------------------------------------------------

export interface AnnuncioInserimento {
  /**
   * L'inserimento vero. Torna `true` **solo a immagine davvero entrata** — è
   * il contratto di `addImage` e di `fillFrameWithImage`, che dal 18/8
   * (voce 179) risolvono LO STESSO tipo — l'oggetto entrato o `null` —
   * sia quando il caricamento fallisce sia quando non c'è dove metterla.
   *
   * `undefined` è previsto: `editor?.…` con l'editor non ancora pronto non
   * torna una promessa, e quel caso non è un successo.
   */
  // Dal 18/8 l'inserimento puo' anche tornare L'OGETTO creato (voce 114: il
  // confronto prima/dopo ha bisogno di sapere che cosa e' entrato). Qui si
  // guarda solo la VERIDICITA': true come prima, un oggetto come riuscito,
  // null/false/undefined come fallito.
  inserisci: () => Promise<boolean | unknown> | undefined;
  /** Si chiama SOLO a inserimento avvenuto. */
  riuscito: () => void;
  /** Inserimento non avvenuto: a vuoto, senza editor, o con un errore. */
  fallito: (errore?: unknown) => void;
  /**
   * L'ANNUNCIO stesso è esploso — non l'inserimento. Assente = si registra in
   * console.
   *
   * ⚠️ NON È `fallito`, ed è la differenza che questa voce ha pagato: la foto
   * è entrata davvero, e mostrare un errore perché il messaggio che lo
   * raccontava è andato storto sarebbe una bugia sul lavoro, non sul messaggio.
   */
  avvisoRotto?: (errore: unknown) => void;
}

const registraRottura = (o: AnnuncioInserimento, errore: unknown): void => {
  if (!o.avvisoRotto) {
    console.error("[annuncio]", errore);
    return;
  }
  // ⚠️ Anche il notificatore di rottura puo' esplodere. Una segnalazione
  // SECONDARIA non deve mai far rifiutare l'annuncio ne' cambiare
  // `riuscito`/`fallito`: se `avvisoRotto` solleva, ricade in console e basta.
  try {
    o.avvisoRotto(errore);
  } catch (secondario) {
    console.error("[annuncio] avvisoRotto ha sollevato", secondario, errore);
  }
};

/** Chiama un annuncio senza lasciar uscire la sua eventuale eccezione. */
const annuncia = (o: AnnuncioInserimento, fn: () => void): void => {
  try {
    fn();
  } catch (errore) {
    registraRottura(o, errore);
  }
};

/**
 * Annuncia l'esito di un inserimento **dopo** che è avvenuto.
 *
 * ⚠️ È LA META' «SENZA ANCORA» DI `corsaConImmagine`, ed esiste perché la
 * stessa bugia stava anche fuori dall'immagine (voce 95). Le porte che
 * INSERISCONO una foto — «Importa immagine» e «Apri PDF» nella barra in alto,
 * la foto del pannello Immagini — producono qualcosa che ancora non esiste:
 * non c'è un oggetto su cui posare l'attesa, quindi non passano di lì. Ma
 * chiamavano `editor?.addImage(...)` **senza aspettarla** e annunciavano
 * subito: l'attesa si spegneva, o il successo compariva, col foglio ancora
 * vuoto — e un inserimento fallito veniva dichiarato riuscito.
 *
 * Qui l'ordine è uno solo e sta scritto una volta sola: prima l'inserimento,
 * poi l'annuncio, e `false` è un errore come qualunque altro.
 *
 * Le due garanzie, e sono garanzie perché le fa QUESTO CORPO, non i chiamanti:
 *  · **non rifiuta mai** — nessun ramo lascia uscire un'eccezione, nemmeno
 *    quella di un annuncio. Chi scrive `void …` non può produrre un rifiuto
 *    non gestito, e chi ha un `try` intorno non può vedersi arrivare nel
 *    `catch` qualcosa che non è un inserimento fallito;
 *  · **`riuscito` e `fallito` non si chiamano mai tutti e due** sulla stessa
 *    corsa: un annuncio che esplode finisce in `avvisoRotto`, e l'esito resta
 *    `true` perché l'immagine è entrata davvero.
 *
 * ⚠️ LA STESURA PRECEDENTE PROMETTEVA LA SECONDA COSA E FACEVA L'OPPOSTO.
 * Teneva `riuscito()` fuori dal `try` «perché dentro finirebbe in fallito»:
 * stando fuori, l'eccezione usciva dalla funzione e la promessa veniva
 * **rifiutata** — e i due chiamanti della barra in alto, che avevano un
 * `try/catch` intorno all'`await`, la trasformavano in `fallito(errore)`.
 * Cioè i due messaggi insieme, per la strada opposta a quella descritta. Un
 * commento che promette più di quanto il codice faccia è peggio di nessun
 * commento: chi legge smette di controllare.
 */
export const annunciaDopoInserimento = async (
  o: AnnuncioInserimento,
): Promise<boolean> => {
  let entrata = false;
  try {
    entrata = Boolean(await o.inserisci());
  } catch (errore) {
    annuncia(o, () => o.fallito(errore));
    return false;
  }
  if (!entrata) {
    annuncia(o, () => o.fallito());
    return false;
  }
  annuncia(o, () => o.riuscito());
  return true;
};
