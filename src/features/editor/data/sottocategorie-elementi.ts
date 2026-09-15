// ─────────────────────────────────────────────────────────────────────────────
// LA MAPPA VISTA → SOTTOCATEGORIE DEL PANNELLO ELEMENTI (voce 144-B).
//
// ── PERCHÉ UNA MAPPA E NON CONDIZIONI SPARSE ──
// Per anni «chi sta in che vista» è stato deciso da ternari sparsi nel render:
// il difetto 144-B nasce lì — un componente fuori da ogni condizione compareva
// in coda a Forme, Frecce e altre viste dove non c'entrava niente. Chi l'apparte-
// nenza la dichiara come DATO, la prova la legge dalla stessa sorgente: aggiungere
// una sottocategoria senza dirlo alla mappa diventa impossibile, e una che finisce
// nella vista sbagliata si vede nel confronto, non in un screenshot.
//
// ── CONTRATTO ──
// · Una vista senza sottocategorie ammesse NON mostra nessun componente di
//   sottocategoria (non una griglia vuota, non il componente di un altro).
// · `testid` è il gancio stabile della prova: presenza/assenza si misura qui.
// · I DATI delle sottocategorie (i cataloghi) stanno nei loro moduli: qui non
//   c'è nemmeno un'icona — chi cambia un catalogo non tocca questa mappa.
// ─────────────────────────────────────────────────────────────────────────────

/** Le viste del pannello Elementi (la home è l'assenza di vista). */
export type VistaElementi =
  | "shapes"
  | "buttons"
  | "lines"
  | "icons"
  | "decor"
  | "stickers"
  | "charts"
  | "tables"
  | "numbers"
  | "emoji";

export interface SottocategoriaElementi {
  /** Nome stabile della sottocategoria (dati di navigazione, non etichette). */
  id: string;
  /** Il gancio della prova: il data-testid del contenitore reso. */
  testid: string;
}

export const SOTTOCATEGORIE: Record<
  VistaElementi,
  readonly SottocategoriaElementi[]
> = {
  shapes: [{ id: "forme", testid: "shapes-section" }],
  buttons: [{ id: "pulsanti", testid: "buttons-section" }],
  // Linee e frecce vivono nella stessa vista (fusione del 19/7): DUE
  // sottocategorie, non una — ed è qui, in nero, che lo si dice.
  lines: [
    { id: "frecce", testid: "arrows-section" },
    { id: "linee", testid: "lines-section" },
  ],
  icons: [
    { id: "locale", testid: "icons-section" },
    { id: "iconify", testid: "iconify-section" },
  ],
  decor: [{ id: "decors", testid: "decor-section" }],
  stickers: [{ id: "adesivi", testid: "stickers-section" }],
  charts: [{ id: "grafici", testid: "charts-section" }],
  tables: [{ id: "tabelle", testid: "tables-section" }],
  numbers: [{ id: "statistiche", testid: "stats-section" }],
  // voce 246-t2: gli emoji come sticker (censimento app, bucket 1)
  emoji: [{ id: "emoji", testid: "emoji-section" }],
};

/** Le sottocategorie ammesse a una vista: mai undefined, mai lista muta. */
export const ammesseIn = (
  vista: VistaElementi,
): readonly SottocategoriaElementi[] => SOTTOCATEGORIE[vista] ?? [];

/** La sottocategoria può stare in quella vista? Il domande della render. */
export const vistaHa = (vista: VistaElementi | null, id: string): boolean =>
  vista !== null && ammesseIn(vista).some((s) => s.id === id);

/** I testid che una vista deve mostrare: la prova li confronta col DOM. */
export const testidDi = (vista: VistaElementi): string[] =>
  ammesseIn(vista).map((s) => s.testid);
