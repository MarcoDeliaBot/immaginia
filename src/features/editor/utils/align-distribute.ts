// Allineamento e distribuzione — geometria pura estratta da use-editor.ts
// (Marco 23/7: "spezzare in moduli"). Ricevono canvas/getWorkspace/save come
// dipendenze esplicite, così restano testabili e fuori dal file gigante.
import { fabric } from "fabric";

import {
  asseSpaziatura,
  type AsseSpaziatura,
  type Riquadro,
} from "@/features/editor/utils/asse-spaziatura";
import { isGuide } from "@/features/editor/utils/grid-guides";

export type AlignDir =
  | "left"
  | "centerH"
  | "right"
  | "top"
  | "middleV"
  | "bottom";

export const alignObjects = (
  canvas: fabric.Canvas,
  getWorkspace: () => fabric.Object | undefined,
  save: () => void,
  dir: AlignDir,
) => {
  const objs = canvas.getActiveObjects().filter((o) => !isGuide(o));
  if (!objs.length) return;
  const ws = getWorkspace();
  if (!ws) return;

  canvas.discardActiveObject();

  const items = objs.map((o) => ({
    o,
    r: o.getBoundingRect(true, true),
  }));

  // 1 elemento → rispetto al foglio · più elementi → tra loro
  let ref: { left: number; top: number; width: number; height: number };
  if (items.length === 1) {
    ref = {
      left: ws.left ?? 0,
      top: ws.top ?? 0,
      width: ws.width ?? 0,
      height: ws.height ?? 0,
    };
  } else {
    const l = Math.min(...items.map(({ r }) => r.left));
    const t = Math.min(...items.map(({ r }) => r.top));
    const rgt = Math.max(...items.map(({ r }) => r.left + r.width));
    const btm = Math.max(...items.map(({ r }) => r.top + r.height));
    ref = { left: l, top: t, width: rgt - l, height: btm - t };
  }

  items.forEach(({ o, r }) => {
    let dx = 0;
    let dy = 0;
    switch (dir) {
      case "left": dx = ref.left - r.left; break;
      case "centerH": dx = ref.left + ref.width / 2 - (r.left + r.width / 2); break;
      case "right": dx = ref.left + ref.width - (r.left + r.width); break;
      case "top": dy = ref.top - r.top; break;
      case "middleV": dy = ref.top + ref.height / 2 - (r.top + r.height / 2); break;
      case "bottom": dy = ref.top + ref.height - (r.top + r.height); break;
    }
    o.set({ left: (o.left ?? 0) + dx, top: (o.top ?? 0) + dy });
    o.setCoords();
  });

  if (objs.length === 1) {
    canvas.setActiveObject(objs[0]);
  } else {
    const sel = new fabric.ActiveSelection(objs, { canvas });
    canvas.setActiveObject(sel);
  }
  canvas.requestRenderAll();
  save();
};

// ── LA GEOMETRIA, SEPARATA DAL RESTO (23/8) ──────────────────────────────────
// Sposta gli oggetti e basta: non tocca la selezione, non salva, non ridisegna.
// Sta a parte perche' «spazia uniformemente» sulla griglia la chiama DUE volte
// — una per asse — e deve restare **un solo annulla**: un gesto, un passo
// indietro. Se il salvataggio stesse qui dentro ne uscirebbero due.
//
// ⚠️ Ogni chiamata rilegge i riquadri dagli oggetti, quindi la seconda vede
// gia' lo spostamento della prima. Passarle una fotografia scattata prima
// significherebbe spargere sulla verticale usando misure vecchie.
const spargi = (oggetti: fabric.Object[], axis: "h" | "v") => {
  const items = oggetti
    .map((o) => ({ o, r: o.getBoundingRect(true, true) }))
    .sort((a, b) => (axis === "h" ? a.r.left - b.r.left : a.r.top - b.r.top));

  const first = items[0];
  const last = items[items.length - 1];

  if (axis === "h") {
    const span = last.r.left + last.r.width - first.r.left;
    const total = items.reduce((s, { r }) => s + r.width, 0);
    const gap = (span - total) / (items.length - 1);
    let cursor = first.r.left + first.r.width + gap;
    items.slice(1, -1).forEach(({ o, r }) => {
      o.set({ left: (o.left ?? 0) + (cursor - r.left) });
      o.setCoords();
      cursor += r.width + gap;
    });
  } else {
    const span = last.r.top + last.r.height - first.r.top;
    const total = items.reduce((s, { r }) => s + r.height, 0);
    const gap = (span - total) / (items.length - 1);
    let cursor = first.r.top + first.r.height + gap;
    items.slice(1, -1).forEach(({ o, r }) => {
      o.set({ top: (o.top ?? 0) + (cursor - r.top) });
      o.setCoords();
      cursor += r.height + gap;
    });
  }
};

/** Rimette in mano all'utente esattamente quello che aveva selezionato. */
const riseleziona = (canvas: fabric.Canvas, oggetti: fabric.Object[]) => {
  canvas.setActiveObject(new fabric.ActiveSelection(oggetti, { canvas }));
  canvas.requestRenderAll();
};

// ── LE BANDE, E PERCHE' SU UNA GRIGLIA SERVONO (23/8) ────────────────────────
// ⚠️ QUESTO E' L'UNICO PEZZO DIFFICILE DEL LAVORO, ED E' STATO PRESO SOLO
// PROVANDOLO NEL BROWSER. «Spazia in orizzontale» conta gli OGGETTI: su una
// fila e' giusto. Su una griglia 3×2 gli oggetti in orizzontale sono SEI, e
// spargerli tutti e sei lungo la x non pareggia le colonne — le SCIOGLIE, e la
// griglia diventa una diagonale di sei elementi equidistanti.
//
// E la prima stesura di questa prova diceva verde lo stesso: misurava «gli
// spazi sono tutti uguali», e su una diagonale lo sono. E' la trappola del
// 27/7 — una verifica che passa per il motivo sbagliato e' peggio di una che
// manca, perche' quella che manca si vede.
//
// La cosa giusta e' contare le BANDE: i gruppi di oggetti che si sovrappongono
// lungo l'asse. Su una fila ogni oggetto e' una banda per conto suo e il conto
// torna identico a prima; su una griglia 3×2 le bande orizzontali sono le TRE
// COLONNE, e ogni colonna si sposta intera.
type Misurato = { o: fabric.Object; r: Riquadro };

const bande = (items: Misurato[], axis: "h" | "v") => {
  const inizio = (m: Misurato) => (axis === "h" ? m.r.left : m.r.top);
  const fine = (m: Misurato) =>
    axis === "h" ? m.r.left + m.r.width : m.r.top + m.r.height;
  const ordinati = [...items].sort((a, b) => inizio(a) - inizio(b));
  const out: { membri: Misurato[]; da: number; a: number }[] = [];
  for (const m of ordinati) {
    const ultima = out[out.length - 1];
    // `<` e non `<=`: due riquadri che si sfiorano al pixel sono due bande.
    // E' la stessa scelta di `asse-spaziatura.ts`, e le due devono restare
    // d'accordo o il pulsante deciderebbe una griglia e ne spaziasse un'altra.
    if (ultima && inizio(m) < ultima.a) {
      ultima.membri.push(m);
      ultima.a = Math.max(ultima.a, fine(m));
    } else out.push({ membri: [m], da: inizio(m), a: fine(m) });
  }
  return out;
};

/**
 * Pareggia gli spazi fra le BANDE lungo un asse, spostando ogni banda intera.
 * Torna `false` se non c'era niente da fare — meno di tre bande vuol dire al
 * massimo UNO spazio interno, e uno spazio solo e' gia' uniforme per
 * definizione.
 */
const spargiBande = (oggetti: fabric.Object[], axis: "h" | "v") => {
  const items = oggetti.map((o) => ({ o, r: o.getBoundingRect(true, true) }));
  const gruppi = bande(items, axis);
  if (gruppi.length < 3) return false;

  const primo = gruppi[0];
  const ultimo = gruppi[gruppi.length - 1];
  const span = ultimo.a - primo.da;
  const totale = gruppi.reduce((s, g) => s + (g.a - g.da), 0);
  const gap = (span - totale) / (gruppi.length - 1);

  let cursore = primo.a + gap;
  for (const g of gruppi.slice(1, -1)) {
    const passo = cursore - g.da;
    for (const { o } of g.membri) {
      if (axis === "h") o.set({ left: (o.left ?? 0) + passo });
      else o.set({ top: (o.top ?? 0) + passo });
      o.setCoords();
    }
    cursore += g.a - g.da + gap;
  }
  return true;
};

/**
 * Gli oggetti veri della selezione, senza le guide, pronti da misurare.
 * ⚠️ `discardActiveObject` PRIMA di misurare, sempre: dentro una selezione
 * multipla `left`/`top` sono relativi al centro del gruppo, e un riquadro
 * letto li' e' un numero sbagliato che sembra giusto.
 */
const daSpaziare = (canvas: fabric.Canvas) => {
  const objs = canvas.getActiveObjects().filter((o) => !isGuide(o));
  if (objs.length < 3) return null;
  canvas.discardActiveObject();
  return objs;
};

export const distributeObjects = (
  canvas: fabric.Canvas,
  save: () => void,
  axis: "h" | "v",
) => {
  const objs = daSpaziare(canvas);
  if (!objs) return;
  spargi(objs, axis);
  riseleziona(canvas, objs);
  save();
};

/**
 * «Spazia uniformemente» in un colpo solo: l'asse lo sceglie la forma della
 * selezione (vedi `asse-spaziatura.ts`). Torna l'asse usato — serve al pulsante
 * per dire alla persona che cosa e' appena successo, perche' un comando che
 * decide da solo deve almeno raccontarlo.
 */
/** Cosa e' successo davvero: un asse, tutti e due, oppure niente da fare. */
export type EsitoSpaziatura = AsseSpaziatura | "nulla";

export const spaziaUniformemente = (
  canvas: fabric.Canvas,
  save: () => void,
): EsitoSpaziatura | null => {
  const objs = daSpaziare(canvas);
  if (!objs) return null;
  const asse = asseSpaziatura(objs.map((o) => o.getBoundingRect(true, true)));
  if (!asse) {
    riseleziona(canvas, objs);
    return null;
  }

  // ── FILA O COLONNA: ESATTAMENTE quello che fanno i due pulsanti del
  // pannello. ⚠️ Qui NON si usano le bande, ed e' una scelta: due rettangoli
  // che si sovrappongono formerebbero una banda sola e resterebbero incollati,
  // cioe' lo stesso comando darebbe due risultati diversi a seconda di dove lo
  // premi. Il veloce e l'esatto devono essere la stessa cosa detta due volte,
  // non due cose. Le bande servono alla griglia, e solo a lei.
  if (asse !== "hv") {
    spargi(objs, asse);
    riseleziona(canvas, objs);
    save();
    return asse;
  }

  // ── GRIGLIA: si pareggiano le COLONNE e poi le RIGHE, ognuna spostata
  // intera. Un asse puo' legittimamente non avere niente da fare — con due
  // sole righe c'e' un solo spazio, e uno spazio solo e' gia' uniforme per
  // definizione — e allora non lo si racconta.
  const fattoH = spargiBande(objs, "h");
  const fattoV = spargiBande(objs, "v");
  riseleziona(canvas, objs);
  // Una griglia 2×2 ha un solo spazio per verso: non c'e' NIENTE da pareggiare.
  // Non e' un guasto, ma va detto — un pulsante che tace e' un pulsante rotto,
  // e chi lo preme non puo' distinguere «non serviva» da «non funziona».
  if (!fattoH && !fattoV) return "nulla";
  save();
  // ⚠️ Si torna l'asse VERO, non quello previsto: se la parte verticale non ha
  // avuto niente da pareggiare, dire «hv» a chi ha premuto sarebbe raccontargli
  // un lavoro che non e' successo.
  return fattoH && fattoV ? "hv" : fattoH ? "h" : "v";
};

// ── LA FABBRICA DEI TRE COMANDI (23/8) ───────────────────────────────────────
// Stessa forma di `createExportBridge` e `createImportBridge`: `use-editor.ts`
// ha un tetto di righe in `check-quality-budgets.mjs` — era a 2245 su 2245, cioe'
// pieno — e tre involucri di una riga l'uno lo sfondavano. Il posto si PAGA
// spostando codice, non alzando il tetto: gli involucri vengono qui, accanto a
// cio' che involucrano, e di la' resta una riga sola.
//
// ⚠️ Nessuno stato qui dentro, ed e' obbligatorio: `buildEditor` viene
// RICOSTRUITO a ogni salvataggio (`canUndo`/`canRedo` sono fra le dipendenze
// del suo `useMemo`), quindi qualunque variabile viva in questa chiusura si
// azzererebbe al primo `save()`. Sono tre funzioni pure sui parametri, e devono
// restare tali — e' il difetto che il timbro clone ha pagato tre volte il 26/7.
export const createAlignTools = (
  canvas: fabric.Canvas,
  getWorkspace: () => fabric.Object | undefined,
  save: () => void,
) => ({
  alignObjects: (dir: AlignDir) => alignObjects(canvas, getWorkspace, save, dir),
  distributeObjects: (axis: "h" | "v") => distributeObjects(canvas, save, axis),
  spaziaUniformemente: () => spaziaUniformemente(canvas, save),
});
