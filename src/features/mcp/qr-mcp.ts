// ─────────────────────────────────────────────────────────────────────────────
// IL QR PER L'MCP (31/7, voce 18) — e una correzione a ciò che avevo scritto io.
//
// ── LA RAGIONE SCRITTA IN CODA ERA GIUSTA A METÀ ──
// La coda diceva: «`qr-code-styling` non parte fuori dal browser
// (`window is not defined`), quindi il QR vuole o un DOM finto — una dipendenza
// pesante per un elemento solo — oppure un codificatore scritto da noi, come fu
// per la GIF».
//
// La misura era esatta, **la conclusione no**. `qr-code-styling` disegna, e per
// disegnare gli serve il DOM; ma il pezzo che CALCOLA il codice è un'altra
// libreria, `qrcode-generator`, che è pura, sta già nell'albero delle
// dipendenze (ci arriva proprio da `qr-code-styling`) ed è MIT. Verificato il
// 31/7 lanciandola in Node: 25×25 moduli, nessun errore. Non serviva né un DOM
// finto né un codificatore nuovo: serviva guardare da cosa era fatta la
// libreria che avevo dichiarato inutilizzabile.
//
// È entrata fra le dipendenze **dirette**: usarla di rimbalzo funziona finché
// `qr-code-styling` non cambia idea, e quel giorno si romperebbe una cosa
// nostra per una scelta di qualcun altro.
//
// ── PERCHÉ VETTORIALE E NON UN'IMMAGINE ──
// L'editor oggi mette il QR come PNG. Qui esce come **rettangoli veri**: si
// ricolora con un clic, si stampa a qualunque misura senza sgranare, e
// nell'esportazione SVG resta nitido. Un QR sgranato non è brutto: è un QR che
// il telefono non legge.
// ─────────────────────────────────────────────────────────────────────────────

import qrcode from "qrcode-generator";

/** Oltre, non è più un QR da volantino: è un archivio dentro un quadrato. */
export const MAX_QR_TESTO = 300;

/** La zona di silenzio dello standard è **4 moduli**. Sotto, gli scanner sbagliano. */
export const MARGINE_QR = 4;

export type CorrezioneQr = "L" | "M" | "Q" | "H";

export interface MatriceQr {
  /** Moduli per lato, zona di silenzio esclusa. */
  lato: number;
  /** `scuri[riga][colonna]`. */
  scuri: boolean[][];
}

/**
 * Il codice, come matrice di quadretti. La versione (`0`) è automatica: la
 * sceglie la libreria in base a quanto testo c'è.
 */
export const matriceQr = (testo: string, correzione: CorrezioneQr = "M"): MatriceQr => {
  const q = qrcode(0, correzione);
  q.addData(testo);
  q.make();
  const lato = q.getModuleCount();
  const scuri: boolean[][] = [];
  for (let r = 0; r < lato; r++) {
    const riga: boolean[] = [];
    for (let c = 0; c < lato; c++) riga.push(q.isDark(r, c));
    scuri.push(riga);
  }
  return { lato, scuri };
};

export interface CorsaQr {
  riga: number;
  colonna: number;
  /** Quanti moduli scuri consecutivi. */
  lunghezza: number;
}

/**
 * I moduli scuri, **uniti in orizzontale**. Un rettangolo per modulo darebbe
 * quasi il doppio degli oggetti per la stessa identica grafica — misurato il
 * 31/7 su `www.immaginia.com`: 310 moduli scuri, 166 rettangoli. Unire le corse
 * non cambia un pixel del risultato.
 */
export const corseScure = (m: MatriceQr): CorsaQr[] => {
  const corse: CorsaQr[] = [];
  for (let r = 0; r < m.lato; r++) {
    let inizio = -1;
    for (let c = 0; c <= m.lato; c++) {
      const scuro = c < m.lato && m.scuri[r][c];
      if (scuro && inizio < 0) inizio = c;
      if (!scuro && inizio >= 0) {
        corse.push({ riga: r, colonna: inizio, lunghezza: c - inizio });
        inizio = -1;
      }
    }
  }
  return corse;
};

// ── IL CONTROLLO CHE CONTA: SI LEGGE O NO ────────────────────────────────────
// Un QR con i colori sbagliati **non è un QR brutto, è un QR che non funziona**,
// e il difetto non dà nessun errore: il quadrato c'è, sta nel posto giusto, e il
// telefono non lo prende. Due regole, tutte e due dello standard:
//   1. scuro su chiaro — gli scanner cercano il contrasto in QUEL verso, e un
//      codice invertito lo leggono solo alcuni;
//   2. contrasto sufficiente — sotto 3:1 la fotocamera di un telefono in una
//      stanza normale non separa più i moduli dallo sfondo.

const canale = (v: number): number => {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

/** Luminanza relativa WCAG di `#rgb` / `#rrggbb` / `#rrggbbaa`. */
export const luminanza = (hex: string): number => {
  const h = hex.replace("#", "");
  const pieno = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6);
  const n = parseInt(pieno, 16);
  if (!Number.isFinite(n)) return 0;
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 0.2126 * canale(r) + 0.7152 * canale(g) + 0.0722 * canale(b);
};

export const contrasto = (a: string, b: string): number => {
  const la = luminanza(a);
  const lb = luminanza(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};

export const CONTRASTO_QR_MINIMO = 3;

/**
 * `null` se la coppia di colori va bene, altrimenti **il motivo scritto in
 * chiaro**: chi ha chiesto il QR deve poter correggere, non indovinare.
 */
export const motivoQrIllegibile = (
  coloreModuli: string,
  coloreSfondo: string,
): string | null => {
  if (luminanza(coloreModuli) >= luminanza(coloreSfondo)) {
    return `il QR sarebbe chiaro su scuro (${coloreModuli} su ${coloreSfondo}): gli scanner cercano il contrario, e molti telefoni non lo leggono`;
  }
  const c = contrasto(coloreModuli, coloreSfondo);
  if (c < CONTRASTO_QR_MINIMO) {
    return `contrasto ${c.toFixed(1)}:1 fra ${coloreModuli} e ${coloreSfondo}, sotto il minimo ${CONTRASTO_QR_MINIMO}:1 per essere letto da un telefono`;
  }
  return null;
};
