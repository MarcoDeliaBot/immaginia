// ─────────────────────────────────────────────────────────────────────────────
// DOVE FINISCE UNA SCHEDA QUANDO LA LASCI (30/7)
//
// ── PERCHÉ UN NUMERO CON LA VIRGOLA E NON UNA POSIZIONE 1, 2, 3 ──
// Con le posizioni intere, infilare una scheda al secondo posto vuol dire
// riscrivere tutte quelle sotto: su una colonna da cinquanta, cinquanta
// scritture per un trascinamento. Con i numeri decimali la scheda prende il
// valore **a metà** fra i suoi due vicini e **nessun'altra riga si tocca**.
//
// È la stessa idea che usano Trello e Jira, e il motivo per cui il
// trascinamento lì è istantaneo: la posizione la calcola il browser, la scrive
// una riga sola, e se la scrittura fallisce si rimette la scheda dov'era.
//
// ── IL DIFETTO CHE QUESTO SCHEMA HA, E COME SI CHIUDE ──
// Dimezzando all'infinito i numeri finiscono: dopo una cinquantina di
// spostamenti nello stesso punto lo spazio fra due vicini diventa più piccolo
// di quanto un numero possa rappresentare, e due schede finiscono con la stessa
// posizione — cioè in un ordine casuale, che è il difetto peggiore perché non
// somiglia a un guasto. `serveRinumerare` lo vede prima che succeda, e
// `rinumera` rimette le distanze a posto in una scrittura sola.
//
// Tutto qui dentro è **puro**: nessuna data, nessun database, nessun DOM. È
// quello che permette di provare il caso «cinquanta spostamenti nello stesso
// punto» in un millisecondo invece che con cinquanta trascinamenti a mano.
// ─────────────────────────────────────────────────────────────────────────────

/** Distanza fra due schede appena create. Ampia apposta: lascia spazio sotto. */
export const PASSO = 1024;

/**
 * Sotto questa distanza si rinumera.
 *
 * Non è un valore a caso: `Number.EPSILON` è ~2.2e-16, e fermarsi a 1e-6 lascia
 * dieci ordini di grandezza di margine — cioè si rinumera molto prima che
 * l'ordine possa diventare ambiguo, non un attimo dopo.
 */
export const DISTANZA_MINIMA = 1e-6;

export interface Ordinabile {
  id: string;
  posizione: number;
}

/**
 * La posizione fra due vicini. `undefined` vuol dire «non c'è nessuno di là».
 *
 * In cima e in fondo si scala di un passo intero invece di dimezzare: così
 * aggiungere in fondo mille volte non consuma precisione.
 */
export const posizioneFra = (prima?: number, dopo?: number): number => {
  if (prima === undefined && dopo === undefined) return PASSO;
  if (prima === undefined) return (dopo as number) - PASSO;
  if (dopo === undefined) return prima + PASSO;
  return (prima + dopo) / 2;
};

/** Le schede di una colonna, dalla prima all'ultima. */
export const inOrdine = <T extends Ordinabile>(carte: T[]): T[] =>
  [...carte].sort((a, b) =>
    a.posizione === b.posizione ? a.id.localeCompare(b.id) : a.posizione - b.posizione,
  );

/**
 * Dove va a finire una scheda lasciata al posto `indice` di una colonna.
 *
 * `carte` sono quelle della colonna di **destinazione**, senza quella che si sta
 * spostando: chi chiama la toglie prima, perché altrimenti «lasciala dove sta»
 * calcolerebbe la posizione fra sé e sé.
 */
export const posizionePerIndice = (carte: Ordinabile[], indice: number): number => {
  const ord = inOrdine(carte);
  const dentro = Math.max(0, Math.min(indice, ord.length));
  return posizioneFra(ord[dentro - 1]?.posizione, ord[dentro]?.posizione);
};

/** `true` se due schede si sono avvicinate troppo per restare distinguibili. */
export const serveRinumerare = (carte: Ordinabile[]): boolean => {
  const ord = inOrdine(carte);
  for (let i = 1; i < ord.length; i += 1) {
    if (ord[i].posizione - ord[i - 1].posizione < DISTANZA_MINIMA) return true;
  }
  return false;
};

/** Rimette le distanze: stesso ordine, posizioni pulite. */
export const rinumera = <T extends Ordinabile>(carte: T[]): T[] =>
  inOrdine(carte).map((c, i) => ({ ...c, posizione: (i + 1) * PASSO }));

/**
 * Le colonne di una bacheca nuova.
 *
 * Sono un **punto di partenza**, non una legge: si rinominano e si cancellano.
 * Una bacheca vuota con «aggiungi la prima colonna» è tecnicamente più pulita e
 * praticamente peggiore — chi la apre deve inventarsi una tassonomia prima di
 * poter fare qualsiasi cosa, e la maggior parte delle persone chiude.
 */
export const COLONNE_INIZIALI = ["Da fare", "In corso", "Fatto"] as const;
