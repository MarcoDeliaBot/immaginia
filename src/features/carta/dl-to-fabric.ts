// ─────────────────────────────────────────────────────────────────────────────
// DA LISTA DI DISEGNO A OGGETTI FABRIC (voce 56, lettera 495).
//
// La gemella di `dlToPdfOps` della fonte (incompetech.com/graphpaper/, CC0):
// lì la lista diventa operatori PDF, qui diventa oggetti Fabric da posare sulla
// pagina dell'editor. Le regole della traduzione vengono dalla fonte stessa:
//
//   · lo stile iniziale è `p.gridColor` con spessore `p.weight` (dlToPdfOps
//     lo scrive in testa, prima di qualunque primitiva);
//   · la primitiva ["S", colore, larghezza, dash?] cambia lo stile CORRENTE:
//     non produce un oggetto, filna da lì in avanti;
//   · ["R"] nella fonte è un `re f` — rettangolo PIENO del colore corrente;
//   · ["D"] è il disco pieno; ["C"] è il cerchio solo tratto;
//   · ["P"] chiusa è tratto senza riempimento (nella fonte: `h S`);
//   · le coordinate della lista hanno l'ORIGINE IN BASSO A SINISTRA, il
//     canvas di Fabric in alto a sinistra: ogni y viene girata con
//     `p.height - y`;
//   · ["T", x, y, size, testo, allineamento, baseline]: l'allineamento «c» e
//     «r» sposta il punto d'ancoraggio (nella fonte sposta la penna con la
//     larghezza misurata; qui usa originX di Fabric); il top è stimato
//     discendendo la grandezza del font dal baseline (y è la BASE della
//     riga nell'origine PDF).
//
// Pura: costruisce oggetti, non tocca nessuna tela. Chi la chiama li mette in
// un gruppo bloccato sul fondo (`pannello-carta.tsx`).
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import type { ListaDiDisegno, ParametriCarta } from "./generatori-carta";

export const dlToFabric = (p: ParametriCarta, dl: ListaDiDisegno): fabric.Object[] => {
  const oggetti: fabric.Object[] = [];
  const Y = (y: number): number => p.height - y; // origine PDF basso-sinistra → Fabric alto-sinistra

  let colore = p.gridColor;
  let larghezza = p.weight;
  let dash: number[] | undefined = undefined;

  const tratto = (): Partial<fabric.IObjectOptions> => ({
    stroke: "#" + colore,
    strokeWidth: larghezza,
    ...(dash ? { strokeDashArray: dash } : {}),
  });

  for (const pr of dl) {
    const tag = pr[0];
    if (tag === "L") {
      oggetti.push(
        new fabric.Line([pr[1], Y(pr[2]), pr[3], Y(pr[4])], {
          ...tratto(),
          selectable: false,
          evented: false,
        }),
      );
    } else if (tag === "P") {
      const punti = [] as fabric.Point[];
      for (let i = 0; i < pr[1].length; i += 2) {
        punti.push(new fabric.Point(pr[1][i], Y(pr[1][i + 1])));
      }
      // chiusa o no, nella fonte resta un TRATTO: niente riempimento
      const polilinea = pr[2]
        ? new fabric.Polygon(punti, { fill: "", ...tratto() })
        : new fabric.Polyline(punti, { fill: "", ...tratto() });
      polilinea.selectable = false;
      polilinea.evented = false;
      oggetti.push(polilinea);
    } else if (tag === "D") {
      oggetti.push(
        new fabric.Circle({
          left: pr[1] - pr[3],
          top: Y(pr[2]) - pr[3],
          radius: pr[3],
          fill: "#" + colore,
          selectable: false,
          evented: false,
        }),
      );
    } else if (tag === "C") {
      oggetti.push(
        new fabric.Circle({
          left: pr[1] - pr[3],
          top: Y(pr[2]) - pr[3],
          radius: pr[3],
          fill: "",
          ...tratto(),
          selectable: false,
          evented: false,
        }),
      );
    } else if (tag === "T") {
      const size = pr[3];
      const testo = String(pr[4]);
      const originX = pr[5] === "c" ? "center" : pr[5] === "r" ? "right" : "left";
      oggetti.push(
        new fabric.Text(testo, {
          left: pr[1],
          top: Y(pr[2]) - size, // y è la base della riga: il top sale col font
          fontSize: size,
          fontFamily: "Helvetica, Arial, sans-serif",
          fill: "#" + colore,
          originX,
          selectable: false,
          evented: false,
        }),
      );
    } else if (tag === "R") {
      oggetti.push(
        new fabric.Rect({
          left: pr[1],
          top: Y(pr[2]) - pr[4],
          width: pr[3],
          height: pr[4],
          fill: "#" + colore,
          selectable: false,
          evented: false,
        }),
      );
    } else if (tag === "S") {
      colore = pr[1];
      larghezza = pr[2];
      dash = pr[3];
    }
  }
  return oggetti;
};
