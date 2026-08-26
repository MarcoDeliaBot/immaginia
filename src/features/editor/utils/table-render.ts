import { fabric } from "fabric";

import {
  ancoreTabella,
  creaTabella,
  descriviTabella,
  type AncoraCella,
  type StileTabella,
  type TabellaV1,
} from "@/features/editor/tables-modello";
import { STILE_PREDEFINITO } from "@/features/editor/tables-stili";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 154 — DAL MODELLO AL FOGLIO (seconda tranche, esteso nella terza).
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
//
// ── COSA E' CAMBIATO NELLA TERZA TRANCHE (26/8) ──
// 1. Le posizioni delle celle NON si calcolano più qui: si chiedono a
//    `ancoreTabella`. Erano due copie della stessa regola difficile — il
//    disegno e le operazioni — e due copie di una regola difficile divergono.
// 2. I colori arrivano dal modello (`t.stile`), non sono più scritti dentro
//    il disegno: un tema scelto oggi sopravvive alla modifica di domani.
//    Assente vale `STILE_PREDEFINITO`, cioè come si vedeva prima.
// 3. L'allineamento della cella conta, e i numeri si allineano a destra.
// ─────────────────────────────────────────────────────────────────────────────

/** Il rientro del testo dentro la cella, in pixel logici. */
const RIENTRO = 8;

/** Lo spessore della riga di separazione nei temi senza reticolo. */
const FILO = 1;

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

const allineaFabric = (a: AncoraCella): "left" | "center" | "right" =>
  a.allineamento === "centro" ? "center" : a.allineamento === "destra" ? "right" : "left";

/**
 * Disegna il modello: un rettangolo + un testo per ogni cella VISIBILE, con
 * `colspan`/`rowspan` già risolti da `ancoreTabella`.
 */
export const renderTabella = (t: TabellaV1): fabric.Group => {
  const stile: StileTabella = t.stile ?? STILE_PREDEFINITO;
  const xColonna: number[] = [0];
  for (const c of t.colonne) xColonna.push(xColonna[xColonna.length - 1]! + c.larghezza);
  const yRiga: number[] = [0];
  for (const r of t.righe) yRiga.push(yRiga[yRiga.length - 1]! + r.altezza);
  const larghezza = xColonna[xColonna.length - 1]!;

  const objs: fabric.Object[] = [];
  const reticolo = stile.bordi === "tutti";

  for (const a of ancoreTabella(t)) {
    const left = xColonna[a.colonna]!;
    const top = yRiga[a.riga]!;
    const width = xColonna[a.colonna + a.colspan]! - left;
    const height = yRiga[a.riga + a.rowspan]! - top;
    const testa = a.intestazione;
    const fontSize = testa ? 16 : 14;
    // Le bande alternate si contano sulle righe DEI DATI: se l'intestazione
    // entrasse nel conto, la prima riga di dati sarebbe grigia in una tabella
    // con intestazione e bianca in una senza — cioè lo stesso disegno con due
    // aspetti, per un motivo che nessuno indovina.
    const primaDati = t.righe[0]?.intestazione ? 1 : 0;
    const alterna = stile.zebra && (a.riga - primaDati) % 2 === 1;

    objs.push(
      new fabric.Rect({
        left,
        top,
        width,
        height,
        fill: testa
          ? stile.intestazioneSfondo
          : alterna
            ? stile.cellaAlterna
            : stile.cellaSfondo,
        stroke: reticolo ? stile.bordo : undefined,
        strokeWidth: reticolo ? 1 : 0,
      }),
    );
    objs.push(
      new fabric.Textbox(a.testo, {
        left: left + RIENTRO,
        top: top + Math.max(0, (height - fontSize * 1.2) / 2),
        width: Math.max(RIENTRO, width - RIENTRO * 2),
        fontSize,
        fontFamily: "Inter",
        fontWeight: testa ? 700 : 400,
        fill: testa ? stile.intestazioneTesto : stile.cellaTesto,
        textAlign: allineaFabric(a),
        styles: {},
      }),
    );
  }

  // ── I fili orizzontali dei temi senza reticolo ──────────────────────────
  // ⚠️ Sono RETTANGOLI, non `fabric.Line`: dentro un gruppo che poi viene
  // scalato, la linea non compensa lo `strokeWidth` e il filo si assottiglia o
  // sparisce a seconda dell'ingrandimento. È scritto nei gotcha di CLAUDE.md,
  // e costa esattamente qui.
  if (stile.bordi === "orizzontali") {
    for (let i = 1; i < yRiga.length - 1; i++) {
      const sottoIntestazione = i === 1 && (t.righe[0]?.intestazione ?? false);
      objs.push(
        new fabric.Rect({
          left: 0,
          top: yRiga[i]! - FILO / 2,
          width: larghezza,
          height: sottoIntestazione ? FILO * 2 : FILO,
          fill: stile.bordo,
          strokeWidth: 0,
        }),
      );
    }
  }

  const group = new fabric.Group(objs, { name: "table" });
  (group as any).label = "Tabella";
  (group as any).altText = descriviTabella(t);
  (group as any).tabella = t;
  return group;
};
