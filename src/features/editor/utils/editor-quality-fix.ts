// ─────────────────────────────────────────────────────────────────────────────
// APPLICARE LE CORREZIONI AL FOGLIO (29/7 — voce 1 della coda autonoma).
//
// La regola sta in `features/quality/design-fix.ts`, che è puro e non sa niente
// di Fabric. Qui c'è solo il braccio: legge gli oggetti del canvas, chiede quali
// numeri cambiare, li cambia.
//
// ── PERCHÉ NON DENTRO `buildEditor` ──
// Due ragioni, entrambe già pagate in questo progetto. La prima è il budget:
// `use-editor.ts` è a **2245 righe su un tetto di 2245**, e la risposta prevista
// è estrarre, non alzare il tetto. La seconda è più importante: l'oggetto
// `editor` viene **ricostruito** a ogni cambio di cronologia, quindi qualunque
// cosa dichiarata dentro `buildEditor` si azzera al primo `save()` — è il
// difetto che il timbro clone ha pagato con tre consegne (26/7). Qui non c'è
// stato da conservare, ma la funzione sta fuori per non invitare nessuno a
// metterlo.
//
// ── UN SOLO PASSO DI ANNULLA ──
// Si applica tutto e si salva **una volta**. Con un `save()` per oggetto,
// annullare una correzione da nove elementi vorrebbe dire premere Ctrl+Z nove
// volte: e chi non si fida di un pulsante «correggi» deve poter tornare indietro
// con un gesto solo, altrimenti non lo premerà una seconda volta.
//
// ── E SI CHIUDE LA SELEZIONE PRIMA ──
// Un oggetto dentro una selezione attiva ha le coordinate relative al gruppo:
// scrivere `left` mentre è selezionato lo sposta di una quantità sbagliata.
// `discardActiveObject()` prima di toccare qualsiasi cosa.
// ─────────────────────────────────────────────────────────────────────────────
import type { Editor } from "@/features/editor/types";
import {
  contaPerMotivo,
  correzioniDisegno,
} from "@/features/quality/design-fix";
import type { TranslationKey } from "@/lib/i18n";

export interface EsitoCorrezione {
  /** Quanti elementi sono rientrati nel foglio. */
  margini: number;
  /** Quante immagini sono tornate alla loro misura vera. */
  risoluzione: number;
  /** Quanti sono fuori e non ci stanno: si dicono, non si fingono risolti. */
  nonRisolvibili: number;
  /** `margini + risoluzione`: comodo per decidere se mostrare un messaggio. */
  totale: number;
}

const VUOTO: EsitoCorrezione = {
  margini: 0,
  risoluzione: 0,
  nonRisolvibili: 0,
  totale: 0,
};

/**
 * Corregge ciò che è correggibile senza decidere al posto di chi disegna.
 *
 * Non lancia: se non c'è un foglio o non c'è niente da fare torna zeri, e chi
 * chiama mostra «non c'era niente da correggere» — che è un esito, non un
 * errore.
 */
export const correggiFoglio = (editor: Editor | undefined): EsitoCorrezione => {
  if (!editor) return VUOTO;
  const ws = editor.getWorkspace();
  const larghezza = Number(ws?.width) || 0;
  const altezza = Number(ws?.height) || 0;
  if (!larghezza || !altezza) return VUOTO;

  const oggetti = editor.canvas.getObjects();
  // La funzione pura torna indici DENTRO QUESTO elenco: si passa tutto senza
  // filtrare, così gli indici restano allineati. Gli oggetti di servizio e lo
  // sfondo a pagina piena li salta lei, con le stesse regole dell'audit.
  const { correzioni, nonRisolvibili } = correzioniDisegno(
    oggetti as unknown as Record<string, unknown>[],
    { larghezza, altezza },
  );
  if (!correzioni.length) return { ...VUOTO, nonRisolvibili };

  editor.canvas.discardActiveObject();
  for (const c of correzioni) {
    const oggetto = oggetti[c.indice];
    if (!oggetto) continue;
    oggetto.set({
      left: c.left,
      top: c.top,
      scaleX: c.scaleX,
      scaleY: c.scaleY,
    });
    // Senza `setCoords` il riquadro di selezione resta dove era: l'oggetto si
    // vede spostato e si afferra ancora nel punto vecchio.
    oggetto.setCoords();
  }
  editor.canvas.requestRenderAll();
  // ── UN SOLO PASSO DI ANNULLA, con l'evento che la cronologia GIA' ascolta ──
  // `Editor` non espone `save()`: gli altri strumenti lo ricevono come
  // parametro da `buildEditor`, e la tavolozza dei comandi ha in mano solo
  // `editor`. La via che esiste gia' e' l'evento: `useCanvasEvents` chiama
  // `save()` su `object:modified`. Si emette UNA volta, dopo aver applicato
  // tutto — non una per oggetto, altrimenti annullare una correzione da nove
  // elementi vorrebbe dire premere Ctrl+Z nove volte.
  //
  // Senza target di proposito: il gestore passa `event.target` a
  // `bakeFrameResize`, che con `undefined` torna `false` e lascia fare il
  // salvataggio normale. Passare un oggetto qualunque significherebbe far
  // credere alla logica delle cornici che si sta ridimensionando una cornice.
  editor.canvas.fire("object:modified", {});

  const conti = contaPerMotivo(correzioni);
  return {
    margini: conti.margine,
    risoluzione: conti.risoluzione,
    nonRisolvibili,
    totale: conti.margine + conti.risoluzione,
  };
};

/**
 * Il messaggio da mostrare, costruito dai numeri.
 *
 * Sta qui e non nel componente perché è la parte che si può provare: un
 * messaggio che dice «2 elementi» quando ne ha spostati tre è un difetto, e non
 * lo trova nessun typecheck.
 */
export const messaggioCorrezione = (
  esito: EsitoCorrezione,
  t: (chiave: TranslationKey, valori?: Record<string, string | number>) => string,
): string => {
  if (!esito.totale) {
    return esito.nonRisolvibili
      ? t("quality.fix.tooBig", { n: esito.nonRisolvibili })
      : t("quality.fix.none");
  }
  const pezzi: string[] = [];
  if (esito.margini) pezzi.push(t("quality.fix.margins", { n: esito.margini }));
  if (esito.risoluzione) pezzi.push(t("quality.fix.sharp", { n: esito.risoluzione }));
  const fatto = pezzi.join(" · ");
  return esito.nonRisolvibili
    ? `${fatto} · ${t("quality.fix.tooBig", { n: esito.nonRisolvibili })}`
    : fatto;
};
