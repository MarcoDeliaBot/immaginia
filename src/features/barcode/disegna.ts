// ─────────────────────────────────────────────────────────────────────────────
// BARCODE — DA GEOMETRIA + SAGOMA A SVG (2/8).
//
// ── QUELLO CHE NON C'È QUI DENTRO, ED È LA COSA PIÙ IMPORTANTE ──
// Non c'è nessun `<clipPath>`, nessuna `<mask>`, nessun `<image>`, nessun
// filtro. Escono **soltanto rettangoli**, già intersecati con la sagoma.
//
// Tre conseguenze, tutte volute:
// 1. l'SVG entra intatto in Fabric (`loadSVGFromString`), che le maschere non
//    le riporta in modo affidabile — un barcode con clipPath arriverebbe sul
//    foglio senza sagoma, cioè bello in anteprima e sbagliato nel progetto;
// 2. non esistono `id` da rendere univoci, quindi **due barcode sulla stessa
//    pagina non possono collidere**: il problema è tolto, non gestito;
// 3. anche con un logo PNG l'esportazione non contiene raster: solo geometria.
//
// ── LA FASCIA PROTETTA NON È UN'OPZIONE DEL DISEGNO ──
// Ogni barra riceve **sempre** il suo tratto dalla fascia protetta in giù,
// prima ancora di guardare la sagoma. Non c'è un ramo del codice in cui possa
// mancare: è la prima riga del ciclo, non un `if`.
//
// Modulo puro: entra geometria, esce una stringa.
// ─────────────────────────────────────────────────────────────────────────────

import { contrasto } from "@/features/quality/design-audit";
import type { TranslationKey } from "@/lib/i18n";

import { areaArtistica, centroNormalizzato, type GeometriaBarcode } from "./geometria";
import { conIntensita, segmentiDiColonna, type SorgenteSagoma } from "./maschera";
import {
  altezzaArteValida,
  clamp,
  distanzaArteValida,
  type ConfigBarcode,
} from "./tipi";

/** Due rettangoli che si toccano lasciano una cucitura visibile ingrandendo. */
const SALDATURA = 0.35;

const esc = (v: string): string =>
  v
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const n = (v: number): string => {
  const r = Math.round(v * 1000) / 1000;
  return Object.is(r, -0) ? "0" : String(r);
};

/**
 * Il colore di una barra.
 *
 * ⚠️ Deterministico per costruzione: dipende solo dall'indice. Un
 * `Math.random()` qui darebbe due disegni diversi per la stessa configurazione
 * — e l'anteprima smetterebbe di essere un'anteprima.
 */
export const coloreBarra = (colori: string[], indice: number): string =>
  colori.length ? colori[indice % colori.length] : "#1a1533";

export interface OpzioniDisegno {
  geometria: GeometriaBarcode;
  config: ConfigBarcode;
  /** `null` in modalità standard: nessuna sagoma, barre intere. */
  sorgente: SorgenteSagoma | null;
  modoApplicazione?: "silhouette" | "top-profile";
}

/**
 * Compone l'SVG finale.
 *
 * ⚠️ NON tocca `x` né `larghezza` di nessuna barra. Si può verificare leggendo:
 * le uniche due proprietà che questo file calcola sono `y` e `height`.
 */
export const disegnaBarcode = ({
  geometria,
  config,
  sorgente,
  modoApplicazione = "silhouette",
}: OpzioniDisegno): string => {
  // ── ⚠️ IL DISEGNO CRESCE VERSO L'ALTO (3/8) ──
  // Con la sagoma spremuta dentro le barre, «l'immagine non si vedeva»: un
  // gatto e un cuore davano lo stesso barcode. Adesso l'area del disegno si
  // aggiunge sopra il codice e il foglio si allunga di `estensione`. Tutto
  // viene spostato in giù di quel tanto invece di usare un `viewBox` con
  // origine negativa: l'SVG lo rilegge Fabric, e le sue sorprese su quel
  // fronte le abbiamo già pagate una volta con le maschere.
  const area = areaArtistica(
    geometria,
    config.protectedZoneRatio,
    // In standard non si estende niente: il percorso di sempre resta identico.
    sorgente ? altezzaArteValida(config.artHeight) : 0,
    sorgente ? distanzaArteValida(config.artGap) : 0,
  );
  const giu = area.estensione;
  const altezzaTotale = geometria.altezza + giu;
  const pezzi: string[] = [];

  if (config.backgroundColor) {
    pezzi.push(
      `<rect x="0" y="0" width="${n(geometria.larghezza)}" height="${n(
        altezzaTotale,
      )}" fill="${esc(config.backgroundColor)}"/>`,
    );
  }

  const barre: string[] = [];
  geometria.barre.forEach((barra, indice) => {
    const colore = esc(coloreBarra(config.colors, indice));
    const fondo = barra.y + barra.altezza;
    // ── LA FASCIA PROTETTA, SEMPRE E PER PRIMA ──
    // Il tratto che va dall'inizio della zona protetta al fondo della barra non
    // dipende da niente: né dalla sagoma, né dall'intensità, né dal logo.
    const cimaProtetta = Math.max(barra.y, Math.min(area.yProtetta, fondo));

    if (!sorgente || area.altezzaArtistica <= 0) {
      // Standard: la barra intera, esattamente com'era.
      barre.push(rettangolo(barra.x, barra.y + giu, barra.larghezza, fondo - barra.y, colore));
      return;
    }

    const u = centroNormalizzato(barra, geometria);
    const segmenti = conIntensita(
      segmentiDiColonna(sorgente, u, { modo: modoApplicazione }),
      config.intensity,
    );

    // I tratti artistici, riportati in coordinate del disegno.
    const tratti: { da: number; a: number }[] = segmenti.map((s) => ({
      da: area.yCima + s.da * area.altezzaArtistica,
      a: area.yCima + s.a * area.altezzaArtistica,
    }));
    // Il tratto protetto entra nella stessa lista: se l'ultimo artistico lo
    // tocca, i due si saldano in un rettangolo solo — due rettangoli attaccati
    // mostrano una riga chiara quando si ingrandisce.
    tratti.push({ da: cimaProtetta, a: fondo });
    tratti.sort((p, q) => p.da - q.da);

    let corrente = { ...tratti[0] };
    const uniti: { da: number; a: number }[] = [];
    for (let i = 1; i < tratti.length; i += 1) {
      if (tratti[i].da <= corrente.a + SALDATURA) {
        corrente.a = Math.max(corrente.a, tratti[i].a);
      } else {
        uniti.push(corrente);
        corrente = { ...tratti[i] };
      }
    }
    uniti.push(corrente);

    for (const tratto of uniti) {
      const altezza = tratto.a - tratto.da;
      if (altezza <= 0.01) continue;
      barre.push(rettangolo(barra.x, tratto.da + giu, barra.larghezza, altezza, colore));
    }
  });

  pezzi.push(`<g shape-rendering="crispEdges">${barre.join("")}</g>`);

  if (config.displayValue) {
    // ⚠️ I testi stanno FUORI dalla sagoma: sono un dato, non una decorazione,
    // e ritagliarli li renderebbe illeggibili proprio a chi legge il numero.
    // Sono più d'uno su EAN e UPC: si disegnano tutti.
    for (const t of geometria.testi) {
      pezzi.push(
        `<text x="${n(t.x)}" y="${n(t.y + giu)}" text-anchor="${esc(t.anchor)}"` +
          ` font-family="${esc(t.fontFamily)}" font-size="${n(t.fontSize)}"` +
          ` fill="${esc(coloreBarra(config.colors, 0))}">${esc(t.contenuto)}</text>`,
      );
    }
  }

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(geometria.larghezza)} ${n(
      altezzaTotale,
    )}" width="${n(geometria.larghezza)}" height="${n(altezzaTotale)}">` +
    pezzi.join("") +
    `</svg>`
  );
};

const rettangolo = (
  x: number,
  y: number,
  larghezza: number,
  altezza: number,
  colore: string,
): string =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(larghezza)}" height="${n(
    altezza,
  )}" fill="${colore}"/>`;

// ── CONTRASTO ───────────────────────────────────────────────────────────────
/**
 * Il contrasto fra barre e sfondo.
 *
 * Usa la funzione WCAG che il progetto ha già (`design-audit`): una seconda
 * implementazione della stessa formula divergerebbe dalla prima il giorno in
 * cui una delle due viene corretta.
 *
 * ⚠️ NON dice «si legge»: nessun rapporto di contrasto lo garantisce, perché
 * dipende anche da stampa, inchiostro e lettore. Dice che sotto una certa
 * soglia **non** si legge, che è un'affermazione più debole e vera.
 */
export const CONTRASTO_MINIMO_BARCODE = 3;

export const contrastoBarcode = (
  colori: string[],
  sfondo: string | null,
): number | null => {
  if (!sfondo) return null; // trasparente: dipende da dove finisce
  let peggiore: number | null = null;
  for (const colore of colori) {
    const r = contrasto(colore, sfondo);
    if (r === null) continue;
    if (peggiore === null || r < peggiore) peggiore = r;
  }
  return peggiore;
};

export const contrastoInsufficiente = (
  colori: string[],
  sfondo: string | null,
): boolean => {
  const r = contrastoBarcode(colori, sfondo);
  return r !== null && r < CONTRASTO_MINIMO_BARCODE;
};

// ── PALETTE ─────────────────────────────────────────────────────────────────
export interface PaletteBarcode {
  id: string;
  labelKey: TranslationKey;
  colori: string[];
}

/**
 * Nove palette. Tutte con almeno un colore scuro: una palette interamente
 * chiara su fondo bianco produrrebbe un codice che non si legge, e offrirla
 * sarebbe un invito a sbagliare.
 */
export const PALETTE: PaletteBarcode[] = [
  { id: "nero", labelKey: "bc.pal.nero", colori: ["#1a1533"] },
  { id: "viola", labelKey: "bc.pal.viola", colori: ["#7c3aed"] },
  { id: "notte", labelKey: "bc.pal.notte", colori: ["#0f172a", "#1e3a8a"] },
  { id: "bosco", labelKey: "bc.pal.bosco", colori: ["#14532d", "#166534", "#15803d"] },
  { id: "oceano", labelKey: "bc.pal.oceano", colori: ["#0c4a6e", "#0369a1", "#0891b2"] },
  { id: "tramonto", labelKey: "bc.pal.tramonto", colori: ["#7c2d12", "#b45309", "#be123c"] },
  { id: "tropicale", labelKey: "bc.pal.tropicale", colori: ["#065f46", "#0f766e", "#7c2d12"] },
  { id: "caldo", labelKey: "bc.pal.caldo", colori: ["#431407", "#7c2d12", "#9a3412"] },
  { id: "freddo", labelKey: "bc.pal.freddo", colori: ["#1e1b4b", "#312e81", "#3730a3"] },
];

export const palettePerId = (id: string): PaletteBarcode | undefined =>
  PALETTE.find((p) => p.id === id);

/** Un nome file sicuro per lo scaricamento. */
export const nomeFileSvg = (config: Pick<ConfigBarcode, "format" | "normalizedValue">): string => {
  const pulito = config.normalizedValue
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `immaginia-barcode-${config.format.toLowerCase()}${pulito ? `-${pulito}` : ""}.svg`;
};

export const percentuale = (v: number): number => clamp(Math.round(v), 0, 100);
