import { fabric } from "fabric";

import type { TabellaV1 } from "@/features/editor/tables-modello";
import { comeTabella } from "@/features/editor/utils/table-object";

// ---------------------------------------------------------------------------
// LA TABELLA SI METTE E SI CAMBIA (voce 154, terza tranche).
//
// ── PERCHE' STA FUORI DA use-editor.ts ──
// L'hook ha un tetto di righe bloccante (`scripts/check-quality-budgets.mjs`) e
// era a QUATTRO righe dal tetto. La regola di casa è che una funzione nuova
// paghi il suo posto invece di far alzare il limite: qui dentro sono scesi
// anche l'inserimento, che prima stava nell'hook, e il bilancio è in attivo.
//
// ── LE TRE COSE CHE QUESTO FILE DEVE FARE BENE ──
// Sono le stesse di `editor-chart-tools.ts`, e non per pigrizia: sono le tre
// cose che un oggetto RICOSTRUITO da un modello deve sempre rispettare.
// 1. UN SOLO PASSO DI ANNULLA. Fabric emette `object:removed` e `object:added`
//    separati, e ognuno dei due salva: senza `skipSave` una modifica sarebbe
//    DUE passi di cronologia, e il primo Annulla riporterebbe a un foglio con
//    la tabella sparita — uno stato che l'utente non ha mai creato.
// 2. LA TABELLA NON SI SPOSTA. Si ricostruisce da zero (è l'unico modo di
//    restare un gruppo di forme vere invece di un'immagine), quindi posa e
//    ingombro vanno riportati a mano.
//    ⚠️ MA LA MISURA NO, E QUI E' DIVERSO DAI GRAFICI. Aggiungere una colonna
//    DEVE allargare la tabella: rimetterla alla larghezza di prima
//    schiaccerebbe tutte le colonne per far entrare la nuova, che è l'opposto
//    di quello che ha chiesto chi ha premuto il pulsante. Si conserva la
//    SCALA — quanto è ingrandita — non la larghezza sullo schermo.
// 3. L'IDENTITA' RESTA. `objectId` è ciò a cui puntano il layer dei comandi,
//    le animazioni e il pannello Livelli: una tabella che cambia identità a
//    ogni modifica perde il movimento che qualcuno le aveva dato, in silenzio.
// ---------------------------------------------------------------------------

export interface TableToolsDeps {
  canvas: fabric.Canvas;
  skipSave: { current: boolean };
  save: (skip?: boolean) => void;
  getWorkspace: () => fabric.Object | undefined;
  addToCanvas: (object: fabric.Object) => void;
}

// Proprietà che appartengono all'OGGETTO sul foglio e non al disegno: si
// trasferiscono al gruppo nuovo perché altrimenti sparirebbero senza che
// nessun errore lo dica. ⚠️ `objectId` NON è in questo elenco: si rimette
// DOPO, e il perché sta nel commento della transazione più in basso.
const DA_EREDITARE = [
  "label",
  "locked",
  "showInExport",
  "anim",
  "linkData",
  "linkPageId",
] as const;

export const createTableTools = ({
  canvas,
  skipSave,
  save,
  getWorkspace,
  addToCanvas,
}: TableToolsDeps) => ({
  /**
   * Una tabella nuova sul foglio. L'import è DIFFERITO: il disegno delle
   * tabelle non entra nel pacchetto di apertura dell'editor di chi non le usa.
   */
  addTable: (rows: number, cols: number) => {
    const r = Math.min(Math.max(rows, 1), 12);
    const c = Math.min(Math.max(cols, 1), 8);
    void import("@/features/editor/utils/table-render").then(
      ({ nuovaTabellaDaInserire, renderTabella }) => {
        const group = renderTabella(nuovaTabellaDaInserire(c, r));
        const ws = getWorkspace();
        group.scaleToWidth((ws?.width ?? 800) * 0.75);
        addToCanvas(group);
      },
    );
  },

  /**
   * Ridisegna la tabella selezionata da un modello nuovo.
   *
   * Torna `false` — senza toccare niente — se non c'è una tabella selezionata.
   * Il pannello lo usa per dire «seleziona una tabella» invece di far finta.
   */
  updateTable: async (tabella: TabellaV1): Promise<boolean> => {
    const vecchio = canvas.getActiveObject();
    if (!vecchio || !comeTabella(vecchio)) return false;

    const { renderTabella } = await import("@/features/editor/utils/table-render");
    const nuovo = renderTabella(tabella);

    // ⚠️ La posa si legge PRIMA di togliere il vecchio: `remove` azzera
    // `canvas` sull'oggetto e `getCenterPoint` su un oggetto staccato risponde
    // con coordinate di un mondo che non c'è più.
    const centro = vecchio.getCenterPoint();
    const scala = vecchio.scaleX ?? 1;
    const indice = canvas.getObjects().indexOf(vecchio);

    for (const chiave of DA_EREDITARE) {
      const valore = (vecchio as unknown as Record<string, unknown>)[chiave];
      if (valore !== undefined) {
        (nuovo as unknown as Record<string, unknown>)[chiave] = valore;
      }
    }

    nuovo.set({
      scaleX: scala,
      scaleY: scala,
      angle: vecchio.angle ?? 0,
      flipX: vecchio.flipX ?? false,
      flipY: vecchio.flipY ?? false,
      opacity: vecchio.opacity ?? 1,
    });
    nuovo.setPositionByOrigin(centro, "center", "center");
    nuovo.setCoords();

    // ── ⚠️ SI METTE PRIMA E SI TOGLIE DOPO, E L'ORDINE E' TUTTO ────────────
    // Togliere per primo l'oggetto ATTIVO fa sparare a Fabric un
    // `selection:cleared`, che arriva fino a `onClearSelection` nell'editor e
    // richiude ogni pannello legato alla selezione — cioè quello delle
    // tabelle: si sarebbe chiuso da solo a ogni modifica, e chi ne fa due di
    // fila avrebbe dovuto riaprirlo ogni volta. È lo stesso difetto già
    // pagato dai grafici, con la stessa cura.
    const identita = (vecchio as unknown as Record<string, unknown>).objectId;
    const precedente = skipSave.current;
    skipSave.current = true;
    try {
      if (indice >= 0) canvas.insertAt(nuovo, indice, false);
      else canvas.add(nuovo);
      // L'identità si rimette QUI, prima di `setActiveObject`: chi ascolta
      // `selection:updated` — il pannello — riconosce «di quale tabella sto
      // parlando» dall'`objectId`, e leggendo quella provvisoria inventata da
      // `ensureAddedObjectId` crederebbe di essere passato a un'ALTRA tabella,
      // ricaricando i campi e buttando via quello che si stava scrivendo.
      if (typeof identita === "string") {
        (nuovo as unknown as Record<string, unknown>).objectId = identita;
      }
      canvas.setActiveObject(nuovo);
      canvas.remove(vecchio);
      canvas.requestRenderAll();
    } finally {
      skipSave.current = precedente;
    }
    save();
    return true;
  },
});
