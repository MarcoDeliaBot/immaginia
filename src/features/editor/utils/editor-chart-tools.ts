import { fabric } from "fabric";

import { comeGrafico } from "@/features/editor/utils/chart-object";
import type {
  ChartData,
  ChartLabels,
  ChartOptions,
  ChartType,
} from "@/features/editor/utils/charts";

// ---------------------------------------------------------------------------
// MODIFICARE UN GRAFICO GIA' SUL FOGLIO (#139, seconda tranche).
//
// ── PERCHE' STA FUORI DA use-editor.ts ──
// L'hook ha un tetto di righe bloccante (`scripts/check-quality-budgets.mjs`) e
// la regola di casa è che una funzione nuova paghi il suo posto invece di far
// alzare il tetto. Qui entrano due righe di montaggio, come per le forme, il
// collage e i pixel.
//
// ── LE TRE COSE CHE QUESTO FILE DEVE FARE BENE ──
// 1. UN SOLO PASSO DI ANNULLA. Fabric emette `object:removed` e `object:added`
//    separati, e ognuno dei due salva: senza `skipSave` una modifica sarebbe
//    DUE passi di cronologia, e il primo Annulla riporterebbe a un foglio con
//    il grafico sparito — uno stato che l'utente non ha mai creato.
// 2. IL GRAFICO NON SI SPOSTA E NON CAMBIA MISURA. Si ricostruisce da zero (è
//    l'unico modo di restare un gruppo di forme vere invece di un'immagine),
//    quindi posa e ingombro vanno riportati a mano: centro, angolo, specchi,
//    trasparenza. La scala si ricava dalla LARGHEZZA a schermo, non copiando
//    `scaleX`: il nuovo disegno può avere una geometria naturale diversa —
//    una torta è quadrata, una linea no — e copiare la scala lo farebbe
//    crescere o rimpicciolire a ogni modifica.
// 3. L'IDENTITA' RESTA. `objectId` è ciò a cui puntano il layer dei comandi,
//    le animazioni e il pannello Livelli: un grafico che cambia identità a
//    ogni modifica perde il movimento che qualcuno gli aveva dato, in
//    silenzio.
// ---------------------------------------------------------------------------

export interface ChartEditDeps {
  canvas: fabric.Canvas;
  skipSave: { current: boolean };
  save: (skip?: boolean) => void;
}

/** Che cosa si vuole che il grafico selezionato diventi. */
export interface ChartUpdate {
  type: ChartType;
  data: ChartData;
  options: ChartOptions;
  labels?: ChartLabels;
  /** Descrizione per chi non vede il disegno. Stringa vuota = nessuna. */
  altText?: string;
}

// Proprietà che appartengono all'OGGETTO sul foglio e non al disegno: si
// trasferiscono al gruppo nuovo perché altrimenti sparirebbero senza che
// nessun errore lo dica.
// ⚠️ `objectId` NON è in questo elenco: si rimette DOPO, e il perché sta nel
// commento della transazione più in basso.
const DA_EREDITARE = [
  "label",
  "altText",
  "locked",
  "showInExport",
  "anim",
  "linkData",
  "linkPageId",
] as const;

export const createChartEditTools = ({
  canvas,
  skipSave,
  save,
}: ChartEditDeps) => ({
  /**
   * Ricostruisce il grafico selezionato con dati/aspetto nuovi.
   *
   * Torna `false` — senza toccare niente — se non c'è un grafico selezionato o
   * se la combinazione richiesta non è disegnabile (per esempio una torta con
   * due colonne). Il pannello mostra l'errore: qui non si tira a indovinare
   * una versione «quasi giusta», che sarebbe un grafico falso.
   */
  updateChart: async (aggiornamento: ChartUpdate): Promise<boolean> => {
    const vecchio = canvas.getActiveObject();
    const grafico = comeGrafico(vecchio);
    if (!vecchio || !grafico) return false;

    const { buildChart } = await import("@/features/editor/utils/chart-render");
    const nuovo = buildChart(
      aggiornamento.type,
      aggiornamento.data,
      aggiornamento.labels,
      aggiornamento.options,
    );
    if (!nuovo) return false;

    // ⚠️ La posa si legge PRIMA di togliere il vecchio: `remove` azzera
    // `canvas` sull'oggetto e `getCenterPoint` su un oggetto staccato risponde
    // con coordinate di un mondo che non c'è più.
    const centro = vecchio.getCenterPoint();
    const larghezza = (vecchio.width ?? 0) * (vecchio.scaleX ?? 1);
    const indice = canvas.getObjects().indexOf(vecchio);

    for (const chiave of DA_EREDITARE) {
      const valore = (vecchio as unknown as Record<string, unknown>)[chiave];
      if (valore !== undefined) {
        (nuovo as unknown as Record<string, unknown>)[chiave] = valore;
      }
    }
    // Il testo accessibile arriva dal pannello e vince su quello ereditato:
    // svuotare il campo deve poter TOGLIERE la descrizione, non lasciarla lì.
    if (aggiornamento.altText !== undefined) {
      (nuovo as unknown as Record<string, unknown>).altText =
        aggiornamento.altText.trim() || undefined;
    }

    if (larghezza > 0) nuovo.scaleToWidth(larghezza);
    nuovo.set({
      angle: vecchio.angle ?? 0,
      flipX: vecchio.flipX ?? false,
      flipY: vecchio.flipY ?? false,
      opacity: vecchio.opacity ?? 1,
    });
    nuovo.setPositionByOrigin(centro, "center", "center");
    nuovo.setCoords();

    // ── ⚠️ SI METTE PRIMA E SI TOGLIE DOPO, E L'ORDINE E' TUTTO ────────────
    // Togliere per primo l'oggetto ATTIVO fa sparare a Fabric un
    // `selection:cleared` (`_onObjectRemoved`, fabric.js: «removing active
    // object should fire selection:cleared events»). Quell'evento arriva fino
    // a `onClearSelection` nell'editor, che richiude ogni pannello legato alla
    // selezione — cioè QUESTO: il pannello si sarebbe chiuso da solo a ogni
    // modifica, e chi ne fa due di fila avrebbe dovuto riaprirlo ogni volta.
    // Mettendo prima il nuovo e spostandogli la selezione, il vecchio quando
    // esce non è più l'attivo e non fa scattare niente.
    //
    // Il prezzo, e va pagato nell'ordine giusto: per un istante i due grafici
    // coesistono, quindi `ensureAddedObjectId` vede l'identità del vecchio
    // ancora in uso e ne inventa una nuova. Si rimette la vecchia subito dopo,
    // e il PUNTO ESATTO in cui rimetterla è spiegato più sotto.
    const identita = (vecchio as unknown as Record<string, unknown>).objectId;
    const precedente = skipSave.current;
    skipSave.current = true;
    try {
      // Stesso posto nella pila dei livelli: un grafico che risale in cima a
      // ogni modifica coprirebbe quello che gli stava sopra.
      if (indice >= 0) canvas.insertAt(nuovo, indice, false);
      else canvas.add(nuovo);
      // ⚠️ L'IDENTITA' SI RIMETTE QUI, PRIMA DI `setActiveObject`, E NON DOPO.
      // `setActiveObject` fa scattare `selection:updated`, e chi ascolta quel
      // momento — il pannello di modifica — riconosce «di quale grafico sto
      // parlando» dall'`objectId`. Rimettendola dopo, in quell'istante
      // l'oggetto porta ancora l'id provvisorio inventato da
      // `ensureAddedObjectId`: il pannello legge un'identità che non conosce,
      // crede di essere passato a un ALTRO grafico e RICARICA il campo dei
      // dati dal foglio — buttando via quello che la persona stava scrivendo.
      // È esattamente il difetto che la guardia del pannello esisteva per
      // impedire (accendere la legenda dopo aver scritto tre righe se le
      // portava via), e la guardia c'era: era questo ordine a disarmarla.
      // Fra questa riga e `remove(vecchio)` nessun `object:added` può
      // scattare, quindi il doppione non lo vede nessuno.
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
