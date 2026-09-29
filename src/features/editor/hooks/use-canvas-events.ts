import { fabric } from "fabric";
import { useEffect } from "react";

import { ensureAddedObjectId } from "@/features/editor/utils/object-id";
import { attachConnectorSync } from "@/features/editor/utils/connector-links";
import { ricomponiFrancobollo } from "@/features/editor/utils/editor-francobollo";
import { compensaAngoli } from "@/features/editor/utils/angoli-scaling";
// LETTERA 463-bis: la logica cornici vive in `cornici-leggero.ts` in forma
// pura (`cablaCornici`): tela, salvataggio, coda e caricatore entrano da
// fuori. Qui restano i quattro punti d'aggancio.
import { cablaCornici } from "@/features/editor/utils/cornici-leggero";
import { attachRetouchSync } from "@/features/editor/utils/editor-stamp";
import { attachSelezioneCad } from "@/features/editor/utils/editor-selezione-cad";
import { attachSfondoModifica } from "@/features/editor/utils/page-background";

interface UseCanvasEventsProps {
  save: () => void;
  canvas: fabric.Canvas | null;
  setSelectedObjects: (objects: fabric.Object[]) => void;
  clearSelectionCallback?: () => void;
};

export const useCanvasEvents = ({
  save,
  canvas,
  setSelectedObjects,
  clearSelectionCallback,
}: UseCanvasEventsProps) => {
  useEffect(() => {
    if (canvas) {
      // Una selezione multipla non deve contenere elementi bloccati:
      // trascinarla li sposterebbe ignorando il blocco. Il singolo elemento
      // bloccato resta selezionabile (per poterlo sbloccare).
      const sanitizeSelection = () => {
        const active = canvas.getActiveObject();
        if (active?.type === "activeSelection") {
          const objs = (active as fabric.ActiveSelection).getObjects();
          const unlocked = objs.filter((o) => !o.locked);
          if (unlocked.length !== objs.length) {
            canvas.discardActiveObject();
            if (unlocked.length === 1) {
              canvas.setActiveObject(unlocked[0]);
            } else if (unlocked.length > 1) {
              canvas.setActiveObject(
                new fabric.ActiveSelection(unlocked, { canvas }),
              );
            }
            canvas.requestRenderAll();
            return; // gli eventi di selezione rilanciati aggiornano lo stato
          }
        }
        setSelectedObjects(canvas.getActiveObjects());
      };

      // TABELLA (fix bug 23/7): una tabella è un GROUP di celle; le Textbox
      // dentro un gruppo non sono editabili. Doppio click/tap su una tabella →
      // la separa in celle VERE e apre subito in modifica la cella toccata.
      // Così funziona anche da mobile (dove Ctrl+Shift+G non esiste).
      const onDblClick = (event: fabric.IEvent) => {
        const target = event.target as any;
        if (!target || target.type !== "group" || target.name !== "table") return;
        const pointer = canvas.getPointer(event.e);
        (target as fabric.Group).toActiveSelection();
        canvas.discardActiveObject();
        const hit = canvas
          .getObjects()
          .filter((o) => o.type === "textbox")
          .find((o) => {
            o.setCoords();
            return (o as any).containsPoint?.(
              new fabric.Point(pointer.x, pointer.y),
            );
          }) as any;
        if (hit) {
          canvas.setActiveObject(hit);
          hit.enterEditing?.();
          hit.selectAll?.();
        }
        canvas.requestRenderAll();
        save();
      };

      const onObjectAdded = (event: fabric.IEvent) => {
        if (event.target) ensureAddedObjectId(canvas, event.target);
        cornici.suAggiunto(event);
        save();
      };
      const onObjectRemoved = () => save();
      // LETTERA 463-bis: tutta la logica cornici (guardia sincrona, smontaggio
      // che blocca gli agganci tardivi, bake/assorbi con la coda al posto del
      // `return` secco) sta in `cablaCornici` — qui restano i quattro punti.
      // La coda della catena di `object:modified`: ciò che resta quando i
      // rami cornici non prendono la mano. Stesso ordine di sempre.
      const continuaModificato = (event: fabric.IEvent) => {
        // FRANCOBOLLO (voce 311, incarico 239): il dentellato si ricompone a
        // fine gesto con le proporzioni legate al lato corto — durante il
        // gesto i denti si stirano e al rilascio tornano giusti (l'idioma
        // degli angoli). Salva da sé, per questo si esce.
        if (ricomponiFrancobollo(canvas, event.target)) {
          save();
          return;
        }
        // ANGOLI (incarico 11): a fine gesto Fabric ha la misura intatta e la
        // deformazione in scaleX/scaleY, quindi l’angolo tondo finisce «a
        // goccia». Qui si riscrivono rx/ry perché i raggi visivi tornino
        // uguali — la matematica sta tutta in `angoli-scaling.ts`. Con scala
        // uniforme torna `null` e qui non succede niente.
        const bers = event.target as fabric.Rect | undefined;
        if (bers && bers.type === "rect" && (bers.rx ?? 0) > 0) {
          const c = compensaAngoli(
            bers.rx ?? 0,
            bers.ry ?? 0,
            bers.scaleX ?? 1,
            bers.scaleY ?? 1,
          );
          if (c) {
            bers.set({ rx: c.rx, ry: c.ry });
            bers.dirty = true; // la cache del disegno non deve restare vecchia
            canvas.requestRenderAll();
          }
        }
        save();
      };
      // LETTERA 463-bis: tutta la logica cornici (guardia sincrona, smontaggio
      // che blocca gli agganci tardivi, bake/assorbi con la coda al posto del
      // `return` secco) sta in `cablaCornici` — qui restano i quattro punti.
      const cornici = cablaCornici(canvas, save, continuaModificato);
      const onObjectModified = (event: fabric.IEvent) => {
        if (cornici.suModificato(event)) return;
        continuaModificato(event);
      };
      const onSelectionCleared = () => {
        setSelectedObjects([]);
        clearSelectionCallback?.();
      };

      canvas.on("object:added", onObjectAdded);
      canvas.on("object:removed", onObjectRemoved);
      canvas.on("object:modified", onObjectModified);
      canvas.on("mouse:dblclick", onDblClick);
      canvas.on("selection:created", sanitizeSelection);
      canvas.on("selection:updated", sanitizeSelection);
      canvas.on("selection:cleared", onSelectionCleared);

      // DIAGRAMMI (25/7): i connettori seguono le caselle. Sta qui e non nel
      // pannello perché deve valere anche quando il pannello è chiuso — un
      // legame che si stacca appena cambi strumento non è un legame.
      const detachConnectors = attachConnectorSync(canvas);

      // CORNICI (26/7): doppio clic e la foto si sposta DENTRO col mouse. Sta
      // qui per la stessa ragione dei connettori — deve valere anche col
      // pannello chiuso, perché è il gesto, non un comando.
      // LETTERA 463-bis: l'aggancio parte solo se il progetto ha cornici, una
      // volta sola, e se il gancio si smonta prima che il modulo arrivi non
      // aggancia più (tutto dentro `cablaCornici`).
      cornici.avvia();

      // TIMBRO (26/7): il livello di ritocco segue la sua foto. Anche questo
      // deve valere col pannello chiuso — una foto si sposta molto più spesso
      // di quanto si ritocchi, e un ritocco rimasto indietro è un alone che
      // galleggia in mezzo al disegno.
      const detachRetouch = attachRetouchSync(canvas);

      // SELEZIONE CAD (31/7): il verso del trascinamento decide la regola —
      // verso destra prende solo ciò che è interamente dentro, verso sinistra
      // anche ciò che è sfiorato. Sta qui, come i tre di sopra, perché è il
      // GESTO: una regola di selezione che si stacca cambiando strumento non è
      // una regola.
      const detachSelezioneCad = attachSelezioneCad(canvas);

      // SFONDO IN MODIFICA (9/8): sbloccato per essere aggiustato, si richiude
      // da solo appena la selezione se ne va. Sta qui come i quattro di sopra,
      // e per la stessa ragione: e' il gesto. Se si chiudesse soltanto col
      // pulsante «Fatto», chi clicca altrove lascerebbe lo sfondo sbloccato —
      // cioe' di nuovo trascinabile per sbaglio, che e' il difetto da cui
      // siamo partiti.
      const detachSfondoModifica = attachSfondoModifica(canvas, save);

      return () => {
        detachConnectors();
        cornici.smonta();
        detachRetouch();
        detachSelezioneCad();
        detachSfondoModifica();
        canvas.off("object:added", onObjectAdded);
        canvas.off("object:removed", onObjectRemoved);
        canvas.off("object:modified", onObjectModified);
        canvas.off("mouse:dblclick", onDblClick);
        canvas.off("selection:created", sanitizeSelection);
        canvas.off("selection:updated", sanitizeSelection);
        canvas.off("selection:cleared", onSelectionCleared);
      };
    }

    return undefined;
  },
  [
    save,
    canvas,
    clearSelectionCallback,
    setSelectedObjects // No need for this, this is from setState
  ]);
};
