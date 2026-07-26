// ─────────────────────────────────────────────────────────────────────────────
// COMPOSIZIONI QR: la cartolina e il distintivo (estratti da use-editor, 26/7).
//
// Erano novantanove righe di geometria — riquadri, margini, etichette in
// maiuscolo, angoli arrotondati — dentro il hook. Geometria di disegno, non
// logica dell'editor: il posto giusto è un file suo.
//
// Sono uscite per pagare l'ingresso di due funzioni nuove (le maschere sui
// livelli e la creazione in blocco): il tetto di `use-editor.ts` esiste
// esattamente per provocare questo scambio invece di essere alzato.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

export const createQrCompositionTools = ({
  addToCanvas,
}: {
  addToCanvas: (object: fabric.Object) => void;
}) => ({
    addQrComposition: (opts: {
      qrDataUrl: string;
      style: "card" | "badge";
      label: string;
    }) => {
      fabric.Image.fromURL(
        opts.qrDataUrl,
        (qrImg) => {
          const parts: fabric.Object[] = [];
          const label = (opts.label || "SCAN ME").toUpperCase();
          if (opts.style === "card") {
            // carta nera arrotondata, riquadro bianco col QR, etichetta sotto
            const W = 480;
            const H = 600;
            const B = 18;
            parts.push(
              new fabric.Rect({
                left: 0,
                top: 0,
                width: W,
                height: H,
                rx: 36,
                ry: 36,
                fill: "#0B0B0F",
              }),
            );
            parts.push(
              new fabric.Rect({
                left: B,
                top: B,
                width: W - B * 2,
                height: W - B * 2,
                rx: 24,
                ry: 24,
                fill: "#ffffff",
              }),
            );
            qrImg.scaleToWidth(W - B * 2 - 24);
            qrImg.set({ left: B + 12, top: B + 12 });
            parts.push(qrImg);
            parts.push(
              new fabric.Textbox(label, {
                left: 0,
                top: W + 34,
                width: W,
                fontSize: 62,
                fontFamily: "Montserrat",
                fontWeight: 900,
                fill: "#ffffff",
                textAlign: "center",
                editable: true,
              }),
            );
          } else {
            // badge nero: QR chiaro su fondo scuro + freccina + etichetta
            const W = 480;
            const H = 640;
            parts.push(
              new fabric.Rect({
                left: 0,
                top: 0,
                width: W,
                height: H,
                rx: 40,
                ry: 40,
                fill: "#0B0B0F",
              }),
            );
            qrImg.scaleToWidth(W - 72);
            qrImg.set({ left: 36, top: 36 });
            parts.push(qrImg);
            parts.push(
              new fabric.Triangle({
                left: W / 2 - 17,
                top: H - 122,
                width: 34,
                height: 20,
                fill: "#ffffff",
              }),
            );
            parts.push(
              new fabric.Textbox(label, {
                left: 0,
                top: H - 94,
                width: W,
                fontSize: 54,
                fontFamily: "Montserrat",
                fontWeight: 900,
                fill: "#ffffff",
                textAlign: "center",
              }),
            );
          }
          const group = new fabric.Group(parts, { name: "qr-code" });
          group.scaleToWidth(430);
          addToCanvas(group);
        },
        { crossOrigin: "anonymous" },
      );
    },
});
