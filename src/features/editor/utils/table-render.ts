import { fabric } from "fabric";

import {
  creaTabella,
  descriviTabella,
  type CellulaTabella,
  type TabellaV1,
} from "@/features/editor/tables-modello";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 154 — DAL MODELLO AL FOGLIO (seconda tranche).
//
// Il modello (`tables-modello.ts`) è puro; qui si traduce in un GRUPPO Fabric
// di rettangoli e testi veri. La scelta che regge il salva-e-riapri: i figli
// del gruppo li serializza Fabric DA SOLO, quindi la riapertura è quella
// nativa di `loadFromJSON` — niente ridisegno asincrono da aspettare, che è
// esattamente il difetto della voce 213 (si salva bene, si riapre vuoto).
// Il modello viaggia nella proprietà `tabella` (in JSON_KEYS): non serve per
// RIVEDERE la tabella, serve per RIMODIFICARLA — celle, unioni, import CSV —
// come `chartData` per i grafici.
//
// ⚠️ `name: "table"` è il marchio interno (riservato, come chart/vignette);
// il nome che l'utente vede e cambia sta in `label`.
// ─────────────────────────────────────────────────────────────────────────────

/** Il rientro del testo dentro la cella, in pixel logici. */
const RIENTRO = 8;

/**
 * La tabella che si INSERISCE dal pannello: celle già riempite con un
 * segnaposto («Titolo N» sulle intestazioni, «Testo» sotto), perché una
 * griglia vuota sul foglio sembra un difetto, non un inizio.
 */
export const nuovaTabellaDaInserire = (
  nColonne: number,
  nRighe: number,
): TabellaV1 => {
  const t = creaTabella(nColonne, nRighe);
  const celle = t.celle.map((riga) =>
    riga.map((cella, j) => ({
      ...cella,
      testo: cella.intestazione ? `Titolo ${j + 1}` : "Testo",
    })),
  );
  return { ...t, celle };
};

/**
 * Disegna il modello: un rettangolo + un testo per ogni cella VISIBILE, con
 * `colspan`/`rowspan` risolti come in una tabella HTML — una griglia di
 * occupazione segna le posizioni coperte dalle unioni, e ogni cella prende la
 * prima colonna libera della sua riga.
 */
export const renderTabella = (t: TabellaV1): fabric.Group => {
  const xColonna: number[] = [0];
  for (const c of t.colonne) xColonna.push(xColonna[xColonna.length - 1]! + c.larghezza);
  const yRiga: number[] = [0];
  for (const r of t.righe) yRiga.push(yRiga[yRiga.length - 1]! + r.altezza);

  const occupata: boolean[][] = t.righe.map(() => t.colonne.map(() => false));
  const objs: fabric.Object[] = [];

  const disegnaCella = (cella: CellulaTabella, riga: number, colonna: number) => {
    const colFine = Math.min(colonna + cella.colspan, t.colonne.length);
    const rigaFine = Math.min(riga + cella.rowspan, t.righe.length);
    for (let i = riga; i < rigaFine; i++)
      for (let j = colonna; j < colFine; j++) occupata[i]![j] = true;

    const left = xColonna[colonna]!;
    const top = yRiga[riga]!;
    const width = xColonna[colFine]! - left;
    const height = yRiga[rigaFine]! - top;
    const testa = cella.intestazione;
    const fontSize = testa ? 16 : 14;

    objs.push(
      new fabric.Rect({
        left,
        top,
        width,
        height,
        fill: testa ? "#7C3AED" : riga % 2 ? "#F6F4FB" : "#FFFFFF",
        stroke: "#E7E2F3",
        strokeWidth: 1,
      }),
    );
    objs.push(
      new fabric.Textbox(cella.testo, {
        left: left + RIENTRO,
        top: top + Math.max(0, (height - fontSize * 1.2) / 2),
        width: Math.max(RIENTRO, width - RIENTRO * 2),
        fontSize,
        fontFamily: "Inter",
        fontWeight: testa ? 700 : 400,
        fill: testa ? "#FFFFFF" : "#1A1533",
        styles: {},
      }),
    );
  };

  for (let i = 0; i < t.celle.length; i++) {
    let colonna = 0;
    for (const cella of t.celle[i]!) {
      while (colonna < t.colonne.length && occupata[i]![colonna]) colonna++;
      if (colonna >= t.colonne.length) break; // riga già piena: il modello lo segnala in validaTabella
      disegnaCella(cella, i, colonna);
      colonna += cella.colspan;
    }
  }

  const group = new fabric.Group(objs, { name: "table" });
  (group as any).label = "Tabella";
  (group as any).altText = descriviTabella(t);
  (group as any).tabella = t;
  return group;
};
