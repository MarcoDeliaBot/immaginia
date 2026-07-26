// ─────────────────────────────────────────────────────────────────────────────
// TIMBRO CLONE — le regole (26/7; rifatto lo stesso giorno dopo la prova di Marco).
//
// Si sceglie un punto **sorgente**, poi si dipinge altrove: sotto il pennello
// compaiono i pixel presi da lì. È il modo con cui si toglie un lampione da una
// foto, si allunga un muro, si copre una data su un manifesto.
//
// ── LA COSA CHE LO FA FUNZIONARE ──
// La sorgente **si muove insieme al pennello**, mantenendo lo stesso scarto.
// Fissato l'ancoraggio, ogni pennellata copia da `punto − scarto`. Se la
// sorgente restasse ferma si otterrebbe un francobollo ripetuto; muovendosi,
// si copia una *porzione coerente* dell'immagine, e un muro continua a
// sembrare un muro.
//
// ── PERCHÉ QUI NON SI TOCCANO PIÙ I PIXEL UNO PER UNO ──
// La prima versione aveva una `stampOnce` che, per ogni passo del tratto,
// **ricopiava l'intera immagine**. Su una foto da tre megapixel sono
// ventiquattro megabyte copiati decine di volte al secondo: da lì la
// segnalazione di Marco, «il movimento dovrebbe essere un po' più fluido».
//
// Quella funzione è stata tolta, non lasciata a marcire accanto alla nuova: il
// disegno vero adesso lo fa il canvas del browser, che lavora solo sull'area del
// pennello ed è accelerato dalla scheda grafica. Qui restano le **regole** — la
// forma del pennello, dove cade la sorgente, dove passa il tratto — che sono la
// parte che si può sbagliare in silenzio, e che si verifica per intero.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Il peso di un pixel a distanza `d` dal centro.
 *
 * Dentro il nucleo pieno vale 1; oltre scende a zero in modo lineare. Non è una
 * gaussiana: costa di più e a occhio non si distingue su un pennello piccolo.
 */
export const brushWeight = (
  distance: number,
  radius: number,
  hardness: number,
): number => {
  if (radius <= 0) return 0;
  if (distance >= radius) return 0;
  const core = radius * Math.max(0, Math.min(1, hardness));
  if (distance <= core) return 1;
  if (radius === core) return 1;
  return 1 - (distance - core) / (radius - core);
};

/**
 * La sfumatura del pennello, pronta per un gradiente radiale del canvas.
 *
 * Le fermate si calcolano da `brushWeight`, non a mano: così la forma del
 * pennello è **una sola**, definita in un punto solo e provata dai test, e non
 * due che col tempo divergono — quella dei test e quella che si vede davvero.
 *
 * Il nucleo pieno ha bisogno di una fermata a piena opacità alla fine del
 * nucleo, o il gradiente comincerebbe a sfumare dal centro e il pennello
 * risulterebbe molle anche a durezza massima.
 */
export const brushGradientStops = (
  hardness: number,
  steps = 12,
): { offset: number; alpha: number }[] => {
  const h = Math.max(0, Math.min(1, Number.isFinite(hardness) ? hardness : 0));
  const stops: { offset: number; alpha: number }[] = [{ offset: 0, alpha: 1 }];
  if (h > 0) stops.push({ offset: h, alpha: 1 });
  for (let i = 1; i <= steps; i++) {
    const offset = h + ((1 - h) * i) / steps;
    stops.push({ offset, alpha: brushWeight(offset, 1, h) });
  }
  // L'ultima fermata dev'essere esattamente 0 a distanza 1: un bordo che finisce
  // a 0,04 lascia un alone visibile quando le passate si sovrappongono.
  stops[stops.length - 1] = { offset: 1, alpha: 0 };
  return stops;
};

/**
 * Lo scarto fra sorgente e pennello.
 *
 * È tutto quello che serve a far «seguire» la sorgente: da lì in poi ogni punto
 * toccato copia da `punto − scarto`.
 */
export const stampOffset = (
  anchor: { x: number; y: number },
  first: { x: number; y: number },
): { dx: number; dy: number } => ({
  dx: first.x - anchor.x,
  dy: first.y - anchor.y,
});

export const sourceFor = (
  point: { x: number; y: number },
  offset: { dx: number; dy: number },
): { x: number; y: number } => ({
  x: point.x - offset.dx,
  y: point.y - offset.dy,
});

/**
 * I punti da timbrare fra il colpo precedente e quello nuovo.
 *
 * Fra un evento del mouse e il successivo il puntatore salta di parecchi pixel:
 * chi muove veloce salta anche cinquanta. Timbrare solo dove arriva l'evento
 * lascerebbe una **fila di pallini** invece di una linea, ed è il difetto che si
 * vede per primo in un timbro fatto male.
 *
 * Il passo è un quarto del raggio: abbastanza fitto perché i cerchi si
 * sovrappongano sempre, abbastanza rado da non timbrare cento volte lo stesso
 * pixel. Il punto di partenza è escluso — è già stato timbrato al giro prima —
 * e quello di arrivo è sempre incluso, o il tratto resterebbe corto.
 */
export const strokePoints = (
  from: { x: number; y: number },
  to: { x: number; y: number },
  radius: number,
): { x: number; y: number }[] => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy);
  const step = Math.max(1, radius / 4);
  const steps = Math.max(1, Math.ceil(distance / step));
  const points: { x: number; y: number }[] = [];
  for (let i = 1; i <= steps; i++) {
    points.push({ x: from.x + (dx * i) / steps, y: from.y + (dy * i) / steps });
  }
  return points;
};

// ─────────────────────────────────────────────────────────────────────────────
// ALLINEAMENTO — «Se togli il dito dal click, perdi il sorgente del clone»
//
// Segnalazione di Marco, e il difetto era proprio qui. Ogni nuovo tratto
// ricalcolava lo scarto dall'ancoraggio: alzando il dito e ricominciando
// altrove, la sorgente saltava indietro al punto scelto all'inizio. In pratica
// si poteva fare **una pennellata sola**, e dalla seconda in poi il timbro
// copiava da un posto che non aveva più senso.
//
// In Photoshop questa scelta si chiama «allineato» ed è normalmente accesa: lo
// scarto sopravvive fra un tratto e l'altro, così un muro si allunga in dieci
// pennellate e resta un muro. Spenta serve davvero, quando si vuole ripetere lo
// stesso elemento più volte partendo sempre dallo stesso punto.
//
// Sta qui, separato da Fabric, perché è uno stato che si sbaglia in silenzio:
// non dà errore, dà pennellate che vengono dal posto sbagliato.
// ─────────────────────────────────────────────────────────────────────────────

export interface StampAlignment {
  /** Il punto scelto con «prendi da qui», in pixel dell'immagine. */
  anchor: { x: number; y: number } | null;
  /** Lo scarto in corso. Sopravvive fra un tratto e l'altro se allineato. */
  offset: { dx: number; dy: number } | null;
  /** Acceso: lo scarto si conserva. Spento: ogni tratto riparte dall'ancoraggio. */
  aligned: boolean;
}

export const emptyAlignment = (aligned = true): StampAlignment => ({
  anchor: null,
  offset: null,
  aligned,
});

/**
 * Si sceglie una sorgente nuova: lo scarto precedente non vale più.
 *
 * Tenerlo sarebbe il difetto opposto — si indica un punto e il timbro continua
 * a copiare da dove copiava prima.
 */
export const pickAnchor = (
  state: StampAlignment,
  point: { x: number; y: number },
): StampAlignment => ({ ...state, anchor: { ...point }, offset: null });

/**
 * Lo scarto con cui parte questo tratto.
 *
 * Allineato e scarto già fissato → si tiene quello. È la riga che risolve la
 * segnalazione: alzare il dito non perde più niente.
 */
export const beginStroke = (
  state: StampAlignment,
  first: { x: number; y: number },
): StampAlignment => {
  if (!state.anchor) return state;
  if (state.aligned && state.offset) return state;
  return { ...state, offset: stampOffset(state.anchor, first) };
};

/** Dove si trova adesso il centro della zona sorgente. */
export const sourceCenter = (
  state: StampAlignment,
  point: { x: number; y: number },
): { x: number; y: number } | null => {
  if (state.offset) return sourceFor(point, state.offset);
  // Nessun tratto ancora cominciato: la sorgente è l'ancoraggio stesso, ed è
  // quello che va mostrato nell'anteprima prima della prima pennellata.
  return state.anchor ? { ...state.anchor } : null;
};
