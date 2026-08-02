// ─────────────────────────────────────────────────────────────────────────────
// BARCODE — IL REGISTRO DELLE SAGOME (2/8). Ventinove, originali.
//
// ── DUE FAMIGLIE TECNICHE, E PERCHÉ NON UNA ──
// · **profilo** — una funzione da x ad altezza. Esatta, senza campionamento,
//   verificabile con una prova unitaria. Ci stanno onde, montagne, archi:
//   tutto ciò che ha **un solo bordo** sopra le barre.
// · **silhouette** — un tracciato chiuso. Serve per cuore, gatto, bottiglia:
//   forme che hanno buchi, rientranze e più tratti nella stessa colonna, e che
//   una funzione «altezza» non saprebbe descrivere.
//
// Le silhouette prendono **la stessa strada del logo caricato dall'utente**:
// tracciato → griglia di copertura → segmenti. Non è pigrizia, è la scelta che
// evita due renderer: il giorno in cui la sagoma personalizzata avrà un difetto,
// si correggerà in un posto solo e lo erediteranno anche le ventuno predefinite.
//
// ── I TRACCIATI SONO SCRITTI QUI, A MANO ──
// Nessuno è stato preso da un sito, da una libreria di icone o da un altro
// prodotto: sono geometrie semplici scritte per questo file, in un riquadro
// 100×100 con la y verso il basso. Semplici per scelta — una sagoma dettagliata
// su un barcode diventa un pettine, perché la risoluzione orizzontale è il
// numero di barre e non di più.
//
// Modulo puro. Chi disegna una silhouette la rasterizza altrove.
// ─────────────────────────────────────────────────────────────────────────────

import type { TranslationKey } from "@/lib/i18n";

import type { CategoriaSagoma, FamigliaSagoma } from "./tipi";

export interface Sagoma {
  id: string;
  /** Chiave i18n dell'etichetta: tipizzata, così una chiave assente non compila. */
  labelKey: TranslationKey;
  categoria: CategoriaSagoma;
  famiglia: FamigliaSagoma;
  /** Solo per `envelope`: x normalizzata 0..1 → altezza 0..1. */
  altezzaA?: (u: number) => number;
  /** Solo per `silhouette`: tracciato in un riquadro 0 0 100 100. */
  path?: string;
  /** Intensità di partenza, quando la forma rende meglio a un valore suo. */
  intensitaPredefinita?: number;
}

const TAU = Math.PI * 2;
/** Riporta un valore fra 0.05 e 1: una barra di altezza zero non esiste. */
const alt = (v: number): number => (v < 0.05 ? 0.05 : v > 1 ? 1 : v);

// ── PROFILI (8) ──────────────────────────────────────────────────────────────
const PROFILI: Sagoma[] = [
  {
    id: "onda",
    labelKey: "bc.shape.onda",
    categoria: "geometric",
    famiglia: "envelope",
    altezzaA: (u) => alt(0.62 + 0.3 * Math.sin(u * TAU)),
  },
  {
    id: "zigzag",
    labelKey: "bc.shape.zigzag",
    categoria: "geometric",
    famiglia: "envelope",
    // Triangolare: quattro denti. `Math.abs` di una sega, non una sinusoide —
    // uno zig-zag arrotondato non si legge come zig-zag.
    altezzaA: (u) => alt(0.45 + 0.45 * (1 - Math.abs(((u * 4) % 1) * 2 - 1))),
  },
  {
    id: "arco",
    labelKey: "bc.shape.arco",
    categoria: "geometric",
    famiglia: "envelope",
    altezzaA: (u) => alt(0.35 + 0.6 * Math.sin(u * Math.PI)),
  },
  {
    id: "cupola",
    labelKey: "bc.shape.cupola",
    categoria: "geometric",
    famiglia: "envelope",
    // Semicerchio vero: più "pieno" dell'arco sinusoidale ai lati.
    altezzaA: (u) => alt(0.3 + 0.68 * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2))),
  },
  {
    id: "montagna",
    labelKey: "bc.shape.montagna",
    categoria: "landscape",
    famiglia: "envelope",
    // Due cime di altezza diversa: una sola sarebbe un triangolo, e due uguali
    // sembrerebbero un errore di simmetria.
    altezzaA: (u) =>
      alt(
        0.25 +
          0.72 * Math.exp(-(((u - 0.34) / 0.17) ** 2)) +
          0.5 * Math.exp(-(((u - 0.68) / 0.13) ** 2)),
      ),
  },
  {
    id: "colline",
    labelKey: "bc.shape.colline",
    categoria: "landscape",
    famiglia: "envelope",
    altezzaA: (u) => alt(0.5 + 0.22 * Math.sin(u * TAU * 1.5) + 0.14 * Math.sin(u * TAU * 3.5)),
  },
  {
    id: "skyline",
    labelKey: "bc.shape.skyline",
    categoria: "landscape",
    famiglia: "envelope",
    // A gradini, deterministica: niente `Math.random`, o la stessa
    // configurazione darebbe due disegni diversi.
    altezzaA: (u) => {
      const palazzi = [0.55, 0.85, 0.4, 0.72, 0.95, 0.5, 0.66, 0.38];
      const i = Math.min(palazzi.length - 1, Math.floor(u * palazzi.length));
      return alt(palazzi[i]);
    },
  },
  {
    id: "onde-marine",
    labelKey: "bc.shape.ondeMarine",
    categoria: "landscape",
    famiglia: "envelope",
    altezzaA: (u) => alt(0.55 + 0.18 * Math.sin(u * TAU * 2.5) + 0.1 * Math.sin(u * TAU * 5 + 1)),
  },
];

// ── SILHOUETTE (21) ──────────────────────────────────────────────────────────
// Riquadro 0 0 100 100, y verso il basso. Tracciati chiusi.
const SILHOUETTE: Sagoma[] = [
  {
    id: "cerchio",
    labelKey: "bc.shape.cerchio",
    categoria: "geometric",
    famiglia: "silhouette",
    path: "M50 4 A46 46 0 1 1 49.9 4 Z",
  },
  {
    id: "cuore",
    labelKey: "bc.shape.cuore",
    categoria: "geometric",
    famiglia: "silhouette",
    path: "M50 92 C18 68 4 48 4 32 C4 16 16 6 29 6 C39 6 46 12 50 20 C54 12 61 6 71 6 C84 6 96 16 96 32 C96 48 82 68 50 92 Z",
  },
  {
    id: "stella",
    labelKey: "bc.shape.stella",
    categoria: "geometric",
    famiglia: "silhouette",
    path: "M50 3 L62 37 L98 37 L69 58 L80 93 L50 72 L20 93 L31 58 L2 37 L38 37 Z",
  },
  {
    id: "diamante",
    labelKey: "bc.shape.diamante",
    categoria: "geometric",
    famiglia: "silhouette",
    path: "M50 4 L96 40 L50 96 L4 40 Z",
  },
  {
    id: "albero",
    labelKey: "bc.shape.albero",
    categoria: "nature",
    famiglia: "silhouette",
    path: "M50 4 L74 34 L62 34 L82 62 L68 62 L88 92 L56 92 L56 100 L44 100 L44 92 L12 92 L32 62 L18 62 L38 34 L26 34 Z",
  },
  {
    id: "foglia",
    labelKey: "bc.shape.foglia",
    categoria: "nature",
    famiglia: "silhouette",
    path: "M50 2 C82 18 94 46 88 72 C82 96 58 100 44 92 C22 80 10 50 20 26 C28 10 38 6 50 2 Z",
  },
  {
    id: "nuvola",
    labelKey: "bc.shape.nuvola",
    categoria: "nature",
    famiglia: "silhouette",
    path: "M26 84 C10 84 2 72 2 62 C2 50 12 40 24 40 C28 22 44 10 60 12 C76 14 88 28 88 44 C96 48 100 58 98 68 C96 78 88 84 78 84 Z",
  },
  {
    id: "sole",
    labelKey: "bc.shape.sole",
    categoria: "nature",
    famiglia: "silhouette",
    path: "M50 20 A30 30 0 1 1 49.9 20 Z M46 0 L54 0 L54 12 L46 12 Z M46 88 L54 88 L54 100 L46 100 Z M0 46 L12 46 L12 54 L0 54 Z M88 46 L100 46 L100 54 L88 54 Z M14 8 L22 14 L15 23 L8 16 Z M78 8 L92 16 L85 23 L78 14 Z M14 92 L8 84 L15 77 L22 86 Z M86 92 L78 86 L85 77 L92 84 Z",
  },
  {
    id: "gatto",
    labelKey: "bc.shape.gatto",
    categoria: "animal",
    famiglia: "silhouette",
    path: "M22 34 L14 6 L38 20 C44 18 56 18 62 20 L86 6 L78 34 C88 46 88 66 78 78 C66 92 34 92 22 78 C12 66 12 46 22 34 Z",
  },
  {
    id: "cane",
    labelKey: "bc.shape.cane",
    categoria: "animal",
    famiglia: "silhouette",
    path: "M28 18 C18 18 12 30 14 46 L14 70 C14 84 26 92 40 92 L62 92 C76 92 86 82 86 68 L86 40 C88 24 80 16 70 18 L64 30 C58 26 42 26 36 30 Z",
  },
  {
    id: "cavallo",
    labelKey: "bc.shape.cavallo",
    categoria: "animal",
    famiglia: "silhouette",
    path: "M30 8 L38 26 C52 24 66 32 72 46 L88 58 L88 92 L74 92 L74 66 L58 60 L52 92 L38 92 L42 58 C28 52 20 38 22 24 Z",
  },
  {
    id: "balena",
    labelKey: "bc.shape.balena",
    categoria: "animal",
    famiglia: "silhouette",
    path: "M8 56 C8 34 30 20 54 22 C74 24 88 38 90 54 L100 34 L100 84 L88 66 C80 80 62 88 46 86 C24 84 8 74 8 56 Z",
  },
  {
    id: "zampa",
    labelKey: "bc.shape.zampa",
    categoria: "animal",
    famiglia: "silhouette",
    path: "M50 44 C68 44 82 56 82 70 C82 84 68 92 50 92 C32 92 18 84 18 70 C18 56 32 44 50 44 Z M22 12 A11 14 0 1 1 21.9 12 Z M50 4 A11 14 0 1 1 49.9 4 Z M78 12 A11 14 0 1 1 77.9 12 Z",
  },
  {
    id: "bottiglia",
    labelKey: "bc.shape.bottiglia",
    categoria: "object",
    famiglia: "silhouette",
    path: "M42 2 L58 2 L58 22 C58 32 70 38 70 52 L70 96 L30 96 L30 52 C30 38 42 32 42 22 Z",
  },
  {
    id: "tazza",
    labelKey: "bc.shape.tazza",
    categoria: "object",
    famiglia: "silhouette",
    path: "M14 26 L70 26 L70 40 C84 40 92 48 92 58 C92 70 82 78 70 76 L68 84 C66 92 58 96 50 96 L34 96 C24 96 16 88 16 78 Z M70 38 L70 66 C78 66 82 62 82 58 C82 52 78 38 70 38 Z",
  },
  {
    id: "automobile",
    labelKey: "bc.shape.automobile",
    categoria: "object",
    famiglia: "silhouette",
    path: "M6 66 L10 48 C12 40 18 36 26 36 L34 22 C36 16 42 14 48 14 L66 14 C74 14 80 18 84 26 L90 38 C96 40 98 46 98 54 L98 74 L82 74 C82 84 74 90 66 90 C58 90 50 84 50 74 L38 74 C38 84 30 90 22 90 C14 90 8 84 8 74 Z",
  },
  {
    id: "casa",
    labelKey: "bc.shape.casa",
    categoria: "object",
    famiglia: "silhouette",
    path: "M50 4 L96 44 L84 44 L84 96 L58 96 L58 66 L42 66 L42 96 L16 96 L16 44 L4 44 Z",
  },
  {
    id: "chitarra",
    labelKey: "bc.shape.chitarra",
    categoria: "object",
    famiglia: "silhouette",
    path: "M46 0 L54 0 L54 34 C68 36 76 46 76 58 C76 70 68 78 62 84 C56 92 44 92 38 84 C32 78 24 70 24 58 C24 46 32 36 46 34 Z",
  },
  {
    id: "gelato",
    labelKey: "bc.shape.gelato",
    categoria: "food",
    famiglia: "silhouette",
    path: "M50 2 C64 2 74 12 74 24 C82 26 86 34 84 42 L16 42 C14 34 18 26 26 24 C26 12 36 2 50 2 Z M18 48 L82 48 L54 96 L46 96 Z",
  },
  {
    id: "pizza",
    labelKey: "bc.shape.pizza",
    categoria: "food",
    famiglia: "silhouette",
    path: "M50 2 L96 92 C66 102 34 102 4 92 Z",
  },
  {
    id: "ananas",
    labelKey: "bc.shape.ananas",
    categoria: "food",
    famiglia: "silhouette",
    path: "M50 0 L58 14 L68 6 L66 22 L80 20 L70 30 C82 38 86 54 84 68 C82 86 68 98 50 98 C32 98 18 86 16 68 C14 54 18 38 30 30 L20 20 L34 22 L32 6 L42 14 Z",
  },
];

export const SAGOME: Sagoma[] = [...PROFILI, ...SILHOUETTE];

export const sagomaPerId = (id: string | undefined): Sagoma | undefined =>
  SAGOME.find((s) => s.id === id);

export const sagomePerCategoria = (
  categoria: CategoriaSagoma | "all",
): Sagoma[] =>
  categoria === "all" ? SAGOME : SAGOME.filter((s) => s.categoria === categoria);

/** Le categorie che hanno almeno una sagoma: l'elenco non si scrive a mano. */
export const CATEGORIE_CON_SAGOME: CategoriaSagoma[] = [
  ...new Set(SAGOME.map((s) => s.categoria)),
];
