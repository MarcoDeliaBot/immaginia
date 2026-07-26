// ─────────────────────────────────────────────────────────────────────────────
// CHE COSA MOSTRARE IN UNA RIGA DEL PANNELLO LIVELLI (26/7).
//
// Il pannello disegnava **ogni** livello come immagine, rasterizzando
// l'oggetto con `toDataURL`. Sembra una scelta uniforme, ed è quella che ha
// prodotto tre difetti insieme (schermata di Marco):
//
// 1. **I testi arrivavano tagliati** — «€4.50» diventava «€4.5C», «€4.00»
//    «€4.0(». La rasterizzazione ritaglia sulla larghezza dichiarata
//    dell'oggetto, e per un testo i glifi possono sporgere: l'ultimo carattere
//    veniva mangiato a metà. Un pannello che mostra prezzi sbagliati è peggio
//    di un pannello senza anteprime.
//
// 2. **Le linee sottili davano riquadri vuoti** — una linea di separazione è
//    alta un pixel: la sua anteprima è un'immagine 220×1, invisibile su fondo
//    grigio. Tre righe della lista sembravano guaste, ed erano solo linee.
//
// 3. Il testo rasterizzato era comunque **meno leggibile** di quello vero,
//    perché passava da un'immagine scalata invece che dal font di sistema.
//
// La regola giusta non è «tutto uguale», è **ogni cosa come si legge meglio**:
// un testo si mostra come testo, una foto come immagine, una linea come icona
// con il suo nome. Questo modulo decide quale dei tre, ed è puro.
// ─────────────────────────────────────────────────────────────────────────────

export type LayerPreview = "testo" | "immagine" | "icona";

/** Le sole misure che servono a decidere. Niente Fabric qui dentro. */
export interface LayerShape {
  type?: string;
  width?: number;
  height?: number;
  scaleX?: number;
  scaleY?: number;
  /** Il testo, quando l'oggetto ne ha uno. */
  text?: string;
}

const isText = (type?: string) =>
  type === "textbox" || type === "i-text" || type === "text";

/**
 * Sotto questa misura (in pixel del progetto) un lato è troppo esile perché
 * un'anteprima raster mostri alcunché: una linea di 1 px resta 1 px anche
 * ingrandita, e su un fondo grigio non si vede.
 */
export const LATO_MINIMO = 6;

/**
 * Oltre questo rapporto fra i lati l'anteprima diventa un filo: rientra in
 * larghezza e sparisce in altezza. Meglio l'icona con il nome.
 */
export const RAPPORTO_MASSIMO = 24;

export const layerPreview = (object: LayerShape): LayerPreview => {
  // Il testo vince su tutto: è l'informazione che si cerca guardando la lista,
  // e scritto com'è si legge sempre — nessun ritaglio possibile.
  if (isText(object.type) && (object.text ?? "").trim()) return "testo";

  const larghezza = Math.abs((object.width ?? 0) * (object.scaleX ?? 1));
  const altezza = Math.abs((object.height ?? 0) * (object.scaleY ?? 1));

  if (larghezza < LATO_MINIMO || altezza < LATO_MINIMO) return "icona";

  const lungo = Math.max(larghezza, altezza);
  const corto = Math.min(larghezza, altezza);
  if (corto > 0 && lungo / corto > RAPPORTO_MASSIMO) return "icona";

  return "immagine";
};

/**
 * Il testo da mostrare in anteprima, su una riga sola.
 *
 * Si taglia a 32 caratteri **con i puntini**, invece di lasciare che il
 * troncamento CSS decida: così si vede che manca qualcosa, e non si scambia
 * un titolo tagliato per un titolo corto. Gli a capo diventano spazi — una
 * riga della lista è alta una riga.
 */
export const layerPreviewText = (text: string, max = 32): string => {
  const piatto = text.replace(/\s+/g, " ").trim();
  return piatto.length > max ? `${piatto.slice(0, max - 1)}…` : piatto;
};
