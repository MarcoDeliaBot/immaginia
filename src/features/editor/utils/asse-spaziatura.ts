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
//  2. altrimenti, riquadro che contiene tutto piu' LARGO che alto → orizzontale;
//  3. piu' ALTO che largo → verticale.
// La griglia viene per prima di proposito: una griglia 3×2 e' anche piu' larga
// che alta, e la regola 2 da sola la spazierebbe a meta'.
//
// ── PERCHE' RIGHE E COLONNE SI CONTANO PER SOVRAPPOSIZIONE ──
// «Quante righe ci sono» non si puo' leggere dai centri: sei rettangoli
// appoggiati su una linea hanno sei centri diversi al pixel, e contarli
// darebbe sei righe. Si guarda invece se le loro ALTEZZE si sovrappongono: due
// oggetti che si toccano in verticale stanno sulla stessa riga anche se il
// centro non combacia. Lo stesso, girato, per le colonne.
//
// ⚠️ IL PAREGGIO ESATTO (riquadro quadrato) VA A ORIZZONTALE. Non e' una
// preferenza estetica: e' la disposizione che la gente prova per prima, e un
// caso indeciso deve comunque fare qualcosa — un pulsante che tace quando la
// selezione e' quadrata sarebbe un pulsante rotto.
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

  const sinistra = Math.min(...riquadri.map((r) => r.left));
  const destra = Math.max(...riquadri.map((r) => r.left + r.width));
  const alto = Math.min(...riquadri.map((r) => r.top));
  const basso = Math.max(...riquadri.map((r) => r.top + r.height));
  return destra - sinistra >= basso - alto ? "h" : "v";
};
