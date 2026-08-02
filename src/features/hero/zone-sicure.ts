// ─────────────────────────────────────────────────────────────────────────────
// HERO: ZONE SICURE, PUNTO FOCALE E LEGGIBILITÀ (2/8, voce 13).
//
// ── IL PROBLEMA, DETTO COME LO VIVE CHI PUBBLICA ──
// Una hero non viene mostrata com'è: il tema del sito la **ritaglia**, e la
// ritaglia in modo diverso su uno schermo largo e su un telefono. Chi disegna
// vede 1600×500 e mette il titolo a sinistra; sul telefono quel titolo non
// c'è più. Nessun errore, nessun avviso: solo un banner che sul telefono non
// dice niente.
//
// Questo modulo risponde a una domanda sola: **quale parte dell'immagine
// sopravvive a tutti i ritagli previsti?** Quella è la zona sicura.
//
// ── ⚠️ QUESTE SONO CONVENZIONI, NON GARANZIE, E VA SCRITTO ──
// I rapporti qui sotto sono quelli che i temi usano davvero, non una promessa
// che si possa mantenere: un tema personalizzato può ritagliare come vuole, e
// nessuno può saperlo da qui. Presentarli come una certezza sarebbe la stessa
// bugia della nota Shopify che il 31/7 si è scelto di scrivere invece di
// tacere. La zona sicura dice «qui è ragionevolmente al riparo», non «qui è
// garantito» — e l'interfaccia deve dire la stessa cosa.
//
// ── ⚠️ E IL CONTROLLO **PROPONE**, non corregge ──
// La leggibilità restituisce un elenco di osservazioni. Nessuna funzione qui
// dentro modifica niente: spostare da solo il titolo di qualcuno sarebbe la
// cosa più fastidiosa che un editor possa fare, e la richiesta lo vietava
// esplicitamente.
//
// Modulo puro: nessun fabric, nessun DOM. Stessa entrata, stessa uscita.
// ─────────────────────────────────────────────────────────────────────────────

import { contrasto } from "@/features/quality/design-audit";

import type { MisuraHero, PiattaformaHero } from "@/features/hero/formati-hero";

export interface Riquadro {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Coordinate relative 0..1 sul foglio: indipendenti dalla misura. */
export interface PuntoFocale {
  x: number;
  y: number;
}

/**
 * I rapporti in cui il contenitore può ritagliare, per piattaforma.
 *
 * · **shopify** — il tema mostra lo stesso banner da un desktop panoramico
 *   (3.2:1, il formato in cui lo si disegna) fino al ritaglio verticale del
 *   telefono (4:5). È l'intervallo più largo, quindi la zona sicura più
 *   stretta: è corretto che lo sia.
 * · **web** — la testata di un articolo resta 16:9 sul computer e scende
 *   verso 3:2 e 4:3 su schermi stretti.
 * · **social** — Open Graph mostra 1.91:1, ma diversi client (e le anteprime
 *   quadrate delle chat) ritagliano a **1:1**. È il ritaglio che sorprende di
 *   più, perché non lo vede nessuno finché il link non viene incollato.
 */
export const RITAGLI_ATTESI: Record<PiattaformaHero, number[]> = {
  web: [16 / 9, 3 / 2, 4 / 3],
  social: [1.91, 4 / 3, 1],
  shopify: [3.2, 16 / 9, 1, 4 / 5],
};

/**
 * La zona che sopravvive a **tutti** i ritagli previsti.
 *
 * Ogni ritaglio è centrato — è quello che fanno i temi, `object-fit: cover` con
 * `object-position: center` — quindi l'intersezione di tutti è a sua volta un
 * rettangolo centrato, largo quanto il più stretto e alto quanto il più basso.
 *
 * Il risultato è **arrotondato all'intero**: mezzo pixel in una guida non si
 * vede, ma fa divergere una prova che confronta numeri.
 */
/**
 * Che cosa resta visibile quando il contenitore impone un rapporto.
 *
 * È il `object-fit: cover` dei temi, scritto una volta sola: lo usano sia la
 * zona sicura (che ne interseca tanti) sia l'anteprima responsive (che ne
 * mostra uno per schermo). Due implementazioni della stessa formula
 * divergerebbero, e a divergere sarebbe la guida rispetto all'anteprima —
 * cioè le due cose che devono dire la stessa identica verità.
 */
export const ritaglioCentrato = (
  { w, h }: MisuraHero,
  rapporto: number,
): Riquadro => {
  const larghezza = Math.min(w, h * rapporto);
  const altezza = Math.min(h, w / rapporto);
  return {
    left: Math.round((w - larghezza) / 2),
    top: Math.round((h - altezza) / 2),
    width: Math.round(larghezza),
    height: Math.round(altezza),
  };
};

export const zonaSicura = (
  misura: MisuraHero,
  piattaforma: PiattaformaHero,
): Riquadro => {
  const { w, h } = misura;
  let larghezza = w;
  let altezza = h;

  for (const rapporto of RITAGLI_ATTESI[piattaforma]) {
    const ritaglio = ritaglioCentrato(misura, rapporto);
    larghezza = Math.min(larghezza, ritaglio.width);
    altezza = Math.min(altezza, ritaglio.height);
  }

  return {
    left: Math.round((w - larghezza) / 2),
    top: Math.round((h - altezza) / 2),
    width: Math.round(larghezza),
    height: Math.round(altezza),
  };
};

/** Il punto focale al centro: il valore di partenza, non una scelta. */
export const FOCALE_CENTRO: PuntoFocale = { x: 0.5, y: 0.5 };

/** Dentro 0..1, altrimenti non è un punto del foglio. */
export const focaleValida = (p: unknown): p is PuntoFocale =>
  !!p &&
  typeof p === "object" &&
  typeof (p as PuntoFocale).x === "number" &&
  typeof (p as PuntoFocale).y === "number" &&
  Number.isFinite((p as PuntoFocale).x) &&
  Number.isFinite((p as PuntoFocale).y) &&
  (p as PuntoFocale).x >= 0 &&
  (p as PuntoFocale).x <= 1 &&
  (p as PuntoFocale).y >= 0 &&
  (p as PuntoFocale).y <= 1;

export interface EsitoFocale {
  dentro: boolean;
  /** Di quanti pixel andrebbe spostato per rientrare, e da che parte. */
  scostamentoX: number;
  scostamentoY: number;
}

/**
 * Il punto focale resta nell'inquadratura di tutti i ritagli previsti?
 *
 * Restituisce anche **di quanto** è fuori: dire «è fuori» e basta lascia chi
 * legge a indovinare se deve spostare di tre pixel o di trecento. Il segno
 * dice da che parte — negativo verso sinistra/l'alto.
 */
export const controllaFocale = (
  punto: PuntoFocale,
  misura: MisuraHero,
  piattaforma: PiattaformaHero,
): EsitoFocale => {
  const zona = zonaSicura(misura, piattaforma);
  const x = punto.x * misura.w;
  const y = punto.y * misura.h;
  const scostamentoX =
    x < zona.left
      ? x - zona.left
      : x > zona.left + zona.width
        ? x - (zona.left + zona.width)
        : 0;
  const scostamentoY =
    y < zona.top
      ? y - zona.top
      : y > zona.top + zona.height
        ? y - (zona.top + zona.height)
        : 0;
  return {
    dentro: scostamentoX === 0 && scostamentoY === 0,
    scostamentoX: Math.round(scostamentoX),
    scostamentoY: Math.round(scostamentoY),
  };
};

// ── IL CONTROLLO DI LEGGIBILITÀ ──────────────────────────────────────────────

/** Un oggetto del foglio, ridotto a ciò che serve per giudicarlo. */
export interface OggettoDaControllare {
  tipo: "testo" | "altro";
  testo?: string;
  colore?: unknown;
  /** Corpo del carattere in pixel, già moltiplicato per la scala. */
  corpo?: number;
  riquadro: Riquadro;
}

export type MotivoOsservazione =
  | "fuori-zona-sicura"
  | "a-cavallo-della-zona-sicura"
  | "contrasto-basso"
  | "corpo-piccolo";

export interface Osservazione {
  motivo: MotivoOsservazione;
  /** Che cosa riguarda: il testo, o «un elemento» se non ne ha. */
  soggetto: string;
  /** Il numero che ha fatto scattare l'osservazione, quando ce n'è uno. */
  valore?: number;
}

/**
 * Sotto questo corpo, un testo dentro una hero non si legge sul telefono —
 * dove la hero viene rimpicciolita più che altrove. Non è la soglia del
 * `design-audit` (che guarda il foglio in generale): qui l'immagine viene
 * **ridotta** dal contenitore, quindi la soglia è più alta.
 */
export const CORPO_MINIMO_HERO = 24;
/** WCAG AA per testo grande. Sotto, il titolo si legge male sulla foto. */
export const CONTRASTO_MINIMO_HERO = 3;

/**
 * Guarda gli oggetti e **propone**. Non tocca niente, non ordina niente,
 * non restituisce «correzioni da applicare»: restituisce osservazioni.
 *
 * L'ordine è quello degli oggetti ricevuti, non per gravità: un elenco
 * riordinato da noi suggerirebbe una priorità che non abbiamo il diritto di
 * decidere al posto di chi sta disegnando.
 */
export const osservazioniLeggibilita = (
  oggetti: OggettoDaControllare[],
  misura: MisuraHero,
  piattaforma: PiattaformaHero,
  coloreFondo?: unknown,
): Osservazione[] => {
  const zona = zonaSicura(misura, piattaforma);
  const dentroZona = (r: Riquadro) =>
    r.left >= zona.left &&
    r.top >= zona.top &&
    r.left + r.width <= zona.left + zona.width &&
    r.top + r.height <= zona.top + zona.height;
  const tocca = (r: Riquadro) =>
    r.left < zona.left + zona.width &&
    r.left + r.width > zona.left &&
    r.top < zona.top + zona.height &&
    r.top + r.height > zona.top;

  const osservazioni: Osservazione[] = [];
  for (const oggetto of oggetti) {
    const soggetto = oggetto.testo?.trim().slice(0, 40) || "";
    if (!dentroZona(oggetto.riquadro)) {
      // ⚠️ DUE MOTIVI DIVERSI, e la differenza conta per chi legge: un elemento
      // **completamente** fuori sparisce e basta; uno a cavallo del bordo viene
      // **tagliato a metà**, che è peggio — una parola mozzata si legge come un
      // difetto del sito, non come un ritaglio.
      osservazioni.push({
        motivo: tocca(oggetto.riquadro)
          ? "a-cavallo-della-zona-sicura"
          : "fuori-zona-sicura",
        soggetto,
      });
    }
    if (oggetto.tipo !== "testo") continue;
    if (typeof oggetto.corpo === "number" && oggetto.corpo < CORPO_MINIMO_HERO) {
      osservazioni.push({
        motivo: "corpo-piccolo",
        soggetto,
        valore: Math.round(oggetto.corpo),
      });
    }
    const rapporto = contrasto(oggetto.colore, coloreFondo);
    if (rapporto !== null && rapporto < CONTRASTO_MINIMO_HERO) {
      osservazioni.push({
        motivo: "contrasto-basso",
        soggetto,
        // Un decimale: «2.4» dice qualcosa, «2.41666» è rumore.
        valore: Math.round(rapporto * 10) / 10,
      });
    }
  }
  return osservazioni;
};
