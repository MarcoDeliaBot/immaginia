// ─────────────────────────────────────────────────────────────────────────────
// SELEZIONE A RETTANGOLO, CONVENZIONE CAD (31/7) — richiesta di Marco.
//
//   «Da sinistra a destra ("finestra"): seleziona solo ciò che sta interamente
//    dentro il rettangolo. Da destra a sinistra ("intersezione"): seleziona
//    tutto ciò che il rettangolo tocca, anche solo sfiorato.»
//
// ── DA DOVE SI PARTIVA ──
// Il canvas nasceva senza `selectionFullyContained`, quindi valeva il
// predefinito di Fabric: `false`, cioè **intersezione**. Una regola sola in
// tutte e due le direzioni — il rettangolo prendeva tutto quello che sfiorava,
// e non c'era nessun modo di chiedere l'altra. Chi voleva il gruppo senza lo
// sfondo che ci stava sotto non poteva averlo.
//
// ── PERCHÉ IL VERSO, E NON UN TASTO ──
// È l'unico modo di avere due regole **senza aggiungere né un tasto né un
// menu**: il verso del trascinamento è un'informazione che la persona sta già
// producendo, e che fino a oggi buttavamo via. Chi non conosce la convenzione
// non se ne accorge, perché il caso comune — trascinare verso destra — resta
// il gesto di sempre.
//
// ── PERCHÉ QUESTO FILE È PURO ──
// Qui non si tocca il canvas: si decide soltanto. Il difetto che questa
// separazione impedisce non è un errore a schermo — è una selezione che prende
// una cosa in più o in meno, che si nota solo dopo aver spostato il gruppo
// sbagliato. Una regola così si misura contando, e contare vuole una funzione
// che non abbia bisogno di un browser.
// ─────────────────────────────────────────────────────────────────────────────

/** Le due regole della convenzione CAD. */
export type VersoSelezione = "finestra" | "intersezione";

/**
 * Sotto questa distanza il verso NON è deciso.
 *
 * Senza soglia, un trascinamento quasi verticale avrebbe un `dx` che oscilla
 * fra positivo e negativo a ogni movimento del mouse: il rettangolo
 * sfarfallerebbe fra continuo e tratteggiato e la regola cambierebbe sotto le
 * dita. Quattro pixel sono pochi da percepire e abbastanza da non oscillare.
 *
 * E protegge anche il clic semplice: `_collectObjects` di Fabric, su un
 * rettangolo di misura zero, non seleziona **niente** se `fullyContained` è
 * acceso. Restando indecisi sotto i 4 px, un clic non incontra mai quel caso.
 */
export const SOGLIA_VERSO_PX = 4;

/** Il tratteggio dell'intersezione, in pixel dello schermo (non del foglio). */
export const TRATTEGGIO_INTERSEZIONE: readonly number[] = [6, 4];

export interface StatoVerso {
  /** Dove è cominciato il trascinamento, in coordinate del foglio. */
  readonly partenzaX: number;
  /** Deciso **una volta sola**: vedi `aggiornaVerso`. */
  readonly verso: VersoSelezione | null;
  /** Col dito il verso non è un gesto deliberato: vedi `iniziaTrascinamento`. */
  readonly bloccato: boolean;
}

/**
 * Comincia un trascinamento a partire da una x del foglio.
 *
 * `conDito` blocca la decisione per sempre: da telefono il verso non è una
 * scelta, è come è capitato di appoggiare la mano. Regalare una regola
 * invisibile a chi non ha modo di vederla è peggio del non averla, quindi lì
 * resta l'intersezione — cioè esattamente il comportamento di prima.
 */
export const iniziaTrascinamento = (
  partenzaX: number,
  conDito = false,
): StatoVerso => ({ partenzaX, verso: null, bloccato: conDito });

/**
 * Aggiorna il verso con la x corrente.
 *
 * **Deciso una volta, non si cambia più.** Se il verso seguisse il mouse
 * istante per istante, chi allarga a destra e poi torna indietro vedrebbe la
 * selezione ribaltarsi a metà gesto: gli oggetti sfiorati entrerebbero e
 * uscirebbero mentre li sta ancora inquadrando. Nei CAD funziona così da
 * trent'anni, ed è la ragione per cui `verso` non torna mai a `null`.
 */
export const aggiornaVerso = (
  stato: StatoVerso,
  x: number,
  soglia: number = SOGLIA_VERSO_PX,
): StatoVerso => {
  if (stato.bloccato || stato.verso) return stato;
  const dx = x - stato.partenzaX;
  if (!Number.isFinite(dx) || Math.abs(dx) < soglia) return stato;
  return { ...stato, verso: dx > 0 ? "finestra" : "intersezione" };
};

export interface RegoleSelezione {
  /** L'opzione di Fabric: `true` prende solo ciò che è interamente dentro. */
  readonly selectionFullyContained: boolean;
  /** Continuo per la finestra, tratteggiato per l'intersezione. */
  readonly selectionDashArray: readonly number[];
}

/**
 * Le due regole, più il caso «non ancora deciso».
 *
 * **Finché il verso non è deciso vale l'intersezione**, che è il comportamento
 * che Immaginia ha sempre avuto: nel dubbio non si cambia niente sotto ai
 * piedi di nessuno. E il rettangolo resta **continuo**, perché mostrare il
 * tratteggio prima di aver deciso vorrebbe dire annunciare una regola che
 * potrebbe non essere quella.
 */
export const regoleDelVerso = (verso: VersoSelezione | null): RegoleSelezione =>
  verso === "finestra"
    ? { selectionFullyContained: true, selectionDashArray: [] }
    : {
        selectionFullyContained: false,
        selectionDashArray:
          verso === "intersezione" ? TRATTEGGIO_INTERSEZIONE : [],
      };

/**
 * Che cosa prenderebbe il rettangolo, secondo la regola scelta.
 *
 * Questa funzione **non serve al prodotto** — a selezionare ci pensa Fabric.
 * Serve alle prove: è la definizione di «finestra» e «intersezione» scritta in
 * un posto dove si può contare. Se un giorno Fabric cambiasse comportamento, il
 * confronto fra questa e la realtà è quello che se ne accorge.
 *
 * I riquadri sono in coordinate del foglio, con `x2 ≥ x1` e `y2 ≥ y1`: il verso
 * decide la **regola**, non l'orientamento del rettangolo.
 */
export interface Riquadro {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
}

export const rientraNellaSelezione = (
  oggetto: Riquadro,
  selezione: Riquadro,
  verso: VersoSelezione | null,
): boolean => {
  const dentro =
    oggetto.x1 >= selezione.x1 &&
    oggetto.y1 >= selezione.y1 &&
    oggetto.x2 <= selezione.x2 &&
    oggetto.y2 <= selezione.y2;
  if (verso === "finestra") return dentro;
  // Intersezione: basta che si tocchino. I bordi che si sfiorano contano —
  // «anche solo sfiorato» sono le parole della richiesta.
  return (
    oggetto.x1 <= selezione.x2 &&
    oggetto.x2 >= selezione.x1 &&
    oggetto.y1 <= selezione.y2 &&
    oggetto.y2 >= selezione.y1
  );
};
