"use client";

import { useEffect, useRef, useState } from "react";
import { fabric } from "fabric";

import { StatoElaborazione } from "@/features/editor/components/stato-elaborazione";
import {
  avviaElaborazione,
  erroreElaborazione,
  fineElaborazione,
} from "@/features/editor/utils/editor-elaborazione";
import { enEditor } from "@/lib/i18n/en-editor";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// ⚠️ Da quando lo strato sa dire «completata» (voce 95) usa una chiave che vive
// nel pezzo `en-editor`, non nel dizionario base. Dentro l'editor la
// registrazione c'è già; qui no, e senza questa riga la conferma comparirebbe
// come chiave grezza — che è il modo peggiore di mostrare uno stato nuovo.
registraDizionarioExtra(enEditor);

// ─────────────────────────────────────────────────────────────────────────────
// L'ATTESA SULL'IMMAGINE, GUARDATA DAVVERO (7/8, voce 55)
//
// ── PERCHÉ SERVE UNA PAGINA APPOSTA ──
// Le operazioni vere durano secondi e pretendono modelli da centinaia di
// megabyte: una prova che aspetta un vero «rimuovi sfondo» sarebbe lenta,
// fragile e dipendente dalla rete. Ma «i test unitari passano» non dice niente
// su ciò che conta — che sull'immagine si veda qualcosa. È la regola di
// CLAUDE.md pagata tre volte col timbro clone.
//
// Qui c'è un canvas vero con un rettangolo vero, e i tre stati si accendono a
// comando. Si guarda **il DOM che l'utente vedrebbe**: lo strato, la banda che
// scorre, il messaggio, e il «Riprova» dell'errore.
//
// ⚠️ Rende solo in sviluppo (`NEXT_PUBLIC_E2E`), come le altre `/dev/*`: in
// produzione questa pagina non esiste.
// ─────────────────────────────────────────────────────────────────────────────
export default function ElaborazionePreview() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [canvas, setCanvas] = useState<fabric.Canvas | null>(null);
  const [oggetto, setOggetto] = useState<fabric.Object | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const c = new fabric.Canvas(ref.current, { width: 600, height: 400 });
    const rect = new fabric.Rect({
      left: 150,
      top: 100,
      width: 300,
      height: 200,
      fill: "#7C3AED",
    });
    c.add(rect);
    c.setActiveObject(rect);
    c.requestRenderAll();
    setCanvas(c);
    setOggetto(rect);
    return () => {
      c.dispose();
    };
  }, []);

  if (process.env.NEXT_PUBLIC_E2E !== "true" && process.env.NODE_ENV !== "development") {
    return null;
  }

  return (
    <div className="p-6">
      <h1 className="mb-4 text-[20px] font-semibold">Stato di elaborazione — anteprima</h1>
      <div className="mb-4 flex gap-2">
        <button
          type="button"
          data-testid="prova-avvia"
          onClick={() => avviaElaborazione(canvas, oggetto, "elab.sfondo")}
          className="rounded-lg border px-3 py-2 text-[14px]"
        >
          Avvia
        </button>
        <button
          type="button"
          data-testid="prova-errore"
          onClick={() => erroreElaborazione(canvas, "Non è riuscito", () => {})}
          className="rounded-lg border px-3 py-2 text-[14px]"
        >
          Errore
        </button>
        <button
          type="button"
          data-testid="prova-fine"
          onClick={() => fineElaborazione(canvas)}
          className="rounded-lg border px-3 py-2 text-[14px]"
        >
          Fine
        </button>
      </div>
      <div className="relative inline-block border" data-testid="prova-tela">
        <canvas ref={ref} />
        <StatoElaborazione canvas={canvas} />
      </div>
    </div>
  );
}
