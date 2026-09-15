// ==========================================================================
// LE ANTEPRIME DEI FILTRI IMMAGINE — SOLO LA FACCIATA
// ==========================================================================
// Ogni riga del pannello «Filtri» mostra la foto selezionata in miniatura con
// l'effetto addosso, e il nome accanto: si sceglie guardando, non provando a
// uno a uno sul disegno vero e annullando ogni volta.
//
// ⚠️ QUESTA NON E' LA MACCHINA VERA, esattamente come `anteprime-effetti.ts`.
// Sono filtri del BROWSER che SOMIGLIANO all'effetto; la matematica vera e'
// quella di Fabric — «brownie» e «technicolor» sono matrici di colore che il
// CSS non ha — ma per capire DOVE va a parare un effetto basta e avanza:
// caldo, freddo, spento, contrastato. Il risultato vero lo da' il clic.
//
// ⚠️ PERCHE' STA QUI E NON PIU' DENTRO `filter-sidebar.tsx` (23/8). Era una
// costante privata del componente, quindi nessuna prova poteva IMPORTARLA:
// l'unico modo di guardarla era ricopiarne le chiavi a mano, e un elenco
// ricopiato a mano non e' una prova — e' una seconda cosa che puo' sbagliarsi.
// Adesso vive dove vivono gli altri elenchi di dati, e
// `e2e/smoke-cataloghi-pixel.ts` la confronta con `filters` invece di
// indovinarla. Il componente non e' cambiato: importa e basta.
//
// ⚠️ E COME GLI ALTRI CATALOGHI, `scripts/check-grafica.mjs` salta questa
// cartella. Qui non si perde niente: dentro non c'e' un solo colore scritto a
// mano — sono funzioni di filtro (`sepia(1)`, `hue-rotate(30deg)`), cioe' il
// CONTENUTO dell'effetto, non lo stile della pagina. Verificato spostandola:
// le sette misure del cancello non si sono mosse di un'unita'.
// ==========================================================================

/** Chiave = il valore del filtro in `catalogs/filters.ts`. */
export const CSS_EFFETTI: Record<string, string> = {
  none: "none",
  polaroid: "contrast(1.1) saturate(1.3) sepia(0.2)",
  sepia: "sepia(1)",
  kodachrome: "saturate(1.6) contrast(1.15) hue-rotate(-8deg)",
  contrast: "contrast(1.45)",
  brightness: "brightness(1.3)",
  greyscale: "grayscale(1)",
  brownie: "sepia(0.6) saturate(1.3) hue-rotate(-15deg)",
  vintage: "sepia(0.45) contrast(0.9) brightness(1.05)",
  technicolor: "saturate(2.2) contrast(1.2)",
  pixelate: "blur(1.5px) contrast(1.1)",
  invert: "invert(1)",
  blur: "blur(3px)",
  sharpen: "contrast(1.35) saturate(1.1)",
  emboss: "grayscale(1) contrast(2.2) brightness(1.2)",
  removecolor: "saturate(0.2)",
  blacknwhite: "grayscale(1) contrast(1.6)",
  vibrance: "saturate(1.6)",
  blendcolor: "hue-rotate(30deg) saturate(1.2)",
  huerotate: "hue-rotate(90deg)",
  resize: "none",
  saturation: "saturate(1.8)",
  gamma: "brightness(1.15) contrast(1.1)",
  // voce 112-t1: l'approssimazione CSS del ritratto morbido (blur + calore)
  "ritratto-morbido": "blur(1.5px) saturate(1.15) sepia(0.18) brightness(1.03)",
};
