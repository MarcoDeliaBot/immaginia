// ─────────────────────────────────────────────────────────────────────────────
// LA MATEMATICA DEL VISORE, FUORI DAL COMPONENTE (13/8 — voce 111)
//
// ── PERCHÉ ESISTE ──
// `AnteprimaGrande` aveva questi conti scritti dentro il corpo dei gestori di
// evento. Finché lo zoom era «rotella e due pulsanti» si leggevano bene; col
// gesto a due dita no, perché il pizzico ha uno stato suo (la distanza di
// partenza, la scala di partenza) e mescolarlo al trascinamento dentro lo
// stesso `onPointerMove` fa un gestore che nessuno può leggere né provare.
//
// E soprattutto: **un conto dentro un gestore di evento si prova solo aprendo
// un browser.** Qui sono funzioni pure — un test le chiama e guarda il numero.
// Il difetto che questo file esiste per rendere visibile è quello dell'ancora:
// «ingrandisci dove sto puntando» e «ingrandisci al centro» differiscono di un
// termine, sono indistinguibili a occhio nel codice, e in un browser si vedono
// solo se sai già cosa cercare.
//
// ⚠️ NIENTE React qui dentro, e nessun accesso al DOM: chi chiama misura (un
// `getBoundingClientRect`, un `PointerEvent`) e passa numeri.
// ─────────────────────────────────────────────────────────────────────────────

/** Sotto il 5% non si vede niente; sopra il 1600% si contano i pixel. */
export const ZOOM_MIN = 0.05;
export const ZOOM_MAX = 16;

/**
 * Il passo della rotella e quello dei pulsanti sono DIVERSI, e non per caso:
 * un giro di rotella arriva in decine di eventi, un clic su «+» è uno solo.
 * Con lo stesso passo o la rotella è inservibile o i pulsanti sono lenti.
 */
export const PASSO_ROTELLA = 1.15;
export const PASSO_PULSANTE = 1.25;

/** Il margine attorno all'immagine quando è «adattata» alla finestra. */
export const ARIA = 48;

export interface Punto {
  x: number;
  y: number;
}

export interface Rettangolo {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Una scala utilizzabile: dentro i limiti, e mai NaN.
 *
 * ⚠️ Solo NaN ricade sul minimo. Il primo tentativo scartava tutto ciò che non
 * era finito (`!Number.isFinite`), e mandava **+∞ sul minimo**: un pizzico
 * degenere — due dita che si separano da distanza zero — invece di fermarsi al
 * tetto rimpiccioliva l'immagine fino a farla sparire. Un infinito ha un segno,
 * e `Math.min`/`Math.max` lo sanno già trattare; NaN no, ed è l'unico caso che
 * ha davvero bisogno di una risposta inventata.
 */
export const limitaScala = (valore: number): number => {
  if (Number.isNaN(valore)) return ZOOM_MIN;
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, valore));
};

/**
 * Lo zoom **ancorato a un punto**: `ancora` resta fermo dov'è mentre la scala
 * cambia. È la differenza fra «ingrandisci qui» e «ingrandisci, poi cercatelo
 * trascinando».
 *
 * `ancora` e `scostamento` sono misurati **dal centro della zona**, non dal suo
 * angolo: l'immagine è centrata dal layout (`place-items-center`), quindi lo
 * scostamento zero è il centro e non l'origine. Passare coordinate di finestra
 * qui dentro è l'errore facile — il risultato sembra funzionare al centro dello
 * schermo e sbaglia sempre di più verso i bordi.
 *
 * Il conto: il punto sotto il dito si trova a `(ancora − scostamento)` dal
 * centro dell'immagine; dopo aver moltiplicato la scala per `k` quella distanza
 * diventa `k · (ancora − scostamento)`, e perché il punto NON si muova lo
 * scostamento nuovo deve valere `ancora − k · (ancora − scostamento)`.
 */
export const zoomAncorato = (
  scala: number,
  chiesta: number,
  scostamento: Punto,
  ancora: Punto = { x: 0, y: 0 },
): { scala: number; scostamento: Punto } => {
  const nuova = limitaScala(chiesta);
  // `scala` zero è lo stato iniziale, prima che la misura arrivi: k = 1 lascia
  // lo scostamento com'è invece di produrre un infinito.
  const k = scala > 0 ? nuova / scala : 1;
  return {
    scala: nuova,
    scostamento: {
      x: ancora.x - k * (ancora.x - scostamento.x),
      y: ancora.y - k * (ancora.y - scostamento.y),
    },
  };
};

/** La distanza fra due dita. */
export const distanzaFra = (a: Punto, b: Punto): number =>
  Math.hypot(b.x - a.x, b.y - a.y);

/**
 * Il punto di mezzo fra due dita, riportato **al centro della zona** — cioè
 * nella stessa unità che `zoomAncorato` si aspetta.
 */
export const centroFra = (a: Punto, b: Punto, zona: Rettangolo): Punto => ({
  x: (a.x + b.x) / 2 - (zona.left + zona.width / 2),
  y: (a.y + b.y) / 2 - (zona.top + zona.height / 2),
});

/**
 * Un punto della finestra riportato al centro della zona. Serve alla rotella,
 * che parla in coordinate di finestra.
 */
export const versoIlCentro = (punto: Punto, zona: Rettangolo): Punto => ({
  x: punto.x - (zona.left + zona.width / 2),
  y: punto.y - (zona.top + zona.height / 2),
});

/**
 * La scala che un pizzico chiede: quanto si sono allontanate le dita rispetto a
 * quando si sono posate, applicato alla scala di allora.
 *
 * ⚠️ Si parte SEMPRE dalla scala di inizio gesto e non da quella corrente, e la
 * ragione **non** è l'arrotondamento: moltiplicare fotogramma per fotogramma
 * accumula sì un errore, ma è di 4·10⁻¹⁵ su un gesto da 400 mosse — invisibile,
 * e non varrebbe una riga di commento. La ragione è il TETTO. Chi allarga le
 * dita oltre il 1600 % si ferma al limite; se da lì si riparte moltiplicando,
 * la strada del ritorno è più corta di quella dell'andata, e richiudendo le
 * dita dove erano l'immagine torna a una scala **diversa** da quella di
 * partenza. Misurato: partendo da 2, un gesto che sfora e rientra finisce a
 * 0,8 — due volte e mezzo fuori. Partendo dalla distanza iniziale il limite
 * taglia il risultato senza mai entrare nella storia del gesto.
 */
export const scalaDelPizzico = (
  scalaIniziale: number,
  distanzaIniziale: number,
  distanzaOra: number,
): number => {
  // Due dita esattamente sovrapposte darebbero una divisione per zero: in quel
  // caso il gesto non dice ancora niente, e la scala non cambia.
  if (!(distanzaIniziale > 0)) return limitaScala(scalaIniziale);
  return limitaScala(scalaIniziale * (distanzaOra / distanzaIniziale));
};

/**
 * La scala che fa stare l'immagine INTERA nella zona.
 *
 * Il `Math.min(…, 1)` finale è la regola «non si ingrandisce per riempire»: una
 * miniatura da 200 px stirata a tutto schermo è peggio della miniatura.
 */
export const scalaCheAdatta = (
  zona: { width: number; height: number },
  larghezza: number,
  altezza: number,
): number => {
  const s = Math.min(
    (zona.width - ARIA) / larghezza,
    (zona.height - ARIA) / altezza,
    1,
  );
  // Una zona più piccola del margine darebbe un numero negativo, e un'immagine
  // di scala negativa è un'immagine capovolta e invisibile: meglio 1.
  return Number.isFinite(s) && s > 0 ? s : 1;
};
