// ─────────────────────────────────────────────────────────────────────────────
// CAMBIO FORMATO — scala uniforme (#47) + riflusso intelligente (voce 152).
// L'undicesimo distacco da use-editor.ts (stessa lezione del decimo, 197:
// il tetto scende con il file, si estrae un concetto intero, non si spostano
// righe).
//
// Il nucleo PURO che decide dove va ogni cosa è utils/riflusso-formato.ts;
// qui c'è solo la traduzione della tela fabric nel suo linguaggio e la
// riapplicazione della geometria che torna. Se il risultato non passa le
// verifiche (sovrapposizioni, fuori formato) si ripiega sul ridimensionamento
// uniforme DI SEMPRE: il progetto non si rompe mai, e lo scarto si DICE
// negli avvisi, non si nasconde.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import { isTextType } from "@/features/editor/utils";
import { isGuide } from "@/features/editor/utils/grid-guides";
import { trovaSfondoPagina } from "@/features/editor/utils/page-background";
import {
  dentroIlFormato,
  nessunaSovrapposizione,
  rifluisci,
  type Formato,
  type OggettoTela,
  type TipoOggetto,
} from "@/features/editor/utils/riflusso-formato";

interface Dipendenze {
  canvas: fabric.Canvas;
  getWorkspace: () => fabric.Object | undefined;
  autoZoom: () => void;
  save: () => void;
}

export const creaCambioFormato = ({
  canvas,
  getWorkspace,
  autoZoom,
  save,
}: Dipendenze) => {
  // ── il ridimensionamento magico della 47, TALE QUALI: è anche il ripiego
  // del riflusso, quindi una sola verità per entrambi ──
  const scalaTuttoUniforme = (value: { width: number; height: number }) => {
    const ws = getWorkspace();
    if (!ws) return;
    const old = {
      w: ws.width ?? 1,
      h: ws.height ?? 1,
      l: ws.left ?? 0,
      t: ws.top ?? 0,
    };
    const sx = value.width / old.w;
    const sy = value.height / old.h;
    const s = Math.min(sx, sy); // gli elementi scalano uniformi, mai deformati

    ws.set({ width: value.width, height: value.height });

    canvas.getObjects().forEach((o) => {
      if (o === ws || isGuide(o)) return;
      o.set({
        left: old.l + ((o.left ?? 0) - old.l) * sx,
        top: old.t + ((o.top ?? 0) - old.t) * sy,
        scaleX: (o.scaleX ?? 1) * s,
        scaleY: (o.scaleY ?? 1) * s,
      });
      o.setCoords();
    });

    autoZoom();
    canvas.requestRenderAll();
    save();
  };

  const cambiaFormatoRiflussando = async (
    value: { width: number; height: number },
  ): Promise<readonly string[]> => {
    const ws = getWorkspace();
    if (!ws) return [];
    const da: Formato = { larghezza: ws.width ?? 0, altezza: ws.height ?? 0 };
    const a: Formato = { larghezza: value.width, altezza: value.height };
    if (da.larghezza <= 0 || da.altezza <= 0) return [];
    if (da.larghezza === a.larghezza && da.altezza === a.altezza) return [];

    // il foglio è centrato sul canvas: gli oggetti parlano coordinate TELA,
    // il riflusso coordinate DI PAGINA. Si converte all'andata e al ritorno.
    const origine = { x: ws.left ?? 0, y: ws.top ?? 0 };

    // ciò che si riflussa: tutto ciò che vive sul foglio, tranne le guide e
    // il ritaglio. Lo sfondo di pagina resta dentro: scala come le forme,
    // che è ciò che uno sfondo fa (riempie il formato nuovo).
    const sfondo = trovaSfondoPagina(canvas);
    const mappabili = canvas
      .getObjects()
      .filter((o) => o !== ws && !isGuide(o) && o.name !== "clip");
    if (mappabili.length === 0) {
      scalaTuttoUniforme(value);
      return [];
    }

    // la gerarchia dei testi si LEGGE dalla dimensione effettiva: il più
    // grande è il titolo, il secondo il sottotitolo, tutti gli altri corpo.
    const effettiva = (o: fabric.Object) =>
      ((o as fabric.Textbox).fontSize ?? 0) * (o.scaleY ?? 1);
    const ruolo = new Map<fabric.Object, TipoOggetto>();
    mappabili
      .filter((o) => isTextType(o.type))
      .sort((x, y) => effettiva(y) - effettiva(x))
      .forEach((o, i) =>
        ruolo.set(o, i === 0 ? "titolo" : i === 1 ? "sottotitolo" : "corpo"),
      );
    mappabili.forEach((o) => {
      if (ruolo.has(o)) return;
      ruolo.set(o, o.type === "image" && o !== sfondo ? "immagine" : "forma");
    });

    const tela: OggettoTela[] = mappabili.map((o, i) => {
      const eTesto = isTextType(o.type);
      const t = o as fabric.Textbox;
      return {
        id: String(i),
        tipo: ruolo.get(o)!,
        x: (o.left ?? 0) - origine.x,
        y: (o.top ?? 0) - origine.y,
        larghezza: Math.max(1, (o.width ?? 1) * (o.scaleX ?? 1)),
        altezza: Math.max(1, (o.height ?? 1) * (o.scaleY ?? 1)),
        testo: eTesto ? (t.text ?? "") : undefined,
        dimensioneFont: eTesto ? (t.fontSize ?? 16) * (o.scaleY ?? 1) : undefined,
      };
    });

    const esito = rifluisci(tela, da, a);
    const valido =
      nessunaSovrapposizione(esito.oggetti) && dentroIlFormato(esito.oggetti, a);
    if (!valido) {
      scalaTuttoUniforme(value);
      return [
        ...esito.avvisi,
        "il riflusso non ha trovato una disposizione valida: ridimensionamento uniforme, il contenuto può tagliarsi come prima",
      ];
    }

    ws.set({ width: value.width, height: value.height });
    esito.oggetti.forEach((nuovo, i) => {
      const o = mappabili[i]!;
      const prima = tela[i]!;
      if (
        nuovo.x === prima.x &&
        nuovo.y === prima.y &&
        nuovo.larghezza === prima.larghezza &&
        nuovo.altezza === prima.altezza &&
        nuovo.dimensioneFont === prima.dimensioneFont
      )
        return;
      o.set({ left: origine.x + nuovo.x, top: origine.y + nuovo.y });
      // la larghezza si addenta al bersaglio; per i TESTO l'altezza riscorre
      // dal reflow (le righe si rimestano, le lettere non si stirano), per
      // immagini e forme si scala
      const scalaX = o.scaleX ?? 1;
      const larghezzaAdesso = (o.width ?? 1) * scalaX;
      if (larghezzaAdesso > 1)
        o.set({ scaleX: (scalaX * nuovo.larghezza) / larghezzaAdesso });
      const scalaY = o.scaleY ?? 1;
      if (nuovo.dimensioneFont !== undefined) {
        if (scalaY > 0)
          (o as fabric.Textbox).set({ fontSize: nuovo.dimensioneFont / scalaY });
      } else {
        const altezzaAdesso = (o.height ?? 1) * scalaY;
        if (altezzaAdesso > 1)
          o.set({ scaleY: (scalaY * nuovo.altezza) / altezzaAdesso });
      }
      o.setCoords();
    });
    autoZoom();
    canvas.requestRenderAll();
    save();
    return esito.avvisi;
  };

  return { scalaTuttoUniforme, cambiaFormatoRiflussando };
};
