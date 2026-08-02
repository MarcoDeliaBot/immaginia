// ─────────────────────────────────────────────────────────────────────────────
// DAL FORMATO INTERMEDIO AL FOGLIO (2/8, voce 5).
//
// Le regole stanno in `diagramma-da-testo.ts`, pure e provabili; la geometria in
// `diagram-layout.ts`, pura dal 26/7. Qui c'è **solo** la parte che tocca
// Fabric: creare le caselle, collegarle e metterle dove il calcolo dice.
//
// ── PERCHÉ NON PASSA DALL'OGGETTO `editor` ──
// Non per gusto: `use-editor.ts` è a **2245 righe su un tetto di 2245**
// (`check-quality-budgets.mjs`), quindi una riga in più là dentro fa fallire la
// consegna. E c'è già un precedente identico: il pulsante «Collega» del pannello
// lavora su `canvas` e non su `editor`. Il salvataggio non si perde — `canvas.add`
// scatena `object:added`, che `use-canvas-events` lega a `save()`: il diagramma
// entra nella cronologia e si annulla con Ctrl+Z come qualsiasi altra cosa.
//
// ── LA DISPOSIZIONE È **SOLO** SUL NUOVO, E QUESTO È UN CONFINE ──
// `autoLayoutDiagram` esiste e riordina *tutte* le caselle del foglio: giusto
// per il pulsante «Sistema il diagramma», sbagliato qui. Chi ha già un diagramma
// a mano e ne genera un altro accanto si vedrebbe **spostare il primo**, senza
// averlo chiesto e senza che nulla lo annunci. Quindi si chiama `layoutDiagram`
// direttamente sui nodi nuovi: quello che c'era resta dov'era.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import {
  createConnector,
  setConnectorLabel,
} from "@/features/editor/utils/connector-links";
import { DIAGRAM_SHAPES, type ConnectorStyle } from "@/features/editor/utils/connectors";
import {
  layoutDiagram,
  type LayoutEdge,
  type LayoutNode,
} from "@/features/editor/utils/diagram-layout";
import {
  misuraNodo,
  type SchemaDiagramma,
} from "@/features/editor/utils/diagramma-da-testo";
import {
  ensureEditorObjectId,
  getEditorObjectId,
} from "@/features/editor/utils/object-id";

const RIEMPIMENTO = "#EEF2FF";
const CONTORNO = "#1A1533";
/** 15px: sopra la soglia del progetto per il testo di lettura (CLAUDE.md). */
const CORPO_TESTO = 15;

interface OpzioniCostruzione {
  canvas: fabric.Canvas;
  schema: SchemaDiagramma;
  style?: ConnectorStyle;
  arrow?: boolean;
  color?: string;
}

export interface EsitoCostruzione {
  /** Caselle create davvero. */
  caselle: number;
  /** Frecce create davvero: `createConnector` può rifiutarne una. */
  frecce: number;
}

/** L'angolo in alto a sinistra del foglio, se c'è; altrimenti un punto sensato. */
const originePagina = (canvas: fabric.Canvas): { x: number; y: number } => {
  const clip = canvas.getObjects().find((object) => object.name === "clip");
  if (!clip) return { x: 120, y: 120 };
  const rect = clip.getBoundingRect(true, true);
  // Un margine dal bordo: un diagramma incollato allo spigolo sembra tagliato.
  return { x: rect.left + 60, y: rect.top + 60 };
};

/**
 * Costruisce le caselle e le frecce sul foglio.
 *
 * Restituisce quante ne sono nate **davvero**, non quante erano richieste: se
 * `createConnector` rifiuta una freccia, chi legge il numero deve vedere il
 * rifiuto. Un conteggio preso dalla richiesta invece che dal risultato è il
 * modo più elegante di mentire.
 */
export const costruisciDiagramma = ({
  canvas,
  schema,
  style = "spezzato",
  arrow = true,
  color = CONTORNO,
}: OpzioniCostruzione): EsitoCostruzione => {
  const nodiLayout: LayoutNode[] = schema.nodi.map((nodo) => ({
    id: nodo.id,
    ...misuraNodo(nodo),
  }));
  const archiLayout: LayoutEdge[] = schema.archi.map((arco) => ({
    from: arco.da,
    to: arco.a,
  }));

  const origine = originePagina(canvas);
  const posizionati = layoutDiagram(nodiLayout, archiLayout, {
    originX: origine.x,
    originY: origine.y,
  });
  const perId = new Map(posizionati.map((voce) => [voce.id, voce]));

  // Gli id già in uso sul foglio: `ensureEditorObjectId` non deve inventarne uno
  // che collide con una casella disegnata a mano.
  const usati = new Set(
    canvas
      .getObjects()
      .map((object) => getEditorObjectId(object))
      .filter((id): id is string => !!id),
  );

  const oggettoPerNodo = new Map<string, fabric.Object>();

  for (const nodo of schema.nodi) {
    const posto = perId.get(nodo.id);
    if (!posto) continue;
    const forma =
      DIAGRAM_SHAPES.find((shape) => shape.id === nodo.tipo) ?? DIAGRAM_SHAPES[0];

    // Il tracciato è disegnato nella misura del catalogo: si scala fino alla
    // misura calcolata, così una casella con tre parole e una con una frase
    // hanno lo stesso bordo e lo stesso spessore apparente.
    const sagoma = new fabric.Path(forma.d, {
      fill: RIEMPIMENTO,
      stroke: CONTORNO,
      strokeWidth: 2,
      scaleX: posto.width / forma.w,
      scaleY: posto.height / forma.h,
      // Lo spessore non cresce con la scala: due caselle di misura diversa con
      // bordi di spessore diverso si leggono come due stili diversi.
      strokeUniform: true,
    });

    const testo = new fabric.Textbox(nodo.testo, {
      width: posto.width - 24,
      fontSize: CORPO_TESTO,
      fontFamily: "Inter",
      fill: CONTORNO,
      textAlign: "center",
      // ⚠️ `styles: {}` è obbligatorio, non decorativo: senza, il Textbox
      // rientra rotto dal JSON del progetto (CLAUDE.md, gotcha Fabric).
      styles: {},
    });
    // Verticalmente al centro della casella: `height` di un Textbox lo decide
    // Fabric dopo aver mandato a capo, quindi si legge **dopo** averlo creato.
    testo.set({
      left: 12,
      top: Math.max(6, (posto.height - (testo.height ?? CORPO_TESTO)) / 2),
    });

    const gruppo = new fabric.Group([sagoma, testo], {
      left: posto.left,
      top: posto.top,
      // `name: "diagram"` è ciò che rende la casella una casella: è il filtro
      // di `autoLayoutDiagram` e la distingue da un rettangolo qualsiasi.
      name: "diagram",
    });
    ensureEditorObjectId(gruppo, usati);
    const id = getEditorObjectId(gruppo);
    if (id) usati.add(id);
    canvas.add(gruppo);
    oggettoPerNodo.set(nodo.id, gruppo);
  }

  let frecce = 0;
  for (const arco of schema.archi) {
    const da = oggettoPerNodo.get(arco.da);
    const a = oggettoPerNodo.get(arco.a);
    if (!da || !a) continue;
    const creati = createConnector({ canvas, from: da, to: a, style, arrow, color });
    if (!creati.length) continue;
    frecce += 1;
    if (arco.etichetta) {
      const legame = (creati[0] as unknown as { connector?: { id: string } }).connector;
      if (legame?.id) setConnectorLabel(canvas, legame.id, arco.etichetta);
    }
  }

  canvas.requestRenderAll();
  return { caselle: oggettoPerNodo.size, frecce };
};
