// ─────────────────────────────────────────────────────────────────────────────
// IL TRADUTTORE ELEMENTOR → FABRIC (voce 296, tranche 1, lettera 255).
//
// L'export di Elementor è un albero di sezioni → colonne → widget. Il nostro
// foglio è un piano con oggetti. La traduzione è una decisione di layout, e
// le decisioni sono pure: qui dentro non c'è né database né Next né rete.
//
// ⚠️ La riga rossa della voce 296 sta sopra ogni riga di questo file: si
// traduce quello che l'utente PORTA (il suo export, la sua licenza). Un
// catalogo proprietario non entra nemmeno automatizzato.
//
// ── IL CONTRATTO DELL'EXPORT (da Import/Export Elementor) ──
// { version, title, type, content: [ sezione, … ] }
// sezione: { elType: "section"|"container", settings: { background_color },
//            elements: [ colonna, … ] }
// colonna: { elType: "column", settings: { _column_size: 50 }, elements: [ widget, … ] }
// widget:  { elType: "widget", widgetType: "heading"|"text-editor"|"image"|"button"|,
//            settings: { title, editor, image: { url }, text, … } }
// ─────────────────────────────────────────────────────────────────────────────

/** Le licenze che il registro accetta per un template importato. */
export const LICENZE_AMMESSE = ["MIT", "Apache-2.0", "CC0-1.0", "CC-BY-4.0", "propria"] as const;

export type LicenzaAmmessa = (typeof LICENZE_AMMESSE)[number];

/** Un elemento dell'export Elementor: sezione, colonna o widget (ricorsivo). */
export interface ElementoElementor {
  elType?: string;
  widgetType?: string;
  settings?: Record<string, unknown>;
  elements?: ElementoElementor[];
}

/** Un oggetto del foglio Fabric, così come lo scrive la fabbrica n8n. */
export interface OggettoFabric {
  type: string;
  name?: string;
  version?: string;
  left?: number;
  top?: number;
  width?: number;
  height?: number;
  fill?: string;
  rx?: number;
  text?: string;
  fontSize?: number;
  fontWeight?: string;
  textAlign?: string;
  fontFamily?: string;
  src?: string;
  objectId?: string;
  clipPath?: unknown;
  originX?: string;
  originY?: string;
  objects?: OggettoFabric[];
  styles?: Record<string, never>;
  // 389: il .yft porta anche geometrie di linea e percorso native Fabric
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  path?: unknown;
  stroke?: string;
}

const MARGINE_SEZIONE = 48;
const PASSO_WIDGET = 24;
const ALTEZZA_MIN = 50;
const ALTEZZA_MAX = 8000;

export interface RisultatoTraduzione {
  /** Il JSON Fabric in forma di stringa, pronto per la porta ingest. */
  json: string;
  width: number;
  height: number;
  /** Ciò che il traduttore non ha saputo fare, detto a chi ha portato il file. */
  avvisi: string[];
}

const numero = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;

const testoDi = (v: unknown): string => (typeof v === "string" ? v : "");

/**
 * L'HTML dell'editor di testo Elementor diventa testo del textbox: i paragrafi
 * e gli `<br>` sono a capo, tutti gli altri tag spariscono, le entità
 * standard si decodificano. Regex e niente parser: l'export è macchina
 * nostra, non input ostile — e i casi sporchi finiscono in avvisi, non in crash.
 */
export const spogliHtml = (html: string): string => {
  const conACapo = html
    .replace(/<\/p\s*>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n");
  const senzaTag = conACapo.replace(/<[^>]*>/g, "");
  return senzaTag
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
};

/** L'altezza stimata di un widget, per impilarlo senza sovrapposizioni. */
const stimaAltezza = (
  widgetType: string,
  settings: Record<string, unknown>,
  larghezzaColonna: number,
  righe: number,
): number => {
  if (widgetType === "heading") {
    const corpo = corpoTitolo(settings) ?? 48;
    return Math.round(corpo * 1.4 * righe);
  }
  if (widgetType === "text-editor") return Math.round(righe * 28);
  if (widgetType === "image") return Math.round(larghezzaColonna * 0.5625);
  if (widgetType === "button") return 48;
  return 48;
};

/** La dimensione del titolo: Elementor la porta come oggetto {size} o come numero. */
const corpoTitolo = (settings: Record<string, unknown>): number | null => {
  const diretta = numero(settings.typography_font_size);
  if (diretta !== null) return diretta;
  const annidata = settings.typography_font_size as { size?: unknown } | undefined;
  return numero(annidata?.size);
};

const righeDi = (testo: string): number =>
  Math.max(1, testo.split("\n").length);

const widgetFabric = (
  widgetType: string,
  settings: Record<string, unknown>,
  left: number,
  top: number,
  larghezzaColonna: number,
  avvisi: string[],
): { oggetti: OggettoFabric[]; altezza: number } => {
  const oggetti: OggettoFabric[] = [];

  if (widgetType === "heading") {
    const testo = testoDi(settings.title);
    const corpo = corpoTitolo(settings) ?? 48;
    oggetti.push({
      type: "textbox",
      left,
      top,
      width: larghezzaColonna,
      fontSize: corpo,
      fontWeight: testoDi(settings.typography_font_weight) || "bold",
      fill: testoDi(settings.title_color) || "#111111",
      textAlign: testoDi(settings.align) || "left",
      text: testo,
      styles: {},
    });
    return { oggetti, altezza: stimaAltezza("heading", settings, larghezzaColonna, righeDi(testo)) };
  }

  if (widgetType === "text-editor") {
    const testo = spogliHtml(testoDi(settings.editor));
    oggetti.push({
      type: "textbox",
      left,
      top,
      width: larghezzaColonna,
      fontSize: 20,
      fill: "#111111",
      textAlign: "left",
      text: testo,
      styles: {},
    });
    return { oggetti, altezza: stimaAltezza("text-editor", settings, larghezzaColonna, righeDi(testo)) };
  }

  if (widgetType === "image") {
    const immagine = settings.image as { url?: unknown } | undefined;
    const url = testoDi(immagine?.url);
    // Solo https: il foglio è servito da un dominio sicuro, un src http
    // spezzerebbe il lucchetto a chi apre il template.
    if (url.startsWith("https://")) {
      oggetti.push({
        type: "image",
        left,
        top,
        width: larghezzaColonna,
        src: url,
      });
      return { oggetti, altezza: stimaAltezza("image", settings, larghezzaColonna, 1) };
    }
    oggetti.push({
      type: "rect",
      name: "segnaposto-immagine",
      left,
      top,
      width: larghezzaColonna,
      height: stimaAltezza("image", settings, larghezzaColonna, 1),
      fill: "#d4d4d8",
      rx: 8,
    });
    avvisi.push(
      url
        ? `immagine http (non https) sostituita con un segnaposto: ${url.slice(0, 80)}`
        : "immagine senza url: segnaposto al suo posto",
    );
    return { oggetti, altezza: stimaAltezza("image", settings, larghezzaColonna, 1) };
  }

  if (widgetType === "button") {
    const altezzaBottone = 48;
    const colore = testoDi(settings.background_color) || "#2563eb";
    oggetti.push({
      type: "rect",
      name: "bottone",
      left,
      top,
      width: larghezzaColonna,
      height: altezzaBottone,
      fill: colore,
      rx: 6,
    });
    oggetti.push({
      type: "textbox",
      left,
      top: top + 14,
      width: larghezzaColonna,
      fontSize: 16,
      fontWeight: "bold",
      fill: "#ffffff",
      textAlign: "center",
      text: testoDi(settings.text) || "Bottone",
      styles: {},
    });
    return { oggetti, altezza: altezzaBottone };
  }

  avvisi.push(`widget «${widgetType}» non tradotto: saltato`);
  return { oggetti, altezza: 0 };
};

/**
 * La traduzione dell'export. `larghezza` è la larghezza del foglio richiesta
 * in ingest; l'altezza si CALCOLA dalle sezioni (chi traduce non può saperla).
 */
export const traduciElementor = (
  doc: unknown,
  opzioni: { larghezza: number },
): RisultatoTraduzione => {
  const avvisi: string[] = [];
  const larghezza = Math.round(opzioni.larghezza);
  const content = (doc as { content?: unknown })?.content;
  if (!Array.isArray(content) || content.length === 0) {
    throw new Error("l'export non ha una lista di sezioni in «content»");
  }

  const oggetti: OggettoFabric[] = [];
  let sfondoPagina: string | null = null;
  let top = 0;

  for (const sezione of content as ElementoElementor[]) {
    const impostazioniSezione = sezione.settings ?? {};
    const colonne = Array.isArray(sezione.elements) ? sezione.elements : [];

    // colonne: larghezze proporzionali a _column_size, a parti uguali se manca
    const pesi = colonne.map((c) => {
      const peso = numero(c?.settings?._column_size);
      return peso && peso > 0 ? peso : 100 / Math.max(1, colonne.length);
    });
    const sommaPesi = pesi.reduce((a, b) => a + b, 0) || 100;

    // l'altezza della sezione è quella della colonna più piena
    let altezzaContenuto = 0;
    const gruppi: OggettoFabric[] = [];
    const fondi: OggettoFabric[] = [];

    colonne.forEach((colonna, indice) => {
      const larghezzaColonna = Math.floor((larghezza * pesi[indice]) / sommaPesi);
      const leftColonna = Math.floor(
        (larghezza * pesi.slice(0, indice).reduce((a, b) => a + b, 0)) / sommaPesi,
      );

      const figli: OggettoFabric[] = [];
      let cursore = MARGINE_SEZIONE;
      const widgets = Array.isArray(colonna?.elements) ? colonna.elements : [];
      for (const widget of widgets) {
        if (widget?.elType !== "widget") continue;
        const widgetType = testoDi(widget.widgetType) || "sconosciuto";
        // ⚠️ left È RELATIVO ALLA COLONNA (margine interno): il chiamante lo
        // somma al leftColonna per avere la posizione assoluta sul foglio.
        const esito = widgetFabric(
          widgetType,
          widget.settings ?? {},
          leftColonna + MARGINE_SEZIONE,
          cursore,
          larghezzaColonna,
          avvisi,
        );
        figli.push(...esito.oggetti);
        cursore += esito.altezza + PASSO_WIDGET;
      }
      // anche una colonna vuota occupa il suo posto: altezza minima 48
      const altezzaColonna = Math.max(48, cursore - PASSO_WIDGET);
      if (altezzaColonna > altezzaContenuto) altezzaContenuto = altezzaColonna;

      // ⚠️ COLONNA → GROUP: i figli portano coordinate RELATIVE AL CENTRO del
      // gruppo (la convenzione di Fabric per i group). sbagliare questo offset
      // sposta tutto il contenuto di mezza larghezza: è il difetto che la
      // prova Fabric in Node congela.
      const gruppo: OggettoFabric = {
        type: "group",
        originX: "left",
        originY: "top",
        left: leftColonna,
        top,
        width: larghezzaColonna,
        height: altezzaColonna,
        objects: figli.map((figlio) => ({
          ...figlio,
          left: (figlio.left ?? 0) - (leftColonna + larghezzaColonna / 2),
          top: (figlio.top ?? 0) - (top + altezzaColonna / 2),
        })),
      };
      gruppi.push(gruppo);

      // il fondo della SEZIONE, se dichiarato: un rettangolo sotto tutto
      const fondoSezione = testoDi(impostazioniSezione.background_color);
      if (fondoSezione && indice === 0) {
        fondi.push({
          type: "rect",
          name: "sfondo-sezione",
          left: 0,
          top,
          width: larghezza,
          height: altezzaColonna,
          fill: fondoSezione,
        });
      }
    });

    if (fondi.length) oggetti.push(...fondi);
    oggetti.push(...gruppi);

    if (!sfondoPagina && testoDi(impostazioniSezione.background_color)) {
      sfondoPagina = testoDi(impostazioniSezione.background_color);
    }
    top += Math.max(ALTEZZA_MIN, altezzaContenuto + MARGINE_SEZIONE);
  }

  const height = Math.min(ALTEZZA_MAX, Math.max(ALTEZZA_MIN, top));
  const json = JSON.stringify({
    version: "5.3.0",
    ...(sfondoPagina ? { background: sfondoPagina } : {}),
    objects: oggetti,
  });
  return { json, width: larghezza, height, avvisi };
};
