// ─────────────────────────────────────────────────────────────────────────────
// BARCODE — DALLA SAGOMA AI SEGMENTI DELLE BARRE (2/8). Il cuore.
//
// ── L'IDEA, in una riga ──
// Per ogni barra si guarda **una colonna sola** della sagoma, e si tiene la
// barra soltanto dove la sagoma la copre.
//
// ── PERCHÉ UNA COLONNA PER BARRA NON È UN'APPROSSIMAZIONE ──
// Sembra un campionamento grossolano, e non lo è: è il massimo esprimibile. Le
// barre non si possono spezzare orizzontalmente — cambierebbe la geometria del
// codice, che è il divieto principale — quindi ogni barra può avere **un solo**
// insieme di intervalli verticali. Aumentare la risoluzione orizzontale
// produrrebbe informazione che non c'è modo di disegnare.
//
// ── UNA SORGENTE SOLA PER TRE FAMIGLIE ──
// Profili analitici (onda, montagna), sagome vettoriali (cuore, gatto) e loghi
// caricati dall'utente arrivano qui nella stessa forma: qualcosa che, data una
// x normalizzata, sa dire dove è "pieno". Da lì in poi il codice è uno.
// Conseguenza pratica: un logo PNG e un'onda passano dallo stesso renderer, e
// l'SVG che esce non contiene raster in nessuno dei due casi — solo rettangoli.
//
// Modulo puro: nessun canvas, nessun DOM. La griglia gliela porta chi la sa
// costruire (`logo-raster.ts` nel browser), e le prove gliela costruiscono a mano.
// ─────────────────────────────────────────────────────────────────────────────

import { clamp } from "./tipi";

/**
 * Una griglia di copertura: 0 = fuori dalla sagoma, 255 = dentro.
 *
 * `celle` è row-major (riga per riga dall'alto). Un `Uint8Array` e non un
 * array di numeri: una griglia 512×160 sono ottantamila valori, e la
 * differenza di memoria fra i due si sente mentre si trascina uno slider.
 */
export interface MascheraCopertura {
  larghezza: number;
  altezza: number;
  celle: Uint8Array;
}

/** Da dove viene la forma. Le tre famiglie collassano in due casi tecnici. */
export type SorgenteSagoma =
  | {
      tipo: "profilo";
      /** x normalizzata 0..1 → altezza piena 0..1 (1 = barra intera). */
      altezzaA: (u: number) => number;
    }
  | {
      tipo: "maschera";
      maschera: MascheraCopertura;
      /** 0..255: sotto, la cella è considerata vuota. */
      soglia: number;
      invert: boolean;
    };

/** Un tratto verticale della barra da tenere, in coordinate 0..1 dell'area. */
export interface Segmento {
  /** 0 = cima dell'area artistica. */
  da: number;
  /** 1 = inizio della fascia protetta. */
  a: number;
}

const campiona = (m: MascheraCopertura, col: number, riga: number): number => {
  const c = clamp(Math.round(col), 0, m.larghezza - 1);
  const r = clamp(Math.round(riga), 0, m.altezza - 1);
  return m.celle[r * m.larghezza + c] ?? 0;
};

/**
 * I tratti da tenere per una barra, data la sua x normalizzata.
 *
 * ⚠️ I SEGMENTI SOTTILISSIMI SI BUTTANO. Una riga sola di griglia produrrebbe
 * un rettangolo alto una frazione di pixel: invisibile sullo schermo, ma
 * presente nell'SVG e nel file esportato, dove un ritaglio con mille rettangoli
 * da niente diventa un file pesante e un disegno sporco.
 */
export const segmentiDiColonna = (
  sorgente: SorgenteSagoma,
  u: number,
  opzioni: { modo?: "silhouette" | "top-profile"; segmentoMinimo?: number } = {},
): Segmento[] => {
  const minimo = opzioni.segmentoMinimo ?? 0.02;
  if (sorgente.tipo === "profilo") {
    // Un profilo è pieno dal suo bordo in giù, per definizione: un intervallo.
    const h = clamp(sorgente.altezzaA(clamp(u, 0, 1)), 0, 1);
    return h <= minimo ? [] : [{ da: 1 - h, a: 1 }];
  }

  const { maschera, soglia, invert } = sorgente;
  const col = clamp(u, 0, 1) * (maschera.larghezza - 1);
  const dentro = (riga: number): boolean => {
    const v = campiona(maschera, col, riga);
    return invert ? v < soglia : v >= soglia;
  };

  const segmenti: Segmento[] = [];
  let inizio = -1;
  for (let riga = 0; riga < maschera.altezza; riga += 1) {
    if (dentro(riga)) {
      if (inizio < 0) inizio = riga;
    } else if (inizio >= 0) {
      segmenti.push({ da: inizio / maschera.altezza, a: riga / maschera.altezza });
      inizio = -1;
    }
  }
  if (inizio >= 0) segmenti.push({ da: inizio / maschera.altezza, a: 1 });

  const utili = segmenti.filter((s) => s.a - s.da >= minimo);
  if (!utili.length) return [];

  if (opzioni.modo === "top-profile") {
    // Il profilo superiore: si tiene il bordo più alto e si scende fino alla
    // fascia protetta. È il caso dei loghi larghi, dove la silhouette
    // frammentata darebbe barre a pettine invece di un contorno.
    return [{ da: utili[0].da, a: 1 }];
  }
  return utili;
};

/**
 * Applica l'intensità: 0 = barcode standard, 100 = sagoma piena.
 *
 * ⚠️ L'intensità interpola l'ALTEZZA, mai la posizione orizzontale. Si può
 * verificare guardando la firma: qui dentro non entra nessuna x.
 */
export const conIntensita = (
  segmenti: Segmento[],
  intensita: number,
): Segmento[] => {
  const k = clamp(intensita, 0, 100) / 100;
  if (k >= 1) return segmenti;
  // ── ⚠️ RIBALTATA IL 3/8, e il vecchio verso era diventato l'opposto ──
  // Con la sagoma dentro le barre, «meno effetto» voleva dire barra più intera,
  // quindi a zero si tornava `[{da:0,a:1}]` — la colonna piena — e i tratti si
  // fondevano in uno solo ancorato al fondo.
  //
  // Da quando il disegno vive SOPRA il codice quella stessa formula fa il
  // contrario di quel che dice: a intensità zero riempiva l'intera area del
  // disegno, cioè PIÙ inchiostro invece di meno. Trovato da una prova che
  // contava i rettangoli, non guardando il codice.
  //
  // Adesso l'intensità è **quanto è alto il disegno dentro la sua area**: a
  // zero non c'è disegno e resta il barcode di sempre, a metà la sagoma è alta
  // la metà, e i VUOTI restano — la struttura della forma non si perde a
  // nessun valore. È anche il motivo per cui non serve più partire da 100 per
  // vedere le orecchie del gatto.
  if (k <= 0) return [];
  return segmenti.map((s) => ({ da: 1 - (1 - s.da) * k, a: 1 - (1 - s.a) * k }));
};

export type DiagnosiSagoma =
  | "ok"
  | "vuota"
  | "piena"
  | "troppo-sottile"
  | "frammentata";

/**
 * Guarda la sagoma prima di disegnarla, e dice se è utilizzabile.
 *
 * Serve a due cose diverse: **avvisare** (una sagoma sottile si vede male) e
 * **impedire** (una sagoma vuota produce un barcode senza parte alta, cioè un
 * risultato che non è quello che l'utente ha chiesto). Solo `vuota` impedisce.
 */
export const diagnosiSagoma = (
  sorgente: SorgenteSagoma,
  campioni = 64,
): DiagnosiSagoma => {
  let copertura = 0;
  let tratti = 0;
  let colonneVuote = 0;
  for (let i = 0; i < campioni; i += 1) {
    const u = campioni === 1 ? 0.5 : i / (campioni - 1);
    const segmenti = segmentiDiColonna(sorgente, u);
    if (!segmenti.length) {
      colonneVuote += 1;
      continue;
    }
    tratti += segmenti.length;
    for (const s of segmenti) copertura += s.a - s.da;
  }
  const media = copertura / campioni;
  if (colonneVuote === campioni || media < 0.01) return "vuota";
  if (media > 0.985) return "piena";
  if (media < 0.08) return "troppo-sottile";
  // Più di tre tratti per colonna in media vuol dire un pettine: si legge come
  // un difetto di stampa, non come una sagoma.
  if (tratti / Math.max(1, campioni - colonneVuote) > 3) return "frammentata";
  return "ok";
};

/** Le diagnosi che impediscono l'inserimento. Le altre sono avvisi. */
export const impedisceInserimento = (d: DiagnosiSagoma): boolean => d === "vuota";

// ── SERIALIZZAZIONE DELLA MASCHERA ──────────────────────────────────────────
// Una griglia va salvata col progetto, e un array JSON di ottantamila numeri
// peserebbe tre volte tanto. base64 di byte grezzi: compatto e senza perdite.

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

export const mascheraInBase64 = (celle: Uint8Array): string => {
  let out = "";
  for (let i = 0; i < celle.length; i += 3) {
    const a = celle[i] ?? 0;
    const b = celle[i + 1] ?? 0;
    const c = celle[i + 2] ?? 0;
    out += B64[a >> 2];
    out += B64[((a & 3) << 4) | (b >> 4)];
    out += i + 1 < celle.length ? B64[((b & 15) << 2) | (c >> 6)] : "=";
    out += i + 2 < celle.length ? B64[c & 63] : "=";
  }
  return out;
};

export const mascheraDaBase64 = (testo: string, byte: number): Uint8Array => {
  const out = new Uint8Array(byte);
  let scritti = 0;
  let buffer = 0;
  let bit = 0;
  for (const ch of testo) {
    if (ch === "=") break;
    const v = B64.indexOf(ch);
    if (v < 0) continue;
    buffer = (buffer << 6) | v;
    bit += 6;
    if (bit >= 8) {
      bit -= 8;
      if (scritti < byte) out[scritti++] = (buffer >> bit) & 0xff;
    }
  }
  return out;
};
