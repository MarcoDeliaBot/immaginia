// ─────────────────────────────────────────────────────────────────────────────
// COLLAGE: riempire le celle e scambiarle — estratti da use-editor (26/7).
//
// Erano nati dentro il hook e l'hanno fatto crescere di 75 righe: il budget
// l'ha segnalato subito ed è finito qui. È esattamente il lavoro che un tetto
// deve provocare, invece di essere alzato.
//
// Ricevono canvas e save in modo esplicito: si leggono senza avere in testa
// tremila righe di contesto.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

export const createFrameFillTools = ({
  canvas,
  save,
}: {
  canvas: fabric.Canvas;
  save: (skip?: boolean) => void;
}) => {
  // ── COLLAGE: riempimento in un colpo solo (26/7) ──
  // Riempire otto celle una per una, ogni volta selezionando e cercando il
  // file, è il momento in cui si smette di usare un collage. Qui si scelgono
  // le foto tutte insieme e vanno nelle celle vuote in ordine, dall'alto a
  // sinistra: è l'ordine in cui uno le ha scelte.
  const fillEmptyFrames = (urls: string[]): number => {
    const empty = canvas
      .getObjects()
      .filter(
        (object) =>
          (object as { isFrame?: boolean }).isFrame === true &&
          !(object as { frameImageSrc?: string }).frameImageSrc,
      )
      // Ordine di lettura: prima la riga, poi la colonna. Con una tolleranza
      // di 8px, altrimenti due celle sulla stessa riga ma disallineate di un
      // pixel finirebbero in righe diverse.
      .sort((a, b) => {
        const ay = a.top ?? 0;
        const by = b.top ?? 0;
        if (Math.abs(ay - by) > 8) return ay - by;
        return (a.left ?? 0) - (b.left ?? 0);
      });
    if (!empty.length) return 0;

    const count = Math.min(empty.length, urls.length);
    // Si salva quando l'ULTIMA immagine ha finito di caricare, non quando
    // parte l'ultima richiesta: i caricamenti non finiscono nell'ordine in cui
    // cominciano, e un contatore è l'unico modo per saperlo davvero. Con
    // `index === count - 1` una foto grande in coda sarebbe stata salvata
    // prima di esistere, e sarebbe sparita al ricaricamento.
    let done = 0;
    const finish = () => {
      done += 1;
      canvas.requestRenderAll();
      if (done === count) save();
    };
    for (let index = 0; index < count; index++) {
      const frame = empty[index];
      const url = urls[index];
      fabric.util.loadImage(
        url,
        (img: HTMLImageElement | null) => {
          // Anche un fallimento conta: se una foto è illeggibile, le altre
          // devono comunque essere salvate invece di restare in sospeso.
          if (!img || !img.width) {
            finish();
            return;
          }
          const pw = frame.width ?? 1;
          const ph = frame.height ?? 1;
          const scale = Math.max(pw / img.width, ph / img.height);
          frame.set({
            fill: new fabric.Pattern({
              source: img,
              repeat: "no-repeat",
              patternTransform: [
                scale,
                0,
                0,
                scale,
                (pw - img.width * scale) / 2,
                (ph - img.height * scale) / 2,
              ],
            }) as unknown as string,
            dirty: true,
          });
          (frame as unknown as { frameImageSrc: string }).frameImageSrc = url;
          // Un solo salvataggio per tutte: altrimenti otto foto diventano otto
          // passi di annulla.
          finish();
        },
        null,
        "anonymous",
      );
    }
    return count;
  };
  /** Scambia le immagini di due cornici: è il «trascina fra celle». */
  const swapFrameImages = (a: fabric.Object, b: fabric.Object): boolean => {
    const srcA = (a as { frameImageSrc?: string }).frameImageSrc;
    const srcB = (b as { frameImageSrc?: string }).frameImageSrc;
    const fillA = a.fill;
    a.set({ fill: b.fill as string, dirty: true });
    b.set({ fill: fillA as string, dirty: true });
    (a as unknown as { frameImageSrc?: string }).frameImageSrc = srcB;
    (b as unknown as { frameImageSrc?: string }).frameImageSrc = srcA;
    canvas.requestRenderAll();
    save();
    return true;
  };

  return { fillEmptyFrames, swapFrameImages };
};
