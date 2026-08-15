// ─────────────────────────────────────────────────────────────────────────────
// IL TESTO STA DENTRO LA FORMA — il conto, separato da Fabric (voce 43).
//
// ── PERCHE' ESISTE ──
// Dal 19/7 si scrive dentro una forma col doppio clic, ma la scritta non
// sapeva niente della casella: corpo scelto una volta alla nascita e mai piu'
// toccato. Scrivendo tre righe il testo usciva dal bordo, e rimpicciolendo la
// forma restava grande com'era. Un diagramma con le parole fuori dalle caselle
// non e' un diagramma.
//
// ── LE DUE COSE CHE QUESTO MODULO SA, E CHE FABRIC NON PUO' SAPERE ──
//
// 1. **Il riquadro di una forma non e' la forma.** Un rombo largo 140 e alto
//    100 contiene un rettangolo di 70x50: la meta'. Chi scrive dentro il
//    riquadro esterno vede le parole uscire dai due spigoli laterali pur
//    essendo «dentro» per il calcolo. Vale anche per il parallelogramma (i due
//    lati obliqui mangiano la larghezza), per il documento (l'onda in basso) e
//    per il cilindro (l'ellisse in cima). Le proporzioni qui sotto sono
//    misurate sui tracciati veri di `DIAGRAM_SHAPES`, non stimate.
//
// 2. **Il corpo si cerca, non si calcola.** Quanto e' alto un testo mandato a
//    capo dipende dal carattere, dalla lingua e dall'algoritmo di a capo di
//    Fabric: una formula nostra darebbe un numero credibile e sbagliato, e la
//    prova passerebbe per il motivo sbagliato. Quindi la misura la fa **chi
//    chiama**, con Fabric vero, e questo modulo decide solo QUALI corpi
//    provare e quando fermarsi.
//
// ── IL PAVIMENTO E' UNA REGOLA DEL PROGETTO, NON UN GUSTO ──
// `CLAUDE.md` regola 4: «righe >=13-15px; mai micro-testo. Se la vedi, la
// legge». Quindi il testo si rimpicciolisce **fino a 13 e non oltre**. Sotto
// quella soglia non si continua a rimpicciolire e non si taglia: e' la casella
// che cede, esattamente come gia' fa `misuraNodo` in `diagramma-da-testo.ts`
// per i diagrammi generati dall'AI («il testo non si taglia e non si
// rimpicciolisce: cresce la casella»).
//
// Modulo puro: nessun fabric, nessun DOM. Il conto e' verificabile.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Il corpo piu' piccolo a cui si scende.
 * 13px e' la soglia di `CLAUDE.md` regola 4, non un numero scelto qui.
 */
export const CORPO_MINIMO = 13;

/** Il corpo piu' grande: oltre, una parola sola riempie una casella intera. */
export const CORPO_MASSIMO = 64;

/** Quanto della forma e' davvero scrivibile, in frazione del suo riquadro. */
export interface RapportiInterni {
  /** Frazione della larghezza utilizzabile. */
  w: number;
  /** Frazione dell'altezza utilizzabile. */
  h: number;
  /**
   * Di quanto il centro della zona scrivibile e' spostato rispetto al centro
   * della forma, in frazione dell'altezza. Positivo = piu' in basso.
   * Serve al cilindro, dove l'ellisse in cima non e' scrivibile.
   */
  dy: number;
}

/**
 * La zona scrivibile di ogni forma del catalogo.
 *
 * ⚠️ Sono misure prese sui tracciati di `DIAGRAM_SHAPES`, una per una. Chi
 * aggiunge una forma nuova al catalogo aggiunga la sua riga qui: senza, ricade
 * sul rettangolo generico, che per una forma stretta in punta e' troppo
 * generoso e lascia uscire il testo.
 */
export const RAPPORTI_INTERNI: Record<string, RapportiInterni> = {
  // Rettangolo stondato 160x80: e' scrivibile quasi tutto, resta il margine.
  processo: { w: 0.86, h: 0.8, dy: 0 },
  // Rombo 140x100 con i vertici a meta' dei lati: il rettangolo inscritto piu'
  // grande e' esattamente meta' per meta'. Qui 0,48/0,46 per lasciare un
  // filo di aria prima degli spigoli.
  decisione: { w: 0.48, h: 0.46, dy: 0 },
  // Stadio 150x70: le due semicirconferenze da 35 tolgono larghezza solo se il
  // testo e' alto quanto la forma. Con un'altezza utile del 70% restano circa
  // 129 dei 150 di larghezza; 0,80 e' il valore prudente.
  inizio: { w: 0.8, h: 0.7, dy: 0 },
  // Parallelogramma 160x80 con inclinazione 28: su una fascia centrale alta
  // il 78% la larghezza utile scende a circa 110 su 160.
  dati: { w: 0.66, h: 0.78, dy: 0 },
  // Documento 160x90: l'onda in basso comincia a y=72 e scende a 96. La fascia
  // sicura e' la parte alta, quindi la zona scrivibile e' anche piu' su del
  // centro della forma.
  documento: { w: 0.86, h: 0.6, dy: -0.1 },
  // Cilindro 130x100: l'ellisse in cima arriva a y=36, il fondo si incurva da
  // y=82. Restano 46 di 100, centrati a y=59 invece che a y=50.
  database: { w: 0.8, h: 0.42, dy: 0.09 },
};

/**
 * Il ripiego per tutto cio' che non e' del catalogo: cerchi, stelle, forme
 * disegnate a mano.
 *
 * ⚠️ **E' volutamente identico alla larghezza che il codice usava gia'** (86%
 * del riquadro) — cambiare la larghezza di ogni forma esistente non e' cio'
 * che chiede la voce 43, e si vedrebbe su tutti i progetti gia' salvati. La
 * parte nuova e' l'altezza: prima non c'era **nessun** limite verticale, ed e'
 * da li' che il testo usciva.
 */
export const RAPPORTI_PREDEFINITI: RapportiInterni = { w: 0.86, h: 0.8, dy: 0 };

export const rapportiDi = (forma?: string | null): RapportiInterni =>
  (forma && RAPPORTI_INTERNI[forma]) || RAPPORTI_PREDEFINITI;

export interface RiquadroUtile {
  width: number;
  height: number;
  /** Spostamento del centro rispetto al centro della forma. */
  dy: number;
}

/** La zona scrivibile, in pixel, di una forma di quelle misure. */
export const riquadroUtile = (
  forma: string | null | undefined,
  width: number,
  height: number,
): RiquadroUtile => {
  const r = rapportiDi(forma);
  return {
    // Un minimo perche' una forma schiacciata a zero non produca larghezze
    // negative: il testo resta leggibile, la forma si allarga.
    width: Math.max(24, width * r.w),
    height: Math.max(1, height * r.h),
    dy: height * r.dy,
  };
};

/** Quanto misura il testo a un dato corpo: lo dice chi chiama, con Fabric. */
export interface MisuraTesto {
  /** Altezza totale dopo l'a capo. */
  altezza: number;
  /** La riga piu' larga. Con una parola lunghissima supera il riquadro. */
  larghezza: number;
}

export interface EsitoAdattamento {
  /** Il corpo scelto, sempre fra minimo e massimo compresi. */
  corpo: number;
  /** Quanto misura il testo a quel corpo. */
  misura: MisuraTesto;
  /** Quanto sborda in altezza al corpo scelto. 0 = ci sta. */
  sbordoAltezza: number;
  /** Quanto sborda in larghezza al corpo scelto. 0 = ci sta. */
  sbordoLarghezza: number;
}

/**
 * Il corpo piu' grande che ci sta, fra `min` e `max`.
 *
 * ⚠️ **Perche' una ricerca binaria e non una prova per ogni corpo**: la misura
 * la fa Fabric, e ogni chiamata rimanda a capo tutto il testo. Provandoli tutti
 * sarebbero 52 a capo a ogni tasto premuto, cioe' la scrittura che scatta.
 * Cosi' sono otto.
 *
 * ⚠️ **La ricerca binaria e' lecita perche' la misura e' monotona**: ingrandire
 * il corpo non puo' far diventare il testo piu' basso ne' le righe piu' strette
 * (a parita' di riquadro, un corpo piu' grande produce righe uguali o piu'
 * numerose e comunque piu' alte). Vale per l'altezza e per la riga piu' larga
 * separatamente, quindi vale per le due condizioni messe insieme. Se un giorno
 * qualcuno passasse una misura non monotona questo conto darebbe un risultato
 * plausibile e sbagliato: e' il motivo per cui sta scritto qui.
 *
 * Se nemmeno il minimo ci sta, torna il minimo **e dice di quanto sborda**:
 * decidere che farne (allargare la forma, o impedire che si rimpicciolisca) e'
 * di chi chiama, perche' dipende dal gesto dell'utente.
 */
export const adattaCorpo = (
  misura: (corpo: number) => MisuraTesto,
  utile: { width: number; height: number },
  opzioni: { min?: number; max?: number } = {},
): EsitoAdattamento => {
  const min = Math.max(1, Math.round(opzioni.min ?? CORPO_MINIMO));
  const max = Math.max(min, Math.round(opzioni.max ?? CORPO_MASSIMO));

  const esito = (corpo: number, m: MisuraTesto): EsitoAdattamento => ({
    corpo,
    misura: m,
    sbordoAltezza: Math.max(0, m.altezza - utile.height),
    sbordoLarghezza: Math.max(0, m.larghezza - utile.width),
  });
  const ciSta = (m: MisuraTesto) =>
    m.altezza <= utile.height && m.larghezza <= utile.width;

  const grande = misura(max);
  if (ciSta(grande)) return esito(max, grande);

  const piccolo = misura(min);
  // Nemmeno il minimo ci sta: non si scende sotto, si dice quanto manca.
  if (!ciSta(piccolo)) return esito(min, piccolo);

  // Invariante: `basso` ci sta, `alto` no. Il piu' grande che ci sta sta in
  // mezzo, e a ogni giro l'intervallo si dimezza.
  let basso = min;
  let alto = max;
  let misuraBasso = piccolo;
  while (alto - basso > 1) {
    const mezzo = Math.floor((basso + alto) / 2);
    const m = misura(mezzo);
    if (ciSta(m)) {
      basso = mezzo;
      misuraBasso = m;
    } else {
      alto = mezzo;
    }
  }
  return esito(basso, misuraBasso);
};

/**
 * Quanto deve essere alta la FORMA perche' una scritta alta cosi' ci stia.
 *
 * E' l'inverso di `riquadroUtile`: si usa quando il testo non ci sta nemmeno
 * al corpo minimo e la casella deve cedere.
 */
export const altezzaFormaPerTesto = (
  altezzaTesto: number,
  forma?: string | null,
): number => altezzaTesto / rapportiDi(forma).h;

/**
 * Quanto deve essere larga la FORMA perche' una riga larga cosi' ci stia.
 * Serve quando una parola sola e' piu' lunga della casella.
 */
export const larghezzaFormaPerTesto = (
  larghezzaTesto: number,
  forma?: string | null,
): number => larghezzaTesto / rapportiDi(forma).w;

// ─────────────────────────────────────────────────────────────────────────────
// IL VERSO DELLA SCRITTA (voce 43)
//
// ⚠️ **Non è `htmlDirFromPath` di `request-locale.ts`, e la differenza è il
// punto.** Quella decide il verso della CORNICE — menù, pannelli, pulsanti —
// dalla lingua che l'utente ha scelto per l'app, ed è giusto così. Qui si
// decide il verso di un CONTENUTO che l'utente scrive dentro il disegno: chi
// lavora in un'interfaccia italiana può scrivere in arabo dentro un rombo, e
// chi lavora in arabo può scrivere «OK». Legare il verso della scritta alla
// lingua del menù sbaglierebbe in tutti e due i versi.
//
// La regola è quella di `dir="auto"` dei browser (UAX #9, regole P2/P3):
// comanda il PRIMO carattere che ha un verso proprio. Cifre, punteggiatura,
// spazi ed emoji non ne hanno e si saltano — ed è il motivo per cui «1. نعم» va
// da destra mentre un controllo sul primo carattere direbbe di no.
//
// Serve a Fabric, che senza `direction: "rtl"` manda a capo e muove il cursore
// come se l'arabo fosse inglese: le parole restano leggibili una per una e la
// frase è nell'ordine sbagliato — cioè il difetto che non dà nessun errore.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Gli intervalli Unicode con verso proprio da destra a sinistra: ebraico,
 * arabo, siriaco, thaana, n'ko, samaritano, mandaico, le forme di
 * presentazione, e i piani alti (fenicio, avestico, adlam…).
 */
const INTERVALLI_RTL: ReadonlyArray<readonly [number, number]> = [
  [0x0590, 0x05ff],
  [0x0600, 0x06ff],
  [0x0700, 0x074f],
  [0x0750, 0x077f],
  [0x0780, 0x07bf],
  [0x07c0, 0x07ff],
  [0x0800, 0x083f],
  [0x0840, 0x085f],
  [0x0860, 0x08ff],
  [0xfb1d, 0xfb4f],
  [0xfb50, 0xfdff],
  [0xfe70, 0xfeff],
  [0x10800, 0x10fff],
  [0x1e800, 0x1efff],
];

const eRtl = (codice: number): boolean =>
  INTERVALLI_RTL.some(([da, a]) => codice >= da && codice <= a);

/** Una lettera: è ciò che ha un verso proprio. Cifre ed emoji non ne hanno. */
const LETTERA = /\p{L}/u;

/**
 * Da che parte va scritta questa frase.
 *
 * ⚠️ Si scorre per PUNTI DI CODICE (`for…of` su una stringa lo fa), non per
 * unità UTF-16: un'emoji sono due unità, e chi scorre a indici legge mezza
 * coppia surrogata e risponde a caso.
 */
export const direzioneDelTesto = (testo?: string | null): "ltr" | "rtl" => {
  for (const carattere of String(testo ?? "")) {
    const codice = carattere.codePointAt(0) ?? 0;
    if (eRtl(codice)) return "rtl";
    if (LETTERA.test(carattere)) return "ltr";
  }
  return "ltr";
};
