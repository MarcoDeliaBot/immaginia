import { fabric } from "fabric";

import { refreshConnectors } from "@/features/editor/utils/connector-links";
import {
  CORPO_MINIMO,
  adattaCorpo,
  altezzaFormaPerTesto,
  direzioneDelTesto,
  riquadroUtile,
} from "@/features/editor/utils/testo-nella-forma";

// ─────────────────────────────────────────────────────────────────────────────
// TESTO DENTRO LE FORME (Marco 19/7, screenshot Canva "elementi con
// scritte"): DOPPIO CLICK su una forma → ci scrivi dentro. Il testo è un
// Textbox AGGANCIATO alla forma: si muove, ruota e scala con lei, resta
// centrato (o dove l'hai trascinato: l'offset è memorizzato nello spazio
// della forma). Colore automatico a contrasto col riempimento. Un testo
// vuoto all'uscita dall'editing si autodistrugge (niente fantasmi).
// L'aggancio vive nel JSON via labelAnchor/attachedTo/labelOffset
// (registrati in JSON_KEYS) → sopravvive a salvataggi e undo/redo.
//
// ── IL TESTO NON ESCE PIÙ DALLA CASELLA (voce 43, 13/8) ─────────────────────
// Fino a ieri il corpo si sceglieva UNA volta alla nascita e non lo toccava
// più nessuno: tre righe scritte dopo uscivano dal bordo, e rimpicciolendo la
// forma la scritta restava grande com'era. Adesso il corpo si **cerca** dentro
// la zona davvero scrivibile della forma — che per un rombo è metà del suo
// riquadro: il conto sta in `testo-nella-forma.ts`, puro e con le prove.
//
// Le tre regole, e ognuna nasce da un gesto diverso dell'utente:
//  · **si scrive** → il corpo scende fino a 13px (regola 4 di CLAUDE.md); se
//    non basta, **cresce la casella**. È la stessa scelta già scritta in
//    `misuraNodo`: il testo non si taglia e non si rimpicciolisce oltre la
//    leggibilità.
//  · **si trascina la maniglia** → il corpo scende; sotto i 13px la forma
//    **smette di rimpicciolirsi**. Non è una forzatura: è il vincolo che
//    impedisce di creare una casella dove il testo non ci starebbe. Crescere
//    mentre l'utente sta rimpicciolendo sarebbe litigare con la sua mano.
//  · **una parola più lunga della casella** → Fabric, da solo, ALLARGA il
//    Textbox invece di spezzare la parola (`dynamicMinWidth`), e la scritta
//    esce di lato senza che nessuna altezza se ne accorga. Solo in quel caso
//    si spezza la parola.
//
// ⚠️ **L'adattamento NON gira su `object:moving`**, e non è una svista: la
// misura la fa Fabric rimandando a capo tutto il testo, otto volte per ogni
// ricerca. Trascinando una casella `object:moving` arriva decine di volte al
// secondo, e ricalcolare lì farebbe scattare il trascinamento. Spostare non
// cambia le misure: basta riposizionare la scritta.
// ─────────────────────────────────────────────────────────────────────────────

const uid = () => "st_" + Math.random().toString(36).slice(2, 10);

const isTextT = (t?: string) => t === "textbox" || t === "text" || t === "i-text";

/**
 * Come si esegue un gesto che NON deve diventare un passo di cronologia a sé.
 * Il valore di partenza esegue e basta: chi non ha una cronologia da
 * proteggere — le prove — non deve passare niente.
 */
export type Transazione = (azione: () => void) => void;
const SUBITO: Transazione = (azione) => azione();

/**
 * La transazione di OGNI canvas, non una variabile globale.
 *
 * ⚠️ Una `let` a livello di modulo sarebbe condivisa fra tutti i canvas della
 * pagina — l'editor, l'anteprima, un secondo progetto aperto — e il gesto di
 * uno finirebbe nella cronologia di un altro. Una `WeakMap` sulla chiave del
 * canvas muore col canvas: niente da ripulire a mano, niente da dimenticare.
 */
const TRANSAZIONI = new WeakMap<fabric.Canvas, Transazione>();
const transazioneDi = (canvas: fabric.Canvas): Transazione =>
  TRANSAZIONI.get(canvas) ?? SUBITO;

/**
 * Si può scrivere DENTRO questo oggetto?
 *
 * ⚠️ Sta fuori da `initShapeText` perché la stessa domanda se la fanno due
 * gesti diversi: il doppio clic col mouse e F2 da tastiera. Averla in un posto
 * solo è ciò che impedisce che la tastiera apra la scrittura là dove il mouse
 * non la apre — per esempio su una freccia, che ha un'etichetta sua.
 */
export const puoAvereTestoDentro = (oggetto: unknown): boolean => {
  const t = oggetto as
    | { type?: string; name?: string; locked?: boolean }
    | null
    | undefined;
  if (!t) return false;
  if (t.type === "image" || isTextT(t.type)) return false;
  if (t.type === "group" || t.type === "activeSelection") return false;
  if (t.name === "clip" || t.name === "guide") return false;
  // I connettori hanno un'etichetta loro, che si apre con lo stesso gesto:
  // senza questa riga il doppio clic su una freccia ci appendeva sopra una
  // scritta di forma, che è un'altra cosa e non seguiva la linea.
  if (t.name === "connector" || t.name === "connector-label") return false;
  if (t.locked) return false;
  return true;
};

/** Bianco o scuro, a contrasto con il riempimento della forma. */
const autoColor = (fill: unknown): string => {
  if (typeof fill !== "string" || !fill.startsWith("#")) return "#FFFFFF";
  const hex =
    fill.length === 4
      ? "#" + fill.slice(1).split("").map((c) => c + c).join("")
      : fill;
  const n = parseInt(hex.slice(1, 7), 16);
  if (Number.isNaN(n)) return "#1A1533";
  const lum =
    0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
  return lum < 140 ? "#FFFFFF" : "#1A1533";
};

/**
 * Quanto misura il testo a un dato corpo. La misura la fa **Fabric**, non una
 * formula nostra: l'a capo dipende dal carattere e dalla lingua.
 *
 * ⚠️ La larghezza si rilegge DOPO `initDimensions`, non è quella richiesta:
 * quando una parola non ci sta, Fabric allarga il Textbox da solo
 * (`dynamicMinWidth`). È l'unico punto in cui quel traboccamento si vede.
 */
const misuraA = (label: any, corpo: number, larghezza: number) => {
  label.set({ fontSize: corpo, width: larghezza });
  label.initDimensions?.();
  return { altezza: label.height ?? 0, larghezza: label.width ?? 0 };
};

export interface EsitoTestoNellaForma {
  /** Quanto sborda ancora in altezza al corpo minimo. 0 = ci sta. */
  sbordoAltezza: number;
  /** Quanto dovrebbe essere alta la forma perché ci stia. */
  altezzaFormaNecessaria: number;
}

/**
 * Adatta la scritta alla forma e dice se ci sta. Che fare quando non ci sta —
 * allargare la casella o impedirne il rimpicciolimento — lo decide il gesto,
 * non questa funzione.
 */
const adattaTesto = (shape: any, label: any): EsitoTestoNellaForma => {
  const forma = shape.diagramShape as string | undefined;
  const utile = riquadroUtile(forma, shape.getScaledWidth(), shape.getScaledHeight());
  // Il corpo non CRESCE oltre quello scelto alla nascita (o scelto a mano dal
  // pannello): l'adattamento rimpicciolisce e restituisce, non decide la
  // grandezza al posto dell'utente.
  const max = Math.max(CORPO_MINIMO, Math.round(label.baseFontSize || label.fontSize || 24));

  // ⚠️ PRIMA di misurare, non dopo: il verso cambia l'a capo, e misurare
  // con un verso e disegnare con l'altro darebbe un corpo plausibile e
  // sbagliato. Il verso lo decide il TESTO, non la lingua del menù
  // (`direzioneDelTesto`), perché chi lavora in italiano può scrivere in arabo.
  label.set({ direction: direzioneDelTesto(label.text) });

  label.set({ splitByGrapheme: false });
  let esito = adattaCorpo((c) => misuraA(label, c, utile.width), utile, { max });
  if (esito.sbordoLarghezza > 0) {
    label.set({ splitByGrapheme: true });
    esito = adattaCorpo((c) => misuraA(label, c, utile.width), utile, { max });
  }
  // Il giro di ricerca ha lasciato l'ultimo corpo provato, non quello scelto.
  misuraA(label, esito.corpo, utile.width);
  label.fitFontSize = esito.corpo;

  return {
    sbordoAltezza: esito.sbordoAltezza,
    altezzaFormaNecessaria: altezzaFormaPerTesto(esito.misura.altezza, forma),
  };
};

/**
 * Apre la scrittura DENTRO una forma, creando la scritta se non c'è.
 *
 * È il gesto, e ne ha due nomi: doppio clic col mouse, F2 da tastiera. Un
 * doppio clic non lo si può fare senza mouse, e una casella su cui si può
 * scrivere solo col mouse non è una casella su cui possono scrivere tutti.
 *
 * ⚠️ La creazione della scritta VUOTA passa dalla transazione del canvas e non
 * finisce nella cronologia. Senza, «ho scritto dentro una forma» — un gesto
 * solo per chi lo fa — diventa due passi di Annulla, e il primo lascia sul
 * foglio una casella di testo invisibile che si seleziona per sbaglio.
 */
export const apriTestoDellaForma = (
  canvas: fabric.Canvas,
  forma: unknown,
): boolean => {
  const t: any = forma;
  if (!puoAvereTestoDentro(t)) return false;

  if (!t.labelAnchor) t.labelAnchor = uid();
  let label: any = canvas
    .getObjects()
    .find((o: any) => o.attachedTo && o.attachedTo === t.labelAnchor);

  if (!label) {
    const c = t.getCenterPoint();
    const size = Math.round(
      Math.max(
        16,
        Math.min(64, Math.min(t.getScaledWidth(), t.getScaledHeight()) / 5),
      ),
    );
    label = new fabric.Textbox("", {
      left: c.x,
      top: c.y,
      originX: "center",
      originY: "center",
      width: riquadroUtile(t.diagramShape, t.getScaledWidth(), 1).width,
      fontSize: size,
      fontFamily: "Inter",
      textAlign: "center",
      fill: autoColor(t.fill),
      angle: t.angle ?? 0,
      // ⚠️ obbligatorio, non decorativo: senza, il Textbox rientra rotto dal
      // JSON del progetto (CLAUDE.md, gotcha Fabric).
      styles: {},
    }) as any;
    label.attachedTo = t.labelAnchor;
    // Il corpo a cui il testo torna quando la casella si riallarga: la
    // rimpicciolita è un adattamento, non una scelta dell'utente.
    label.baseFontSize = size;
    transazioneDi(canvas)(() => canvas.add(label));
  }

  canvas.setActiveObject(label);
  label.enterEditing?.();
  // ⚠️ Il fuoco sulla casella nascosta non è un dettaglio da desktop: su un
  // telefono è ciò che fa uscire la tastiera. Senza, la scrittura si apre e
  // non ci si può scrivere.
  label.hiddenTextarea?.focus?.();
  canvas.requestRenderAll();
  return true;
};

export const initShapeText = (
  canvas: fabric.Canvas,
  opzioni: { transazione?: Transazione } = {},
) => {
  if (opzioni.transazione) TRANSAZIONI.set(canvas, opzioni.transazione);
  const findLabel = (shape: any): any =>
    shape.labelAnchor
      ? canvas.getObjects().find((o: any) => o.attachedTo === shape.labelAnchor)
      : undefined;

  const findShape = (label: any): any =>
    label.attachedTo
      ? canvas.getObjects().find((o: any) => o.labelAnchor === label.attachedTo)
      : undefined;

  const rot = (dx: number, dy: number, deg: number) => {
    const r = (deg * Math.PI) / 180;
    const c = Math.cos(r);
    const s = Math.sin(r);
    return { x: dx * c - dy * s, y: dx * s + dy * c };
  };

  /** Lo scostamento intrinseco della forma: nel cilindro l'ellisse in cima
   *  non è scrivibile, quindi il centro del testo non è il centro del disegno. */
  const scostamento = (shape: any) =>
    riquadroUtile(shape.diagramShape, 1, shape.height ?? 0).dy;

  /** Riporta la scritta al suo posto sulla forma. NON rimisura: vedi sopra. */
  const syncLabel = (shape: any) => {
    const label = findLabel(shape);
    if (!label || label.isEditing) return;
    const c = shape.getCenterPoint();
    const off = shape.labelOffset || { x: 0, y: 0 };
    const w = rot(
      off.x * (shape.scaleX || 1),
      (off.y + scostamento(shape)) * (shape.scaleY || 1),
      shape.angle || 0,
    );
    label.set({ left: c.x + w.x, top: c.y + w.y, angle: shape.angle ?? 0 });
    label.setCoords();
  };

  /** Rimisura e riposiziona. Si chiama quando le misure sono cambiate davvero. */
  const riadatta = (shape: any): EsitoTestoNellaForma | null => {
    const label = findLabel(shape);
    if (!label || label.isEditing) return null;
    const esito = adattaTesto(shape, label);
    syncLabel(shape);
    return esito;
  };

  const onDbl = (e: fabric.IEvent) => {
    if (!puoAvereTestoDentro(e.target)) return;
    apriTestoDellaForma(canvas, e.target);
  };

  // spostare o ruotare non cambia le misure: la scritta si riposiziona e basta
  const onSposta = (e: fabric.IEvent) => {
    const t: any = e.target;
    if (t?.labelAnchor) syncLabel(t);
  };

  // la maniglia cambia le misure: si rimisura, e sotto il corpo minimo la
  // forma smette di rimpicciolirsi invece di lasciar uscire il testo
  const onScala = (e: fabric.IEvent) => {
    const t: any = e.target;
    if (!t?.labelAnchor) return;
    const esito = riadatta(t);
    if (esito && esito.sbordoAltezza > 0 && t.height) {
      t.set({ scaleY: esito.altezzaFormaNecessaria / t.height });
      t.setCoords();
      syncLabel(t);
    }
  };

  // mentre si scrive: se il testo non ci sta più nemmeno al corpo minimo, è la
  // casella a crescere — la stessa regola dei diagrammi generati dall'AI
  const onTextChanged = (e: fabric.IEvent) => {
    const label: any = e.target;
    const shape = label && findShape(label);
    if (!shape) return;
    const esito = adattaTesto(shape, label);
    if (esito.sbordoAltezza > 0 && shape.height) {
      shape.set({ scaleY: esito.altezzaFormaNecessaria / shape.height });
      shape.setCoords();
      // le frecce agganciate alla casella seguono il bordo nuovo subito, non
      // alla fine della frase
      refreshConnectors(canvas);
    }
    const c = shape.getCenterPoint();
    const off = shape.labelOffset || { x: 0, y: 0 };
    const w = rot(
      off.x * (shape.scaleX || 1),
      (off.y + scostamento(shape)) * (shape.scaleY || 1),
      shape.angle || 0,
    );
    label.set({ left: c.x + w.x, top: c.y + w.y });
    label.setCoords();
    canvas.requestRenderAll();
  };

  // label trascinata a mano → memorizza l'offset nello spazio della forma
  const onModified = (e: fabric.IEvent) => {
    const t: any = e.target;
    if (!t) return;
    if (t.labelAnchor) riadatta(t);
    if (t.attachedTo) {
      // Il corpo scelto a mano dal pannello vince e diventa il nuovo punto di
      // partenza: l'adattamento rimpicciolisce, non decide.
      if (t.fitFontSize && t.fontSize !== t.fitFontSize) t.baseFontSize = t.fontSize;
      const shape = findShape(t);
      if (shape) {
        const c = shape.getCenterPoint();
        const lc = t.getCenterPoint();
        const inv = rot(lc.x - c.x, lc.y - c.y, -(shape.angle || 0));
        shape.labelOffset = {
          x: inv.x / (shape.scaleX || 1),
          y: inv.y / (shape.scaleY || 1) - scostamento(shape),
        };
        adattaTesto(shape, t);
      }
    }
  };

  // elimini la forma → sparisce anche la sua scritta
  const onRemoved = (e: fabric.IEvent) => {
    const t: any = e.target;
    if (!t?.labelAnchor) return;
    const label = findLabel(t);
    if (label) canvas.remove(label);
  };

  // testo rimasto vuoto all'uscita dall'editing → si elimina da solo
  const onEditExit = (e: fabric.IEvent) => {
    const t: any = e.target;
    if (t?.attachedTo && !(t.text || "").trim()) canvas.remove(t);
  };

  canvas.on("mouse:dblclick", onDbl);
  canvas.on("object:moving", onSposta);
  canvas.on("object:rotating", onSposta);
  canvas.on("object:scaling", onScala);
  canvas.on("object:modified", onModified);
  canvas.on("object:removed", onRemoved);
  canvas.on("text:changed", onTextChanged);
  canvas.on("text:editing:exited", onEditExit);

  return () => {
    canvas.off("mouse:dblclick", onDbl);
    canvas.off("object:moving", onSposta);
    canvas.off("object:rotating", onSposta);
    canvas.off("object:scaling", onScala);
    canvas.off("object:modified", onModified);
    canvas.off("object:removed", onRemoved);
    canvas.off("text:changed", onTextChanged);
    canvas.off("text:editing:exited", onEditExit);
    TRANSAZIONI.delete(canvas);
  };
};
