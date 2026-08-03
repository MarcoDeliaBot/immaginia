// ─────────────────────────────────────────────────────────────────────────────
// BARCODE — LA GEOMETRIA CANONICA (2/8).
//
// Prende l'SVG che JsBarcode ha già prodotto e ne estrae i numeri: dove sta
// ogni barra, dove sta il testo, quanto è alto il codice. **Non li cambia mai.**
//
// ── PERCHÉ SI ESTRAE INVECE DI RIGENERARE ──
// La tentazione è disegnare le barre da soli a partire dal valore codificato:
// si avrebbe il controllo totale. Sarebbe anche il modo più rapido per
// produrre un codice che *sembra* giusto — le tabelle di codifica di EAN, UPC e
// CODE 128 sono lunghe, e uno sbaglio in una riga non dà nessun errore: dà un
// codice che i lettori rifiutano. JsBarcode le implementa già, ed è provata da
// molta più gente di noi. Quindi si parte dal suo risultato e lo si rispetta.
//
// ── IL PARSER SI INIETTA ──
// `DOMParser` nel browser, `jsdom` nelle prove: così la parte che conta si
// verifica senza aprire una pagina. È lo stesso motivo per cui la misura del
// testo dello Studio Video è iniettabile.
//
// Modulo puro: nessun `document` globale, nessun fabric.
// ─────────────────────────────────────────────────────────────────────────────

import { clamp, zonaProtettaValida } from "./tipi";

/** Una barra, com'è uscita dal generatore. Nessun campo si tocca. */
export interface BarraCanonica {
  x: number;
  larghezza: number;
  y: number;
  altezza: number;
}

export interface TestoBarcode {
  contenuto: string;
  x: number;
  y: number;
  fontSize: number;
  fontFamily: string;
  /** `middle`, `start`, `end`: si conserva quello che ha scelto il generatore. */
  anchor: string;
}

export interface GeometriaBarcode {
  larghezza: number;
  altezza: number;
  barre: BarraCanonica[];
  /**
   * ⚠️ I TESTI SONO PIÙ D'UNO, e va scritto perché.
   *
   * Su EAN-13, EAN-8 e UPC il valore numerico non è una scritta sola: JsBarcode
   * emette la cifra fuori dal codice e i due gruppi centrali come `<text>`
   * separati, perché stanno in posizioni diverse. Leggerne uno e chiamarlo «il
   * testo» — che è quello che faceva la prima versione — mostrava un EAN-13 con
   * sotto la sola cifra «5». Trovato dalla prova che fa girare JsBarcode vero.
   */
  testi: TestoBarcode[];
  /** Il rettangolo di fondo del generatore, se c'era. */
  sfondo: string | null;
}

export type ParserXml = (markup: string) => Document;

const num = (v: string | null, fallback = 0): number => {
  const n = Number.parseFloat(v ?? "");
  return Number.isFinite(n) ? n : fallback;
};

/**
 * Legge l'SVG di JsBarcode e ne ricava la geometria.
 *
 * ⚠️ IL RETTANGOLO DI FONDO NON È UNA BARRA, e distinguerlo non è banale: è un
 * `<rect>` come gli altri. Si riconosce perché copre **tutta** la larghezza del
 * disegno; una barra non lo fa mai. Confonderli produrrebbe un barcode con una
 * "barra" larga quanto il codice — cioè un rettangolo nero al posto del codice.
 */
/**
 * ⚠️ `xmlns` DUE VOLTE, ed è un XML non valido.
 *
 * Un `<svg>` creato con `createElementNS` porta già il suo namespace, e
 * JsBarcode gliene aggiunge un altro con `setAttribute`. Serializzato, l'SVG
 * esce con l'attributo ripetuto: i browser e Fabric lo digeriscono, un parser
 * XML no — e restituisce un `<parsererror>` invece del disegno.
 *
 * Trovato dalla prova che fa girare JsBarcode vero. Con un generatore finto
 * questo non sarebbe mai successo, e sarebbe successo in produzione.
 */
const ripulisciMarkup = (markup: string): string => {
  let visto = false;
  return markup.replace(/\sxmlns="[^"]*"/g, (occorrenza) => {
    if (visto) return "";
    visto = true;
    return occorrenza;
  });
};

/**
 * Lo scostamento accumulato dai gruppi che contengono l'elemento.
 *
 * ⚠️ SOLO `translate`. JsBarcode mette le barre dentro un
 * `<g transform="translate(margine, margine)">`, quindi le loro `x` sono
 * relative: ignorarlo produrrebbe un barcode con tutte le barre spostate del
 * margine — geometria sbagliata, che è il divieto principale.
 *
 * E se un giorno arrivasse una scala o una rotazione, questa funzione
 * restituisce `null` e l'estrazione si ferma. Meglio rifiutare che disegnare
 * un codice che non corrisponde a quello generato: un barcode storto non dà
 * nessun errore, semplicemente non si legge.
 */
const scostamento = (
  el: Element,
  radice: Element,
): { dx: number; dy: number } | null => {
  let dx = 0;
  let dy = 0;
  let corrente: Element | null = el.parentElement;
  while (corrente && corrente !== radice) {
    const t = (corrente.getAttribute("transform") ?? "").trim();
    if (t) {
      const solaTraslazione = /^translate\(\s*(-?[\d.]+)\s*[, ]\s*(-?[\d.]+)?\s*\)$/.exec(t);
      if (!solaTraslazione) return null;
      dx += Number.parseFloat(solaTraslazione[1]) || 0;
      dy += Number.parseFloat(solaTraslazione[2] ?? "0") || 0;
    }
    corrente = corrente.parentElement;
  }
  return { dx, dy };
};

export const estraiGeometria = (
  markup: string,
  parse: ParserXml,
): GeometriaBarcode | null => {
  let doc: Document;
  try {
    doc = parse(ripulisciMarkup(markup));
  } catch {
    return null;
  }
  if (doc.getElementsByTagName("parsererror").length) return null;
  const svg = doc.documentElement;
  if (!svg || svg.nodeName.toLowerCase().replace(/^.*:/, "") !== "svg") return null;

  const viewBox = (svg.getAttribute("viewBox") ?? "").trim().split(/\s+/);
  const larghezza =
    viewBox.length === 4 ? num(viewBox[2]) : num(svg.getAttribute("width"));
  const altezza =
    viewBox.length === 4 ? num(viewBox[3]) : num(svg.getAttribute("height"));
  if (!(larghezza > 0) || !(altezza > 0)) return null;

  const barre: BarraCanonica[] = [];
  let sfondo: string | null = null;

  const rects = Array.from(doc.getElementsByTagName("rect"));
  for (const rect of rects) {
    const w = num(rect.getAttribute("width"));
    const h = num(rect.getAttribute("height"));
    if (!(w > 0) || !(h > 0)) continue;
    // Copre tutta la larghezza → è il fondo, non una barra.
    if (w >= larghezza - 0.01) {
      sfondo = rect.getAttribute("style")?.match(/fill:\s*([^;]+)/)?.[1]?.trim()
        ?? rect.getAttribute("fill")
        ?? sfondo;
      continue;
    }
    const offset = scostamento(rect, svg);
    if (!offset) return null; // trasformazione che non sappiamo leggere
    barre.push({
      x: num(rect.getAttribute("x")) + offset.dx,
      larghezza: w,
      y: num(rect.getAttribute("y")) + offset.dy,
      altezza: h,
    });
  }
  if (!barre.length) return null;
  // L'ordine è quello della codifica: si tiene, non si riordina.
  barre.sort((a, b) => a.x - b.x);

  // I testi stanno nello stesso gruppo traslato delle barre: senza lo
  // scostamento finirebbero in alto a sinistra, sopra il codice.
  const testi: TestoBarcode[] = [];
  for (const el of Array.from(doc.getElementsByTagName("text"))) {
    const contenuto = el.textContent ?? "";
    if (!contenuto.trim()) continue;
    const offset = scostamento(el, svg);
    if (!offset) continue;
    const stile = el.getAttribute("style") ?? "";
    testi.push({
      contenuto,
      x: num(el.getAttribute("x")) + offset.dx,
      y: num(el.getAttribute("y")) + offset.dy,
      fontSize:
        num(stile.match(/font-size:\s*([\d.]+)/)?.[1] ?? el.getAttribute("font-size"), 16) || 16,
      fontFamily:
        stile.match(/font-family:\s*([^;]+)/)?.[1]?.trim() ??
        el.getAttribute("font-family") ??
        "Arial",
      anchor: el.getAttribute("text-anchor") ?? "middle",
    });
  }

  return { larghezza, altezza, barre, testi, sfondo };
};

export interface AreaArtistica {
  /** Il bordo superiore dell'AREA DEL DISEGNO: qui comincia la sagoma. */
  yCima: number;
  /**
   * Dove FINISCE il disegno. Coincide con `yProtetta` solo a distanza zero:
   * più in alto, è lo spazio vuoto fra la sagoma e la striscia del codice.
   */
  yFine: number;
  /** Dove comincia la fascia protetta. Sotto di qui NON si taglia mai. */
  yProtetta: number;
  /** Il fondo delle barre. */
  yFondo: number;
  /** Altezza della sola area su cui la sagoma può agire. */
  altezzaArtistica: number;
  /**
   * Quanto il disegno cresce VERSO L'ALTO oltre l'SVG canonico.
   *
   * Chi disegna deve spostare tutto in giù di questa quantità e allungare il
   * `viewBox`: così l'origine resta 0 0. Un `viewBox` con origine negativa
   * sarebbe più elegante e più rischioso — è Fabric a doverlo rileggere, e le
   * sue sorprese su questo fronte le abbiamo già pagate con le maschere.
   */
  estensione: number;
}

/**
 * Dove può agire la sagoma, e dove non può.
 *
 * ── ⚠️ IL DISEGNO STA SOPRA IL CODICE, NON DENTRO (3/8) ──
 * Fino a stamattina la sagoma viveva dentro l'altezza delle barre: con la
 * fascia protetta al 50% le restavano sessanta pixel su una larghezza di
 * cinquecento, e il risultato era **un barcode normale**. Marco l'ha detto in
 * tre parole — «l'immagine si deve vedere» — e aveva ragione: si vede la
 * fotografia del pannello, un gatto e un cuore producevano lo stesso disegno.
 *
 * Adesso l'area del disegno si aggiunge SOPRA, alta quanto si vuole
 * (`moltiplicatore` × l'altezza delle barre). Due conseguenze, tutte e due
 * buone: la sagoma ha lo spazio per essere riconoscibile, e la striscia del
 * codice può restare **intera** — cioè più leggibile di prima, non meno.
 *
 * ⚠️ Si misura sulle BARRE, non sull'altezza totale del disegno: quando il
 * valore numerico è visibile, sotto le barre c'è il testo, e includerlo
 * sposterebbe la fascia protetta dentro uno spazio dove barre non ce ne sono.
 *
 * ⚠️ E si prende il fondo PIÙ BASSO fra tutte le barre: negli EAN le guardie
 * scendono sotto le altre, ed è voluto. Usare il fondo medio le accorcerebbe.
 */
export const areaArtistica = (
  geometria: GeometriaBarcode,
  protectedZoneRatio: number,
  moltiplicatoreAltezza = 0,
  /** Spazio fra il fondo del disegno e la cima del codice. 0 = si toccano. */
  distanza = 0,
): AreaArtistica => {
  const ratio = zonaProtettaValida(protectedZoneRatio);
  let cimaBarre = Number.POSITIVE_INFINITY;
  let yFondo = Number.NEGATIVE_INFINITY;
  for (const barra of geometria.barre) {
    if (barra.y < cimaBarre) cimaBarre = barra.y;
    if (barra.y + barra.altezza > yFondo) yFondo = barra.y + barra.altezza;
  }
  const altezzaBarre = Math.max(1, yFondo - cimaBarre);
  const yProtetta = yFondo - altezzaBarre * ratio;
  const sopra = altezzaBarre * Math.max(0, moltiplicatoreAltezza);
  // ── DOVE FINISCE IL DISEGNO ──
  // Non alla fascia protetta: `distanza` sopra di essa. A zero i due si
  // toccano, ed è il valore che Marco ha chiesto per primo. Lo spazio si toglie
  // al DISEGNO, mai al codice: la fascia protetta è già decisa e non si muove.
  const yFine = yProtetta - altezzaBarre * Math.max(0, distanza);
  // Con moltiplicatore zero si ricade sul comportamento vecchio: il disegno
  // vive dentro le barre, [cima barre, protetta].
  const yCima = sopra > 0 ? yFine - sopra : cimaBarre;
  return {
    yCima,
    yFine,
    yProtetta,
    yFondo,
    altezzaArtistica: Math.max(0, yFine - yCima),
    // Quanto sporge sopra il bordo delle barre: è di tanto che cresce l'SVG,
    // così sopra il disegno resta lo stesso margine che c'era sopra il codice.
    estensione: Math.max(0, cimaBarre - yCima),
  };
};

/** Il centro orizzontale di una barra, normalizzato 0..1 sulla larghezza. */
export const centroNormalizzato = (
  barra: BarraCanonica,
  geometria: GeometriaBarcode,
): number =>
  clamp((barra.x + barra.larghezza / 2) / Math.max(1, geometria.larghezza), 0, 1);

/**
 * L'estensione orizzontale del solo CODICE, senza le quiet zone.
 *
 * Serve alla sagoma: normalizzando sull'intera larghezza, una sagoma
 * centrata risulterebbe spostata quanto il margine — e su un ITF-14, che ha
 * quiet zone larghe, lo scarto si vede a occhio.
 *
 * ⚠️ Le quiet zone restano dove sono: qui si legge dove stanno, non le si tocca.
 */
export const estensioneCodice = (
  geometria: GeometriaBarcode,
): { da: number; a: number } => {
  const prima = geometria.barre[0];
  const ultima = geometria.barre[geometria.barre.length - 1];
  return { da: prima.x, a: ultima.x + ultima.larghezza };
};
