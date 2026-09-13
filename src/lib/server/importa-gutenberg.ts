// ─────────────────────────────────────────────────────────────────────────────
// IL TRADUTTORE GUTENBERG → FABRIC (voce 296 t2b, lettera 390).
//
// I blocchi Gutenberg sono l'albero che WordPress produce con `parse_blocks`:
// { blockName, attrs, innerBlocks, innerHTML, innerContent } — qui arrivano
// come JSON. Il traduttore è puro come `importa-elementor` e `importa-yft`:
// né database né Next né rete, e la riga rossa della voce 296 vale uguale —
// si traduce quello che l'utente PORTA, con la licenza dichiarata alla porta.
//
// ── LA LEGGE DELLA TRADUZIONE ──
//   il testo sopravvive (heading, paragraph, quote, list, html libero);
//   le immagini rispettano la legge https (altrimenti segnaposto, come ovunque);
//   i contenitori (columns/group) NON divorano i figli: si impilano a
//   larghezza piena, e lo si dice negli avvisi;
//   ciò che non mappa si salta e si dice. Mai un crash per un post ospite.
// ─────────────────────────────────────────────────────────────────────────────

import { spogliHtml, type OggettoFabric, type RisultatoTraduzione } from "@/lib/server/importa-elementor";

export type { RisultatoTraduzione };

export interface BloccoGutenberg {
  blockName?: string | null;
  attrs?: Record<string, unknown>;
  innerBlocks?: BloccoGutenberg[];
  innerHTML?: string;
  innerContent?: ReadonlyArray<string | null>;
}

const MARGINE = 48;
const PASSO = 24;
const LIMITE_MIN = 50;
const LIMITE_MAX = 8000;
const LARGHEZZA_MIN = 50;

const numero = (v: unknown, ripiego: number): number =>
  typeof v === "number" && Number.isFinite(v) ? v : ripiego;

const contenutoDi = (b: BloccoGutenberg): string => {
  const diretto = typeof b.attrs?.content === "string" ? b.attrs.content : "";
  return spogliHtml(diretto || (typeof b.innerHTML === "string" ? b.innerHTML : ""));
};

/** Solo colori espliciti (#hex): gli slug di palette WordPress dipendono dal
 * tema di chi li ha scritti, tradurli sarebbe inventare un colore. */
const coloreHex = (v: unknown): string | null =>
  typeof v === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v) ? v : null;

const coloreDi = (b: BloccoGutenberg, chiave: "text" | "background"): string | null => {
  const stile = b.attrs?.style as { color?: Record<string, unknown> } | undefined;
  return coloreHex(stile?.color?.[chiave]);
};

/** Il src dell'immagine vive nell'HTML del blocco (<img src="…">). */
const srcImmagine = (b: BloccoGutenberg): string => {
  const attr = typeof b.attrs?.src === "string" ? b.attrs.src : "";
  if (attr) return attr;
  const html = typeof b.innerHTML === "string" ? b.innerHTML : "";
  const tag = /<img[^>]+src=["']([^"']+)["']/i.exec(html);
  return tag?.[1] ?? "";
};

const CORPO_TITOLO: Record<number, number> = { 1: 56, 2: 44, 3: 34, 4: 28, 5: 24, 6: 20 };

const bloccoFabric = (
  b: BloccoGutenberg,
  left: number,
  top: number,
  larghezzaColonna: number,
  avvisi: string[],
): { oggetti: OggettoFabric[]; altezza: number } => {
  const nome = b.blockName ?? "core/freeform";
  const attrs = b.attrs ?? {};

  // ── I CONTENITORI NON DIVORANO I FIGLI ── il chiamante li traduce in fila:
  // qui si dichiara solo ciò che la geometria semplificata perde.
  if (nome === "core/columns" || nome === "core/group" || nome === "core/column") {
    avvisi.push(`«${nome.replace("core/", "")}» impilato a larghezza piena: la divisione in colonne non si conserva`);
    return { oggetti: [], altezza: 0 };
  }

  if (nome === "core/heading") {
    const testo = contenutoDi(b);
    const livello = numero(attrs.level, 2);
    const corpo = CORPO_TITOLO[livello] ?? 28;
    const righe = Math.max(1, Math.ceil(testo.length / 40));
    const oggetto: OggettoFabric = {
      type: "textbox",
      left,
      top,
      width: larghezzaColonna,
      fontSize: corpo,
      fontWeight: "bold",
      fill: coloreDi(b, "text") ?? "#111111",
      textAlign: typeof attrs.align === "string" ? attrs.align : "left",
      text: testo,
      styles: {},
    };
    if (coloreDi(b, "background")) {
      avvisi.push("fondo del titolo non tradotto: il testo resta senza fondo");
    }
    return { oggetti: [oggetto], altezza: Math.round(corpo * 1.4 * righe) };
  }

  if (nome === "core/paragraph") {
    const testo = contenutoDi(b);
    const righe = Math.max(1, Math.ceil(testo.length / 70));
    return {
      oggetti: [{
        type: "textbox",
        left,
        top,
        width: larghezzaColonna,
        fontSize: 20,
        fill: coloreDi(b, "text") ?? "#111111",
        textAlign: typeof attrs.align === "string" ? attrs.align : "left",
        text: testo,
        styles: {},
      }],
      altezza: righe * 28,
    };
  }

  if (nome === "core/image") {
    const src = srcImmagine(b);
    const altezza = Math.round(larghezzaColonna * 0.5625);
    if (src.startsWith("https://")) {
      return { oggetti: [{ type: "image", left, top, width: larghezzaColonna, height: altezza, src }], altezza };
    }
    avvisi.push(
      src
        ? `immagine non https sostituita con un segnaposto: ${src.slice(0, 80)}`
        : "immagine senza src: segnaposto al suo posto",
    );
    return {
      oggetti: [{ type: "rect", name: "segnaposto-immagine", left, top, width: larghezzaColonna, height: altezza, fill: "#d4d4d8", rx: 8 }],
      altezza,
    };
  }

  if (nome === "core/button") {
    const testo = contenutoDi(b) || "Bottone";
    const fondo = coloreDi(b, "background") ?? "#2563eb";
    return {
      oggetti: [
        { type: "rect", name: "bottone", left, top, width: larghezzaColonna, height: 48, fill: fondo, rx: 6 },
        { type: "textbox", left, top: top + 14, width: larghezzaColonna, fontSize: 16, fontWeight: "bold", fill: "#ffffff", textAlign: "center", text: testo, styles: {} },
      ],
      altezza: 48,
    };
  }

  if (nome === "core/quote" || nome === "core/pullquote") {
    const testo = contenutoDi(b);
    const righe = Math.max(1, Math.ceil(testo.length / 60));
    return {
      oggetti: [{
        type: "textbox",
        left,
        top,
        width: larghezzaColonna,
        fontSize: 20,
        fontWeight: nome === "core/pullquote" ? "bold" : "normal",
        fill: coloreDi(b, "text") ?? "#374151",
        textAlign: "left",
        text: testo,
        styles: {},
      }],
      altezza: righe * 28 + 20,
    };
  }

  if (nome === "core/list") {
    const voci = (b.innerBlocks ?? [])
      .map((voce) => spogliHtml(typeof voce.innerHTML === "string" ? voce.innerHTML : ""))
      .filter(Boolean);
    if (!voci.length) {
      avvisi.push("elenco vuoto: saltato");
      return { oggetti: [], altezza: 0 };
    }
    const testo = voci.map((v) => `• ${v}`).join("\n");
    return {
      oggetti: [{
        type: "textbox",
        left, top, width: larghezzaColonna,
        fontSize: 20,
        fill: "#111111",
        textAlign: "left",
        text: testo,
        styles: {},
      }],
      altezza: voci.length * 30,
    };
  }

  if (nome === "core/spacer") {
    const altezza = Math.min(800, numero(attrs.height, 100));
    return {
      oggetti: [{ type: "rect", name: "spazio", left, top, width: larghezzaColonna, height: altezza, fill: "transparent" }],
      altezza,
    };
  }

  if (nome === "core/separator") {
    return {
      oggetti: [{ type: "rect", name: "separatore", left, top, width: larghezzaColonna, height: 4, fill: "#d4d4d8" }],
      altezza: 24,
    };
  }

  // ── L'HTML LIBERO (core/html, core/freeform, blocchi classici) ── il testo
  // che c'è si salva come testo; i tag spariscono con la spogliatura di sempre.
  const libero = spogliHtml((b.innerContent ?? []).filter((c): c is string => typeof c === "string").join(""));
  if (libero.trim()) {
    const righe = Math.max(1, Math.ceil(libero.length / 70));
    return {
      oggetti: [{ type: "textbox", left, top, width: larghezzaColonna, fontSize: 18, fill: "#111111", textAlign: "left", text: libero, styles: {} }],
      altezza: righe * 26,
    };
  }

  avvisi.push(`blocco «${nome}» non tradotto: saltato`);
  return { oggetti: [], altezza: 0 };
};

/** I contenitori si attraversano senza perdere i figli. */
const CONTENITORI = new Set(["core/columns", "core/group", "core/column"]);

/**
 * La traduzione del post. La larghezza è quella della rotta; l'altezza si
 * CALCOLA dall'impilamento dei blocchi, come per Elementor.
 */
export const traduciGutenberg = (
  doc: unknown,
  opzioni: { larghezza: number },
): RisultatoTraduzione => {
  const avvisi: string[] = [];
  const blocchi = Array.isArray(doc)
    ? doc
    : Array.isArray((doc as { blocks?: unknown })?.blocks)
      ? (doc as { blocks: BloccoGutenberg[] }).blocks
      : null;
  if (!blocchi || blocchi.length === 0) {
    throw new Error("il contenuto Gutenberg non ha una lista di blocchi");
  }

  const larghezza = Math.min(
    LIMITE_MAX,
    Math.max(LARGHEZZA_MIN, Math.round(opzioni.larghezza)),
  );
  const oggetti: OggettoFabric[] = [];
  let sfondo: string | null = null;
  let cursore = MARGINE;

  const impila = (lista: BloccoGutenberg[]) => {
    for (const blocco of lista) {
      if (CONTENITORI.has(blocco.blockName ?? "")) {
        // il contenitore dichiara la sua semplificazione, poi i figli si
        // impilano nel posto suo: nessun figlio divorato
        bloccoFabric(blocco, MARGINE, cursore, larghezza - MARGINE * 2, avvisi);
        impila(blocco.innerBlocks ?? []);
        continue;
      }
      const esito = bloccoFabric(blocco, MARGINE, cursore, larghezza - MARGINE * 2, avvisi);
      oggetti.push(...esito.oggetti);
      cursore += esito.altezza + PASSO;
    }
  };
  impila(blocchi as BloccoGutenberg[]);

  if (!oggetti.length) {
    throw new Error("nessun blocco traducibile nel contenuto");
  }
  const height = Math.min(LIMITE_MAX, Math.max(LIMITE_MIN, cursore));
  const json = JSON.stringify({
    version: "5.3.0",
    ...(sfondo ? { background: sfondo } : {}),
    objects: oggetti,
  });
  return { json, width: larghezza, height, avvisi };
};
