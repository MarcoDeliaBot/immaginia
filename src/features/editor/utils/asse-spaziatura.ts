// ─────────────────────────────────────────────────────────────────────────────
// QUALE ASSE, DECISO PRIMA (23/8)
//
// ── PERCHE' ESISTE ──
// Nel pannello a destra «spazia uniformemente» sono DUE pulsanti, orizzontale e
// verticale, ed e' giusto: li' si lavora di precisione. Nella barra che compare
// sopra la selezione ce n'e' UNO SOLO, perche' quella barra e' la via veloce e
// tre pulsanti che fanno la stessa cosa non sono tre funzioni, sono tre dubbi.
// L'asse quindi non lo chiede: lo DEDUCE, e la regola sta scritta qui invece
// che dentro il pulsante — cosi' si puo' provare senza aprire un browser.
//
// ── LA REGOLA, IN TRE RIGHE ──
//  1. griglia vera (piu' righe **e** piu' colonne) → tutti e due gli assi;
//  2. una riga sola e piu' colonne → orizzontale;
//  3. una colonna sola e piu' righe → verticale;
//  4. un mucchio (tutto sovrapposto in tutti e due i versi) → decide il
//     riquadro che contiene tutto: piu' largo che alto → orizzontale.
// La griglia viene per prima di proposito: una griglia 3×2 e' anche piu' larga
// che alta, e la regola del riquadro da sola la spazierebbe a meta'.
//
// ⚠️ E IL RIQUADRO COMPLESSIVO VIENE PER ULTIMO, non per secondo. La prima
// stesura di questo file (23/8) lo consultava subito dopo la griglia, e
// sbagliava l'asse in TUTTI E DUE i versi su forme che si incontrano ogni
// giorno — misurato, non temuto:
//   · tre caselle di testo LARGHE impilate in colonna: il riquadro e' piu'
//     largo che alto, quindi diceva «orizzontale». Con larghezze uguali non
//     muoveva NIENTE mentre il messaggio annunciava di aver spaziato — un
//     comando che mente. Con larghezze diverse (300, 200, 300, tutte a x=0)
//     spostava di 50 px di lato quella in mezzo, ROMPENDO l'allineamento
//     della colonna: non inutile, dannoso.
//   · tre barre ALTE affiancate (le colonne di un grafico): riquadro piu'
//     alto che largo, quindi diceva «verticale», stesso danno girato.
// Righe e colonne sono una MISURA della disposizione; il riquadro e' solo la
// sua ombra. Quando la misura parla, l'ombra tace.
//
// ── PERCHE' RIGHE E COLONNE SI CONTANO PER SOVRAPPOSIZIONE ──
// «Quante righe ci sono» non si puo' leggere dai centri: sei rettangoli
// appoggiati su una linea hanno sei centri diversi al pixel, e contarli
// darebbe sei righe. Si guarda invece se le loro ALTEZZE si sovrappongono: due
// oggetti che si toccano in verticale stanno sulla stessa riga anche se il
// centro non combacia. Lo stesso, girato, per le colonne.
//
// ⚠️ IL PAREGGIO ESATTO VA A ORIZZONTALE, e ormai riguarda solo il mucchio —
// l'unico caso in cui la disposizione e' davvero indecidibile. Non e' una
// preferenza estetica: un caso indeciso deve comunque fare qualcosa, e un
// pulsante che tace sarebbe un pulsante rotto.
// ─────────────────────────────────────────────────────────────────────────────

/** Il minimo che serve sapere di un oggetto: dove sta e quanto e' grosso. */
export type Riquadro = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export type AsseSpaziatura = "h" | "v" | "hv";

/**
 * Quanti gruppi distinti formano gli intervalli dati, contati per
 * sovrapposizione: due intervalli che si toccano stanno nello stesso gruppo.
 */
const gruppi = (intervalli: Array<[number, number]>) => {
  const ordinati = [...intervalli].sort((a, b) => a[0] - b[0]);
  let quanti = 0;
  let fine = Number.NEGATIVE_INFINITY;
  for (const [inizio, termine] of ordinati) {
    // `>=` e non `>`: due riquadri che si sfiorano al pixel sono due gruppi,
    // altrimenti una fila di rettangoli accostati conterebbe come una colonna
    // sola e nessuna griglia verrebbe mai riconosciuta.
    if (inizio >= fine) quanti += 1;
    fine = Math.max(fine, termine);
  }
  return quanti;
};

/**
 * L'asse su cui spaziare una selezione. `null` sotto i tre elementi: con due
 * oggetti non esiste nessuno spazio interno da rendere uguale.
 */
export const asseSpaziatura = (riquadri: Riquadro[]): AsseSpaziatura | null => {
  if (riquadri.length < 3) return null;

  const righe = gruppi(riquadri.map((r) => [r.top, r.top + r.height]));
  const colonne = gruppi(riquadri.map((r) => [r.left, r.left + r.width]));
  if (righe >= 2 && colonne >= 2) return "hv";
  // Una riga sola con piu' colonne e' una FILA, comunque sia fatto il riquadro
  // che la contiene: tre barre alte e strette affiancate restano una fila.
  if (righe === 1 && colonne >= 2) return "h";
  // E lo specchio: una colonna sola con piu' righe e' una COLONNA, anche se i
  // suoi elementi sono larghissimi e il riquadro complessivo viene largo.
  if (colonne === 1 && righe >= 2) return "v";

  // Resta il mucchio: tutto sovrapposto in tutti e due i versi (una riga sola
  // E una colonna sola). Qui non c'e' una disposizione da leggere, quindi
  // decide il riquadro — ed e' l'unico posto dove ha voce.
  const sinistra = Math.min(...riquadri.map((r) => r.left));
  const destra = Math.max(...riquadri.map((r) => r.left + r.width));
  const alto = Math.min(...riquadri.map((r) => r.top));
  const basso = Math.max(...riquadri.map((r) => r.top + r.height));
  return destra - sinistra >= basso - alto ? "h" : "v";
};
