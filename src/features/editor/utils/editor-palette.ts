// ─────────────────────────────────────────────────────────────────────────────
// RICOLORARE IL DISEGNO — la parte che tocca Fabric (27/7, voce C5).
//
// Le regole — riconoscere lo stesso colore scritto in quattro modi, ordinare
// per uso, abbinare vecchia e nuova tavolozza — stanno in `palette-swap.ts`,
// pure e con quindici test. Qui c'è il giro sul canvas.
//
// ── SI LAVORA SUL JSON, NON SUGLI OGGETTI VIVI ──
// Si serializza la pagina, si sostituisce nel testo, si ricarica. Toccare gli
// oggetti uno per uno sarebbe più diretto ma lascerebbe il disegno **a metà**
// se qualcosa andasse storto nel mezzo: venti forme ricolorate e quindici no,
// senza un modo pulito di tornare indietro. Così, o cambia tutto o non cambia
// niente.
//
// ── E UN SOLO ANNULLA ──
// Ricolorare un disegno tocca decine di oggetti. Se ognuno fosse un passo,
// tornare indietro vorrebbe dire premere Ctrl+Z quaranta volte — e nessuno lo
// fa: si chiude il progetto senza salvare, perdendo anche il resto.
// ─────────────────────────────────────────────────────────────────────────────
import type { fabric } from "fabric";

import { JSON_KEYS } from "@/features/editor/serialization-keys";
import {
  applyPalette,
  extractPalette,
  matchPalette,
  type ColorUse,
} from "@/features/editor/utils/palette-swap";

export const createPaletteTools = ({
  canvas,
  save,
  loadJson,
}: {
  canvas: fabric.Canvas;
  save: (skip?: boolean) => void;
  loadJson: (json: string) => void;
}) => {
  const alberoCorrente = () => canvas.toJSON(JSON_KEYS) as unknown;

  return {
    /** I colori del disegno, dal più usato al meno usato. */
    getDesignPalette: (): ColorUse[] => extractPalette(alberoCorrente()),

    /**
     * Ricolora tutto il disegno con la tavolozza indicata.
     *
     * Torna quante sostituzioni ha fatto: zero significa che nessuno dei colori
     * del disegno era fra quelli mappati, e il pannello deve poterlo dire invece
     * di lasciare l'utente davanti a un disegno immutato e nessuna spiegazione.
     */
    applyDesignPalette: (nuova: readonly string[]): number => {
      const albero = alberoCorrente() as Record<string, unknown>;
      const mappa = matchPalette(extractPalette(albero), nuova);
      const fatte = applyPalette(albero, mappa);
      if (!fatte) return 0;
      // Un solo caricamento, quindi un solo passo di annulla.
      loadJson(JSON.stringify(albero));
      save();
      return fatte;
    },

    /** Ricolora sostituendo un colore preciso: la modifica fine, dopo quella grossa. */
    replaceDesignColor: (vecchio: string, nuovo: string): number => {
      const albero = alberoCorrente() as Record<string, unknown>;
      const fatte = applyPalette(albero, { [vecchio]: nuovo });
      if (!fatte) return 0;
      loadJson(JSON.stringify(albero));
      save();
      return fatte;
    },
  };
};
