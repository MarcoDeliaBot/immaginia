// Catalogo famiglie tipografiche del pannello Testo/Font. Vive qui, non in
// editor/types.ts, perche serve SOLO a font-sidebar (caricata con import()
// differito) e al Brand Kit: importarlo dai tipi lo issava nel chunk contato
// editor-open.
//
// VOCE 37, TRANCHE 2: i NOMI vivono in `font-categorie.ts`, uno per riga di
// categoria — è da lì che si aggiungono famiglie (e si rilancia il generatore
// dei CSS). Qui restano la lista piatta derivata e la STORIA della curatela,
// che sono commenti e non pesano sul tetto d'apertura.
//
// La storia (l'ordine di arrivo conta come memoria della curatela):
// · il primo inventario di sistema + le famiglie self-host originarie;
// · #80 — famiglie editoriali/display open (OFL, self-host via fontsource);
// · #F1 (20/7, Marco): 42 famiglie Google free in più, self-hostate;
// · #F2 (22/7, Marco: "aggiungi un po' di font"): nuove famiglie OFL;
// · #F3, #F4, #F5 (23/7, Marco): +16 famiglie OFL a ondata, vedi
//   src/app/fonts-design.css e il diario;
// · TRANCHE 2 (voce 37): +157 famiglie curate per categorie — 312 in tutto,
//   con pesi limitati a 400/700 e subset culturali dove il peso lo permette.

import {
  DATI_FONT,
  listaFontDaDati,
} from "./font-categorie";

export const fonts: string[] = listaFontDaDati(DATI_FONT);
