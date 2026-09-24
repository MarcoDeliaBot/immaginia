// ─────────────────────────────────────────────────────────────────────────────
// L'ORDINE DELLA COLONNA ELEMENTI (voce 299, tranche 1 — incarico 202).
//
// Marco (7/9, P5): «mi piaceva tantissimo l'ordine che aveva dato alla
// colonna... potevamo rubare tantissimo o tutto» (parlando di automo.ai).
// Automo.ai è sorgente chiusa: qui si copia l'ORDINE, non il contenuto.
//
// ── L'ORDINE È UN DATO ──
// La home a righe di `shape-sidebar.tsx` legge questa lista e basta: le prime
// sette voci sono nell'ordine dettato da Marco (forme → cornici → tabelle →
// icone → stelle e poligoni → frecce → nuvole), dopo di che le altre come
// stavano le card — nessuna categoria orfana. La prova unitaria legge lo
// stesso file: scambiare due delle sette arrossisce, senza aprire il browser.
//
// ── CAMPI ──
// · `vediTutto`: dove porta il pulsante «Vedi tutto» — una vista di Elementi
//   (`VistaElementi`) o uno strumento (`frames`, `qr`). È lo stesso gesto che
//   faceva la card `cat-card-*` di oggi: le prove che entrano dalle card non
//   cambiano.
// · `catCard`: il data-testid che il pulsante «Vedi tutto» porta — quello
//   delle card esistenti dove esistevano (`cat-card-shapes`, `cat-card-frames`
//   …), nuovo per le voci che prima non avevano una card (`cat-card-stelle`,
//   `cat-card-nuvole`).
// · `scorrimentoA`: solo per le stelle — la vista `shapes` si apre e la pagina
//   scorre al gruppo `shapes-cat-stelle-poligoni` (è un gruppo dentro Forme,
//   non una vista: la mappa `SOTTOCATEGORIE` lo dice e resta com'è).
// · `ricerca`: solo per le nuvole — «Vedi tutto» lancia la ricerca «nuvola»
//   (i sinonimi mandano su iconify, 130 icone caricate pigre: da home non
//   parte nulla finché qualcuno non chiede le nuvole).
// ─────────────────────────────────────────────────────────────────────────────

import type { TranslationKey } from "@/lib/i18n/chiavi";

// Verde vero (lettera 461-bis, punto 1): le etichette del dato sono chiavi del
// pezzo en-editor e nessun file di prodotto importa questo modulo (lo leggono
// le sole prove) — il pezzo lo registra qui, a solo effetto, come fa
// planner-calendar-settings.tsx.
import "@/lib/i18n/en-editor";

import type { VistaElementi } from "./sottocategorie-elementi";

/** Dove porta «Vedi tutto»: una vista di Elementi o uno strumento. */
export type DestinazioneVediTutto = VistaElementi | "frames" | "qr";

export interface VoceOrdineElementi {
  id: string;
  etichetta: TranslationKey;
  testid: `riga-elementi-${string}`;
  vediTutto: DestinazioneVediTutto;
  catCard: string;
  scorrimentoA?: string;
  ricerca?: string;
}

export const ORDINE_ELEMENTI: readonly VoceOrdineElementi[] = [
  { id: "forme", etichetta: "shapes.cat.shapes", testid: "riga-elementi-forme", vediTutto: "shapes", catCard: "cat-card-shapes" },
  { id: "cornici", etichetta: "elements.cat.frames", testid: "riga-elementi-cornici", vediTutto: "frames", catCard: "cat-card-frames" },
  { id: "tabelle", etichetta: "shapes.cat.tables", testid: "riga-elementi-tabelle", vediTutto: "tables", catCard: "cat-card-tables" },
  { id: "icone", etichetta: "shapes.cat.icons", testid: "riga-elementi-icone", vediTutto: "icons", catCard: "cat-card-icons" },
  {
    id: "stelle",
    etichetta: "shapes.gruppo.stelle-poligoni",
    testid: "riga-elementi-stelle",
    vediTutto: "shapes",
    catCard: "cat-card-stelle",
    scorrimentoA: "shapes-cat-stelle-poligoni",
  },
  { id: "frecce", etichetta: "shapes.cat.arrows", testid: "riga-elementi-frecce", vediTutto: "lines", catCard: "cat-card-lines" },
  { id: "nuvole", etichetta: "elements.nuvole", testid: "riga-elementi-nuvole", vediTutto: "icons", catCard: "cat-card-nuvole", ricerca: "nuvola" },
  // D1 — dopo le sette di Marco, le altre nell'ordine di oggi: nessuna
  // categoria orfana (le nove viste di SOTTOCATEGORIE più frames/collage/qr).
  { id: "bottoni", etichetta: "shapes.cat.buttons", testid: "riga-elementi-bottoni", vediTutto: "buttons", catCard: "cat-card-buttons" },
  { id: "decori", etichetta: "shapes.cat.decor", testid: "riga-elementi-decori", vediTutto: "decor", catCard: "cat-card-decor" },
  { id: "adesivi", etichetta: "elements.cat.stickers", testid: "riga-elementi-adesivi", vediTutto: "stickers", catCard: "cat-card-stickers" },
  { id: "emoji", etichetta: "elements.cat.emoji", testid: "riga-elementi-emoji", vediTutto: "emoji", catCard: "cat-card-emoji" },
  { id: "grafici", etichetta: "shapes.cat.charts", testid: "riga-elementi-grafici", vediTutto: "charts", catCard: "cat-card-charts" },
  { id: "numeri", etichetta: "shapes.cat.numbers", testid: "riga-elementi-numeri", vediTutto: "numbers", catCard: "cat-card-numbers" },
  { id: "collage", etichetta: "collage.title", testid: "riga-elementi-collage", vediTutto: "frames", catCard: "cat-card-collage" },
  { id: "qr", etichetta: "rail.qr", testid: "riga-elementi-qr", vediTutto: "qr", catCard: "cat-card-qr" },
];
