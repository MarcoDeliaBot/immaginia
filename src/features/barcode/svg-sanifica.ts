// ─────────────────────────────────────────────────────────────────────────────
// BARCODE — SANIFICAZIONE DI UN SVG CARICATO DALL'UTENTE (2/8).
//
// ── LA REGOLA, e non è «togli gli script» ──
// Si lavora per **elenco di ciò che è ammesso**, non per elenco di ciò che è
// vietato. Un elenco di divieti è sempre incompleto: basta un tag che nessuno
// aveva previsto e passa. Qui tutto ciò che non è nominato viene tolto, quindi
// una forma di attacco nuova non ha bisogno di essere prevista per essere
// bloccata.
//
// ── COSA SI TOGLIE DAVVERO, E PERCHÉ NON SOLO `<script>` ──
// Un SVG può eseguire codice in almeno cinque modi che non somigliano a uno
// script: un gestore `onload` su qualunque elemento, un `<foreignObject>` con
// dentro HTML, un `href="javascript:"`, un `<image>` che punta fuori (che è
// anche un tracciante: dice a un terzo che quel file è stato aperto, e quando),
// un `@import` dentro uno `<style>`. Si tolgono tutti e cinque.
//
// ── IL viewBox NON SI CREDE ──
// Un SVG può dichiarare un riquadro enorme con dentro un disegno minuscolo in
// un angolo. Fidarsi produrrebbe una sagoma quasi vuota, e l'utente vedrebbe
// «il mio logo non funziona». Il riquadro **stretto** però non si calcola qui:
// si calcola dopo, dalla griglia di copertura, dove è esatto e gratis (vedi
// `logo-raster.ts`). Qui si garantisce solo che un riquadro valido esista.
//
// Il parser si inietta: `DOMParser` nel browser, `jsdom` nelle prove. È
// l'unico modo di verificare una sanificazione senza aprire una pagina.
// ─────────────────────────────────────────────────────────────────────────────

/** Ciò che serve a disegnare una sagoma. Tutto il resto se ne va. */
const TAG_AMMESSI = new Set([
  "svg",
  "g",
  "path",
  "rect",
  "circle",
  "ellipse",
  "polygon",
  "polyline",
  "line",
]);

/** Attributi geometrici e di riempimento. Nessuno può portare una URL. */
const ATTR_AMMESSI = new Set([
  "d",
  "x",
  "y",
  "width",
  "height",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "points",
  "x1",
  "y1",
  "x2",
  "y2",
  "transform",
  "fill",
  "stroke",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "fill-rule",
  "clip-rule",
  "opacity",
  "fill-opacity",
  "viewBox",
]);

export type MotivoRifiutoSvg =
  | "non-e-svg"
  | "vuoto"
  | "troppo-grande"
  | "malformato";

export type EsitoSanifica =
  | {
      ok: true;
      /** L'SVG ripulito, autosufficiente e senza dipendenze esterne. */
      svg: string;
      /** Il riquadro dichiarato, normalizzato. */
      viewBox: { larghezza: number; altezza: number };
      /** Che cosa è stato tolto: si mostra, non si nasconde. */
      rimossi: string[];
    }
  | { ok: false; motivo: MotivoRifiutoSvg };

export type ParserXml = (markup: string) => Document;
export type SerializzatoreXml = (nodo: Node) => string;

/** Una URL è «esterna» se non è una geometria interna già sanificata. */
const urlPericolosa = (valore: string): boolean =>
  /url\s*\(|javascript:|data:|https?:|\/\//i.test(valore);

const numeroPositivo = (v: string | null): number => {
  const n = Number.parseFloat((v ?? "").replace(/[^0-9.\-eE]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/**
 * Ripulisce un elemento e i suoi figli, in profondità.
 * Restituisce `false` quando l'elemento va tolto del tutto.
 */
const ripulisci = (el: Element, rimossi: Set<string>): boolean => {
  const tag = el.nodeName.toLowerCase().replace(/^.*:/, "");
  if (!TAG_AMMESSI.has(tag)) {
    rimossi.add(tag);
    return false;
  }

  for (const attr of Array.from(el.attributes)) {
    const nome = attr.name.toLowerCase();
    const nudo = nome.replace(/^.*:/, "");
    // ⚠️ I gestori si tolgono guardando il PREFISSO, non un elenco: `onload`,
    // `onclick`, `onerror` e i quaranta che non ricordiamo hanno tutti «on».
    if (nome.startsWith("on")) {
      rimossi.add(nome);
      el.removeAttribute(attr.name);
      continue;
    }
    if (nome === "href" || nudo === "href" || nome === "style") {
      rimossi.add(nome);
      el.removeAttribute(attr.name);
      continue;
    }
    if (!ATTR_AMMESSI.has(nome) && !ATTR_AMMESSI.has(nudo)) {
      rimossi.add(nome);
      el.removeAttribute(attr.name);
      continue;
    }
    if (urlPericolosa(attr.value)) {
      rimossi.add(`${nome}(url)`);
      el.removeAttribute(attr.name);
    }
  }

  for (const figlio of Array.from(el.childNodes)) {
    if (figlio.nodeType === 1) {
      if (!ripulisci(figlio as Element, rimossi)) figlio.parentNode?.removeChild(figlio);
    } else if (figlio.nodeType !== 3) {
      // Commenti, CDATA, istruzioni di elaborazione: non servono a una sagoma.
      figlio.parentNode?.removeChild(figlio);
    }
  }
  return true;
};

/** Quanti elementi disegnano davvero qualcosa. Zero = sagoma inesistente. */
const contaGeometrie = (root: Element): number =>
  ["path", "rect", "circle", "ellipse", "polygon", "polyline", "line"].reduce(
    (somma, tag) => somma + root.getElementsByTagName(tag).length,
    0,
  );

/** Oltre, non è più un logo: è un disegno vettoriale pesante da rasterizzare. */
export const MAX_ELEMENTI_SVG = 4000;

export const sanificaSvg = (
  markup: string,
  parse: ParserXml,
  serialize: SerializzatoreXml,
): EsitoSanifica => {
  if (!markup.trim()) return { ok: false, motivo: "vuoto" };
  let doc: Document;
  try {
    doc = parse(markup);
  } catch {
    return { ok: false, motivo: "malformato" };
  }
  // Un documento con errori di parsing espone `<parsererror>`: è il modo in cui
  // DOMParser segnala un XML rotto senza lanciare.
  if (doc.getElementsByTagName("parsererror").length) {
    return { ok: false, motivo: "malformato" };
  }
  const root = doc.documentElement;
  if (!root || root.nodeName.toLowerCase().replace(/^.*:/, "") !== "svg") {
    return { ok: false, motivo: "non-e-svg" };
  }
  if (root.getElementsByTagName("*").length > MAX_ELEMENTI_SVG) {
    return { ok: false, motivo: "troppo-grande" };
  }

  const rimossi = new Set<string>();
  ripulisci(root, rimossi);
  if (!contaGeometrie(root)) return { ok: false, motivo: "vuoto" };

  // ── IL RIQUADRO ──
  // Si prende quello dichiarato se è utilizzabile; altrimenti si costruisce da
  // `width`/`height`; altrimenti si mette un quadrato. Mai lasciarlo assente:
  // senza riquadro, il disegno non ha una scala e la sagoma esce a caso.
  const dichiarato = (root.getAttribute("viewBox") ?? "").trim().split(/[\s,]+/);
  let larghezza = 0;
  let altezza = 0;
  if (dichiarato.length === 4) {
    larghezza = Number.parseFloat(dichiarato[2]);
    altezza = Number.parseFloat(dichiarato[3]);
  }
  if (!(larghezza > 0) || !(altezza > 0)) {
    larghezza = numeroPositivo(root.getAttribute("width")) || 100;
    altezza = numeroPositivo(root.getAttribute("height")) || 100;
    root.setAttribute("viewBox", `0 0 ${larghezza} ${altezza}`);
  }
  // Le misure assolute si tolgono: la sagoma va scalata dall'area artistica,
  // non dal file. Lasciarle farebbe vincere il file sul contenitore.
  root.removeAttribute("width");
  root.removeAttribute("height");
  root.setAttribute("xmlns", "http://www.w3.org/2000/svg");

  return {
    ok: true,
    svg: serialize(root),
    viewBox: { larghezza, altezza },
    rimossi: [...rimossi],
  };
};
