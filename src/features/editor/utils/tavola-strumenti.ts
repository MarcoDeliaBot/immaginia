// ─────────────────────────────────────────────────────────────────────────────
// LA TAVOLA DEGLI STRUMENTI SU TELEFONO — VERSO DELLA FRECCIA E SOGLIE DEL
// TRASCINAMENTO (16/8, richiesta di Marco).
//
// ── PERCHE' ESISTE ──
// «Da cellulare, quando è esplosa la tavola delle opzioni, per chiudere la
// tavola la freccia deve essere rivolta verso il basso… devo anche poterla
// trascinare in basso per chiuderla.»
//
// Il verso della freccia e la decisione «chiudo o rientro?» sono le due cose
// che si possono sbagliare in silenzio, quindi stanno QUI: funzioni pure, senza
// React, senza DOM, provate una per una in `tests/tavola-strumenti.test.ts`.
// Il componente si limita a leggere il dito e a chiamarle.
//
// ── PERCHE' DUE SOGLIE E NON UNA ──
// Una soglia di sola distanza costringe a un gesto lungo: chi dà uno scatto
// corto e deciso verso il basso — il gesto naturale per «via» — vedrebbe la
// tavola tornare su, e proverebbe due o tre volte prima di cercare il pulsante.
// Una soglia di sola velocità, al contrario, ignora chi accompagna la tavola
// piano fino in fondo. Valgono entrambe, in OR.
// ─────────────────────────────────────────────────────────────────────────────

/** Dove punta la freccia del comando che apre/chiude la tavola. */
export type VersoFreccia = "su" | "giu";

/** Cosa fare quando il dito si stacca. */
export type EsitoTrascinamento = "chiudi" | "rientra";

/**
 * Quanto si «frena» il trascinamento verso l'ALTO. La tavola non cresce oltre
 * la sua altezza: tirando in su si concede un quarto del movimento, così il
 * dito riceve una risposta (la tavola è viva) ma il gesto dice da sé che di là
 * non si va.
 */
export const RESISTENZA_VERSO_ALTO = 4;

/** Un quarto dell'altezza della tavola: oltre, il gesto è una chiusura. */
export const FRAZIONE_CHIUSURA = 0.25;

/**
 * ...ma mai meno di 64 px. Su uno schermo corto un quarto della tavola sono
 * poche decine di pixel, e un dito che scorre di traverso la chiuderebbe per
 * sbaglio. 64 px è la distanza che un pollice non percorre per caso.
 */
export const SPOSTAMENTO_MINIMO_CHIUSURA = 64;

/** 0,5 px/ms = 500 px al secondo: la velocità di uno scatto, non di un tocco. */
export const VELOCITA_CHIUSURA = 0.5;

/**
 * Anche lo scatto più veloce deve aver percorso qualcosa: senza questo minimo,
 * il tremolio di un dito che si appoggia e si stacca in 10 ms produce una
 * velocità altissima su 3 px, e la tavola sparirebbe a un semplice tocco.
 */
export const SPOSTAMENTO_MINIMO_PER_SCATTO = 24;

/**
 * Il verso della freccia si LEGGE dallo stato, non è scritto nel componente:
 * aperta → la freccia punta in basso, cioè dove la tavola sta per andare;
 * chiusa → punta in alto, cioè da dove tornerà.
 */
export const versoDellaFreccia = (aperta: boolean): VersoFreccia =>
  aperta ? "giu" : "su";

/** Di quanto si sposta davvero la tavola mentre il dito si muove di `delta`. */
export const spostamentoVisibile = (delta: number): number =>
  delta >= 0 ? delta : delta / RESISTENZA_VERSO_ALTO;

/** La distanza oltre la quale il trascinamento chiude, per una data altezza. */
export const sogliaDiChiusura = (altezza: number): number =>
  Math.max(SPOSTAMENTO_MINIMO_CHIUSURA, altezza * FRAZIONE_CHIUSURA);

/**
 * Oltre questi millisecondi un tratto è troppo vecchio per dire la velocità
 * di ADESSO: chi scende piano per un secondo e poi si ferma non sta scattando.
 */
export const FINESTRA_VELOCITA = 100;

/**
 * ...e sotto questi, la misura non è una misura. Due eventi puntatore separati
 * da mezzo millisecondo danno velocità di migliaia di px/s anche per uno
 * spostamento di pochi pixel: è il caso di un gesto sintetico, ma capita anche
 * a un dito che si appoggia. Un tratto così breve vale zero, e decide la
 * distanza.
 */
export const DURATA_MINIMA_VELOCITA = 8;

/** Velocità in px/ms di un tratto, oppure 0 se il tratto è troppo breve. */
export const velocitaDelTratto = (deltaY: number, deltaT: number): number =>
  deltaT >= DURATA_MINIMA_VELOCITA ? deltaY / deltaT : 0;

export interface Trascinamento {
  /** Pixel percorsi dal dito rispetto al punto di presa: positivo = in basso. */
  spostamento: number;
  /** Altezza della tavola in pixel. */
  altezza: number;
  /** Velocità dell'ultimo tratto in px/ms: positiva = verso il basso. */
  velocita: number;
}

export const esitoDelTrascinamento = ({
  spostamento,
  altezza,
  velocita,
}: Trascinamento): EsitoTrascinamento => {
  // Chi sta RISALENDO di scatto ha già cambiato idea: la tavola resta, anche se
  // un attimo prima era scesa oltre la soglia. Senza questo, un gesto di
  // ripensamento chiude lo stesso e sembra che il telefono non ascolti.
  if (velocita <= -VELOCITA_CHIUSURA) return "rientra";
  if (velocita >= VELOCITA_CHIUSURA && spostamento >= SPOSTAMENTO_MINIMO_PER_SCATTO) {
    return "chiudi";
  }
  return spostamento >= sogliaDiChiusura(altezza) ? "chiudi" : "rientra";
};
