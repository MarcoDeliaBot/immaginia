// ─────────────────────────────────────────────────────────────────────────────
// TIMBRO CLONE SUL CANVAS — rifatto il 26/7 dopo la prova di Marco.
//
// La segnalazione, per intero:
//
//   «Non va bene così. Sarebbe opportuno che creassi un livello sovrapposto per
//    le modifiche, non che modificassi l'immagine sorgente. Anche il movimento
//    dovrebbe essere un po' più fluido e devo vedere cosa sto clonando in tempo
//    reale. Se togli il dito dal click, perdi il sorgente del clone.»
//
// Quattro difetti, e tre erano di impostazione. Qui c'è come sono stati risolti.
//
// ── 1 · IL RITOCCO VA SU UN LIVELLO SUO ──
// Prima si finiva con `setSrc`: l'immagine originale veniva riscritta. Sembrava
// funzionare, c'era pure l'annulla, ma salvato e riaperto il progetto la foto di
// partenza era persa. Adesso le pennellate vanno su un livello trasparente
// appoggiato sopra: si nasconde, si schiarisce, si cancella, e sotto la foto è
// rimasta quella. Regole e geometria in `retouch-layer.ts`.
//
// ── 2 · IL MOVIMENTO ──
// La causa era misurabile: `stampOnce` ricopiava l'INTERA immagine a ogni passo
// del tratto. Su una foto da tre megapixel sono ventiquattro megabyte copiati
// decine di volte al secondo. Adesso il disegno lo fa il canvas del browser con
// un pennello a gradiente radiale: lavora solo sull'area del pennello ed è
// accelerato dalla scheda grafica. E il canvas di lavoro **è** l'elemento del
// livello Fabric, quindi durante il tratto non si passa mai da un PNG — era
// l'altra metà della lentezza.
//
// ── 3 · VEDERE COSA SI STA CLONANDO ──
// Due cerchi della stessa misura, disegnati sul velo sopra il foglio: uno sotto
// il puntatore, con dentro **i pixel veri** che stanno per essere copiati, e uno
// sulla sorgente, che mostra l'area esatta da cui vengono. Una linea li unisce.
// Marco è stato preciso: alla sorgente un cerchio a grandezza reale, non un
// crocino — il crocino dice *dove*, il cerchio dice **quanto**.
//
// ── 4 · LA SORGENTE CHE SI PERDEVA ──
// Ogni tratto ricalcolava lo scarto dall'ancoraggio: alzato il dito, la sorgente
// tornava indietro. Lo stato dell'allineamento sta in `clone-stamp.ts`, con i
// suoi test.
//
// ── UNA COSA CHE NON SI VEDE E CONTA ──
// Il tratto chiede un ridisegno a Fabric **una volta per fotogramma**
// (`requestAnimationFrame`), non a ogni evento del mouse: gli eventi arrivano
// più fitti dei fotogrammi, e ridisegnare a ognuno è lavoro che nessuno vedrà.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import {
  beginStroke,
  brushGradientStops,
  emptyAlignment,
  pickAnchor,
  sourceCenter,
  strokePoints,
  type StampAlignment,
} from "@/features/editor/utils/clone-stamp";
import { sheetPointToSourcePixel } from "@/features/editor/utils/editor-wand";
import { compositeFor, type StampMode } from "@/features/editor/utils/brush-controls";
import { ensureAddedObjectId } from "@/features/editor/utils/object-id";
import {
  findRetouch,
  readGeometry,
  retouchIndex,
  retouchLabel,
} from "@/features/editor/utils/retouch-layer";

type WithElement = fabric.Image & {
  objectId?: string;
  label?: string;
  retouchOf?: string;
  _element?: CanvasImageSource & { width: number; height: number };
  _originalElement?: CanvasImageSource & { width: number; height: number };
};

interface Sessione {
  /** La foto su cui si sta lavorando. */
  source: WithElement;
  /**
   * Il livello che raccoglie le pennellate.
   *
   * Nullo finche' non si dipinge davvero. Crearlo all'apertura del pannello
   * significherebbe far comparire un livello vuoto fra i Livelli solo perche'
   * si e' passati col mouse sopra la foto: un oggetto che l'utente non ha
   * chiesto e non sa da dove arrivi.
   */
  retouch: WithElement | null;
  /** Il canvas del livello di ritocco: ci si dipinge sopra direttamente. */
  paint: HTMLCanvasElement;
  paintCtx: CanvasRenderingContext2D;
  /** Foto + ritocco già fatto: è da qui che il timbro legge. */
  read: HTMLCanvasElement;
  readCtx: CanvasRenderingContext2D;
}

const nuovoCanvas = (w: number, h: number) => {
  const el = document.createElement("canvas");
  el.width = Math.max(1, Math.round(w));
  el.height = Math.max(1, Math.round(h));
  return el;
};

/**
 * Il pennello: un cerchio sfumato secondo `brushGradientStops`.
 *
 * Si ricostruisce solo quando cambiano raggio o durezza — durante un tratto non
 * cambiano mai, e rifarlo a ogni colpo sarebbe la stessa distrazione di prima.
 */
const creaPennello = (radius: number, hardness: number): HTMLCanvasElement => {
  const size = Math.max(2, Math.ceil(radius * 2));
  const el = nuovoCanvas(size, size);
  const ctx = el.getContext("2d");
  if (!ctx) return el;
  const r = size / 2;
  const gradient = ctx.createRadialGradient(r, r, 0, r, r, r);
  for (const { offset, alpha } of brushGradientStops(hardness)) {
    gradient.addColorStop(offset, `rgba(255,255,255,${alpha})`);
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return el;
};

/**
 * Il ritocco segue la sua foto.
 *
 * Sta fuori dal set di attrezzi, e si aggancia agli eventi del canvas, perché
 * deve valere SEMPRE: se la foto si sposta col pannello del timbro chiuso — e
 * capita, è la cosa più normale del mondo — un ritocco che resta indietro è un
 * alone che galleggia in mezzo al foglio. Nessun errore, solo un disegno rotto.
 *
 * E quando la foto viene cancellata, il suo ritocco se ne va con lei: lasciarlo
 * lì significherebbe un livello che non si capisce più a cosa serviva.
 */
export const attachRetouchSync = (canvas: fabric.Canvas): (() => void) => {
  const retouchDi = (source: WithElement): WithElement | null =>
    findRetouch(canvas.getObjects() as WithElement[], source.objectId);

  const segui = (event: fabric.IEvent) => {
    const source = event.target as WithElement | undefined;
    if (!source || source.type !== "image" || source.retouchOf) return;
    const retouch = retouchDi(source);
    if (!retouch) return;
    retouch.set(readGeometry(source));
    retouch.setCoords();
  };

  const rimuovi = (event: fabric.IEvent) => {
    const source = event.target as WithElement | undefined;
    if (!source || source.retouchOf) return;
    const retouch = retouchDi(source);
    if (retouch) canvas.remove(retouch);
  };

  canvas.on("object:moving", segui);
  canvas.on("object:scaling", segui);
  canvas.on("object:rotating", segui);
  canvas.on("object:modified", segui);
  canvas.on("object:removed", rimuovi);

  return () => {
    canvas.off("object:moving", segui);
    canvas.off("object:scaling", segui);
    canvas.off("object:rotating", segui);
    canvas.off("object:modified", segui);
    canvas.off("object:removed", rimuovi);
  };
};

/**
 * ── IL DIFETTO CHE HA FATTO DIRE A MARCO «IL TIMBRO NON FUNZIONA» ──
 *
 * Lo stato del tratto — sorgente scelta, sessione aperta, pennellata in corso —
 * viveva nelle variabili di `createStampTools`. Sembrava naturale: variabili
 * private, nessuno le tocca.
 *
 * Solo che `createStampTools` viene chiamata dentro `buildEditor`, e
 * `buildEditor` gira **a ogni ricostruzione dell'oggetto editor**. La prima
 * pennellata crea il livello di ritocco; creare un livello chiama `save()`;
 * `save()` fa passare «si puo annullare» da falso a vero; quel valore e fra le
 * dipendenze dell'editor — e l'editor viene ricostruito. Con lui, quelle
 * variabili tornavano tutte a zero **nel mezzo del tratto**.
 *
 * Da fuori: si preme, si trascina, non compare niente. Nessun errore, nessuna
 * eccezione, `tsc` pulito. E la prima prova in browser diceva verde perche
 * controllava che il livello NASCESSE — e quello nasce, e tutto cio che accade
 * PRIMA della ricostruzione.
 *
 * Adesso lo stato sta in una mappa legata al **canvas**, che di ricostruzioni
 * non ne ha: sopravvive a qualunque render. E debole (`WeakMap`), quindi quando
 * il canvas se ne va lo stato se ne va con lui.
 *
 * Regola generale, non del timbro: **qualunque cosa debba sopravvivere fra due
 * eventi del mouse non puo stare in una variabile di `buildEditor`.**
 */
interface StatoTimbro {
  allineamento: StampAlignment;
  sessione: Sessione | null;
  dipingendo: boolean;
  ultimo: { x: number; y: number } | null;
  toccato: boolean;
  pennello: HTMLCanvasElement | null;
  pennelloChiave: string;
  patch: HTMLCanvasElement;
  frame: number;
  inAttesa: { punto: { x: number; y: number }; radius: number } | null;
}

const STATI = new WeakMap<fabric.Canvas, StatoTimbro>();

const statoDi = (canvas: fabric.Canvas): StatoTimbro => {
  const esistente = STATI.get(canvas);
  if (esistente) return esistente;
  const nuovo: StatoTimbro = {
    allineamento: emptyAlignment(true),
    sessione: null,
    dipingendo: false,
    ultimo: null,
    toccato: false,
    pennello: null,
    pennelloChiave: "",
    patch: nuovoCanvas(2, 2),
    frame: 0,
    inAttesa: null,
  };
  STATI.set(canvas, nuovo);
  return nuovo;
};

export const createStampTools = ({
  canvas,
  save,
}: {
  canvas: fabric.Canvas;
  save: (skip?: boolean) => void;
}) => {
  const S = statoDi(canvas);
  const patch = S.patch;

  /**
   * Un ridisegno per fotogramma, non uno per evento del mouse.
   *
   * E l'anteprima si ridisegna DENTRO il fotogramma, subito dopo il foglio: il
   * velo su cui vive è lo stesso che Fabric usa per il riquadro di selezione, e
   * può ripulirlo durante un ridisegno. Disegnandoci prima, i due tondi
   * sparirebbero a intermittenza proprio mentre si dipinge — l'unico momento in
   * cui servono davvero.
   */
  const chiediRender = () => {
    if (S.frame) return;
    S.frame = requestAnimationFrame(() => {
      S.frame = 0;
      canvas.renderAll();
      if (S.inAttesa) anteprimaRef(S.inAttesa.punto, S.inAttesa.radius);
    });
  };
  // Riferimento differito: `anteprima` è definita più sotto e si richiama da qui.
  let anteprimaRef: (punto: { x: number; y: number }, radius: number) => void =
    () => {};

  /**
   * La foto su cui si lavora.
   *
   * ── IL SECONDO COLPEVOLE DEL «NON FUNZIONA» DI MARCO ──
   * Il livello di ritocco sta SOPRA la foto. Dalla seconda pennellata in poi il
   * clic trovava lui, Fabric lo rendeva l'oggetto attivo, e questa funzione —
   * che giustamente esclude i ritocchi — restituiva `null`: il tratto non
   * partiva nemmeno. Da fuori: la prima pennellata funziona, le altre no.
   *
   * Due difese, perché una sola non basta. Il livello nasce non cliccabile
   * (vedi `garantisciLivello`), e qui, se per qualunque strada l'oggetto attivo
   * fosse un ritocco, si risale alla sua foto invece di arrendersi.
   */
  const activeImage = (): WithElement | null => {
    const object = canvas.getActiveObject() as WithElement | null;
    if (!object || object.type !== "image") return null;
    if (!object.retouchOf) return object;
    const proprietario = (canvas.getObjects() as WithElement[]).find(
      (candidato) => candidato.objectId === object.retouchOf,
    );
    return proprietario ?? null;
  };

  const velo = (): CanvasRenderingContext2D =>
    (canvas as unknown as { contextTop: CanvasRenderingContext2D }).contextTop;

  const pulisciAnteprima = () => {
    const top = velo();
    if (top) canvas.clearContext(top);
  };

  /**
   * Prepara i canvas di lavoro per questa foto, e riusa il ritocco se c'e' gia'.
   *
   * NON crea il livello: quello nasce alla prima pennellata (`garantisciLivello`).
   */
  const apriSessione = (source: WithElement): Sessione | null => {
    if (S.sessione?.source === source) return S.sessione;

    // `_element` è ciò che si VEDE (filtri e ritocchi colore già applicati);
    // `_originalElement` è il file come è stato caricato. Leggere l'originale
    // farebbe clonare pixel diversi da quelli sullo schermo: su una foto con un
    // filtro, la toppa verrebbe di un altro colore. Nessun errore, solo un
    // risultato che non torna.
    const naturale = source._element ?? source._originalElement;
    if (!naturale?.width) return null;
    const width = naturale.width;
    const height = naturale.height;

    const retouch = findRetouch(canvas.getObjects() as WithElement[], source.objectId);

    const paint = nuovoCanvas(width, height);
    const paintCtx = paint.getContext("2d");
    const read = nuovoCanvas(width, height);
    const readCtx = read.getContext("2d");
    if (!paintCtx || !readCtx) return null;

    // Il ritocco già fatto si riporta sul canvas di lavoro, o la prima
    // pennellata di oggi cancellerebbe quelle di ieri.
    const vecchio = retouch?._element;
    if (vecchio) {
      try {
        paintCtx.drawImage(vecchio, 0, 0, width, height);
      } catch {
        // Ritocco illeggibile: si riparte da trasparente invece di fermarsi.
      }
    }

    // Da dove il timbro legge: la foto con sopra il ritocco già fatto. Senza
    // questa composizione, clonando su una zona già ritoccata si ripescherebbero
    // i pixel vecchi e il lavoro appena fatto sparirebbe sotto il pennello.
    try {
      readCtx.drawImage(naturale, 0, 0, width, height);
    } catch {
      // Foto di un altro dominio: il browser vieta di leggerne i pixel.
      return null;
    }
    readCtx.drawImage(paint, 0, 0);

    if (retouch) {
      // Il canvas di lavoro diventa l'elemento del livello: da qui in poi
      // dipingere si vede subito, senza passare da un PNG.
      retouch.setElement(paint as unknown as HTMLImageElement);
      retouch.set(readGeometry(source));
    }

    S.sessione = { source, retouch, paint, paintCtx, read, readCtx };
    return S.sessione;
  };

  /**
   * Il livello nasce qui: alla PRIMA PENNELLATA, non prima.
   *
   * Crearlo all'apertura del pannello farebbe comparire un livello vuoto fra i
   * Livelli solo perché si è passati col mouse sopra la foto: un oggetto che
   * l'utente non ha chiesto e non sa da dove arrivi.
   */
  const garantisciLivello = (s: Sessione): WithElement | null => {
    if (s.retouch) return s.retouch;
    // Fabric accetta un canvas come sorgente di un'immagine, ma i suoi tipi
    // dichiarano solo img e video: il cast è sulla firma, non sul comportamento.
    const retouch = new fabric.Image(s.paint as unknown as HTMLImageElement, {
      ...readGeometry(s.source),
      // Il ritocco è un attributo della foto, non un oggetto libero: bloccarlo
      // evita di trascinarlo per sbaglio e scollarlo dalla foto per sempre.
      lockMovementX: true,
      lockMovementY: true,
      lockScalingX: true,
      lockScalingY: true,
      lockRotation: true,
      hasControls: false,
    }) as WithElement;
    // Senza identificatore stabile il legame non reggerebbe: `findRetouch` non
    // ritroverebbe mai questo livello, e OGNI pennellata ne creerebbe uno nuovo.
    // Gli oggetti lo ricevono quando entrano nel foglio, ma qui non si dà per
    // scontato: costa una riga e toglie di mezzo un difetto silenzioso.
    retouch.retouchOf = ensureAddedObjectId(canvas, s.source);
    retouch.label = retouchLabel(s.source.label, "Ritocco");
    canvas.insertAt(
      retouch,
      retouchIndex((canvas.getObjects() as WithElement[]).indexOf(s.source)),
      false,
    );
    s.retouch = retouch;
    return retouch;
  };

  /** Un colpo di pennello: si compone, non si scorrono i pixel. */
  const colpo = (
    s: Sessione,
    from: { x: number; y: number },
    to: { x: number; y: number },
    radius: number,
    hardness: number,
    flow: number,
    modo: StampMode = "timbra",
  ) => {
    const size = Math.max(2, Math.ceil(radius * 2));
    const chiave = `${size}|${hardness}`;
    if (chiave !== S.pennelloChiave) {
      S.pennello = creaPennello(radius, hardness);
      S.pennelloChiave = chiave;
    }
    if (!S.pennello) return;

    patch.width = size;
    patch.height = size;
    const pctx = patch.getContext("2d");
    if (!pctx) return;

    const r = size / 2;
    pctx.clearRect(0, 0, size, size);
    // Ritaglio della sorgente. Fuori dai bordi `drawImage` ritaglia da sé
    // sorgente E destinazione in modo coerente: niente strisce sul bordo, che
    // sarebbero il difetto della versione precedente ripetuto qui.
    pctx.drawImage(s.read, from.x - r, from.y - r, size, size, 0, 0, size, size);
    pctx.globalCompositeOperation = "destination-in";
    pctx.drawImage(S.pennello, 0, 0, size, size);
    pctx.globalCompositeOperation = "source-over";

    const alpha = Math.max(0, Math.min(1, flow));
    // La gomma toglie dal livello di ritocco e basta: la foto sotto non viene
    // mai toccata. E' la promessa del ritocco non distruttivo, e una gomma che
    // la violasse sarebbe la contraddizione peggiore possibile.
    const composizione = compositeFor(modo);
    s.paintCtx.globalAlpha = alpha;
    s.paintCtx.globalCompositeOperation = composizione;
    s.paintCtx.drawImage(patch, to.x - r, to.y - r);
    s.paintCtx.globalCompositeOperation = "source-over";
    s.paintCtx.globalAlpha = 1;
    if (modo === "cancella") {
      // Il canvas di lettura torna a mostrare la foto originale in quel punto,
      // o la passata successiva ripescherebbe pixel che l'utente ha appena
      // cancellato.
      const naturale = s.source._element ?? s.source._originalElement;
      if (naturale) {
        s.readCtx.save();
        s.readCtx.beginPath();
        s.readCtx.arc(to.x, to.y, r, 0, Math.PI * 2);
        s.readCtx.clip();
        s.readCtx.clearRect(to.x - r, to.y - r, size, size);
        s.readCtx.drawImage(naturale, 0, 0);
        s.readCtx.restore();
      }
      return;
    }
    // Lo stesso colpo va anche sul canvas di lettura: la passata successiva deve
    // vedere quella appena fatta, o due passate vicine non si fondono.
    s.readCtx.globalAlpha = alpha;
    s.readCtx.drawImage(patch, to.x - r, to.y - r);
    s.readCtx.globalAlpha = 1;
  };

  /**
   * L'anteprima sul velo sopra il foglio.
   *
   * Si disegna nello spazio dell'oggetto: applicando la vista del foglio e poi
   * la matrice dell'immagine, le coordinate diventano quelle dei pixel della
   * foto — e i due cerchi restano incollati alla foto anche se è ruotata,
   * scalata o specchiata. Calcolata a mano nello spazio dello schermo,
   * l'anteprima andrebbe fuori posto alla prima foto ruotata.
   */
  const anteprima = (punto: { x: number; y: number }, radius: number) => {
    const target = velo();
    if (!target) return;
    canvas.clearContext(target);

    const vpt = canvas.viewportTransform;
    const s = S.sessione;
    const pixel = s ? sheetPointToSourcePixel(s.source, punto) : null;

    // ── IL TONDO SI VEDE SEMPRE ──
    // Prima usciva subito se mancava la sorgente: si apriva il timbro, si
    // muoveva il mouse e non compariva nulla. Ma il pennello esiste da prima di
    // scegliere da dove copiare, e vederne la misura è ciò che serve per
    // decidere il raggio — cioè PRIMA di cominciare. Senza foglio sotto il
    // puntatore si disegna comunque, nello spazio dello schermo.
    if (!s || !pixel) {
      const zoom = vpt?.[0] ?? 1;
      target.save();
      target.lineWidth = 2;
      target.setLineDash([6, 4]);
      target.strokeStyle = "rgba(124,58,237,0.95)";
      target.beginPath();
      const schermo = fabric.util.transformPoint(
        new fabric.Point(punto.x, punto.y),
        vpt ?? [1, 0, 0, 1, 0, 0],
      );
      target.arc(schermo.x, schermo.y, Math.max(1, radius * zoom), 0, Math.PI * 2);
      target.stroke();
      target.restore();
      return;
    }

    const source = s.source;
    const w = source.width ?? 0;
    const h = source.height ?? 0;
    const crop = source as unknown as { cropX?: number; cropY?: number };
    const ox = -w / 2 - (crop.cropX ?? 0);
    const oy = -h / 2 - (crop.cropY ?? 0);

    const m = source.calcTransformMatrix();
    const scala = Math.abs((source.scaleX ?? 1) * (vpt?.[0] ?? 1)) || 1;

    target.save();
    if (vpt) target.transform(vpt[0], vpt[1], vpt[2], vpt[3], vpt[4], vpt[5]);
    target.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
    target.translate(ox, oy);

    const da = sourceCenter(S.allineamento, pixel);

    // La diretta: dentro il tondo del pennello ci sono i pixel VERI che stanno
    // per essere copiati. Solo quando una sorgente è stata scelta — prima non
    // c'è niente da mostrare, e il tondo resta vuoto ma visibile.
    if (da) {
      target.save();
      target.beginPath();
      target.arc(pixel.x, pixel.y, radius, 0, Math.PI * 2);
      target.clip();
      target.drawImage(s.read, pixel.x - da.x, pixel.y - da.y);
      target.restore();
    }

    // Le linee restano di due pixel sullo schermo qualunque sia lo zoom: una
    // linea che si ingrossa con la foto coprirebbe proprio ciò che deve mostrare.
    target.lineWidth = 2 / scala;
    target.setLineDash([6 / scala, 4 / scala]);
    target.strokeStyle = "rgba(124,58,237,0.95)";
    target.beginPath();
    target.arc(pixel.x, pixel.y, radius, 0, Math.PI * 2);
    target.stroke();

    if (da) {
      // Il tondo sulla sorgente: stessa misura, così si vede QUANTA area si sta
      // prendendo, non solo da dove.
      target.strokeStyle = "rgba(16,185,129,0.95)";
      target.beginPath();
      target.arc(da.x, da.y, radius, 0, Math.PI * 2);
      target.stroke();

      // La linea che li unisce rende evidente lo scarto, che governa tutto e
      // che altrimenti resterebbe invisibile.
      target.setLineDash([4 / scala, 6 / scala]);
      target.strokeStyle = "rgba(100,116,139,0.7)";
      target.beginPath();
      target.moveTo(da.x, da.y);
      target.lineTo(pixel.x, pixel.y);
      target.stroke();
    }
    target.restore();
  };

  anteprimaRef = anteprima;

  const retouchDi = (): WithElement | null =>
    findRetouch(canvas.getObjects() as WithElement[], activeImage()?.objectId);

  return {
    /** Dove prendere. Torna `false` se il punto non cade sull'immagine. */
    setStampAnchor: (point: { x: number; y: number }): boolean => {
      const image = activeImage();
      if (!image) return false;
      const pixel = sheetPointToSourcePixel(image, point);
      if (!pixel) return false;
      S.allineamento = pickAnchor(S.allineamento, pixel);
      apriSessione(image);
      return true;
    },

    hasStampAnchor: () => S.allineamento.anchor !== null,
    clearStampAnchor: () => {
      S.allineamento = emptyAlignment(S.allineamento.aligned);
      pulisciAnteprima();
      chiediRender();
    },

    /** Allineato: lo scarto sopravvive fra un tratto e l'altro. */
    getStampAligned: () => S.allineamento.aligned,
    setStampAligned: (aligned: boolean) => {
      S.allineamento = {
        ...S.allineamento,
        aligned,
        offset: aligned ? S.allineamento.offset : null,
      };
    },

    /** L'anteprima segue il puntatore anche senza premere. */
    previewStamp: (point: { x: number; y: number }, radius: number) => {
      if (!S.sessione) {
        const image = activeImage();
        if (image) apriSessione(image);
      }
      anteprima(point, radius);
    },

    hideStampPreview: () => {
      S.inAttesa = null;
      pulisciAnteprima();
    },

    beginStamp: (point: { x: number; y: number }, mode: StampMode = "timbra"): boolean => {
      const image = activeImage();
      if (!image) return false;
      if (mode !== "cancella" && !S.allineamento.anchor) return false;
      const pixel = sheetPointToSourcePixel(image, point);
      if (!pixel) return false;
      if (!apriSessione(image)) return false;

      if (!garantisciLivello(S.sessione as Sessione)) return false;
      S.allineamento = beginStroke(S.allineamento, pixel);
      S.dipingendo = true;
      S.toccato = false;
      S.ultimo = pixel;
      return true;
    },

    moveStamp: ({
      point,
      radius,
      hardness,
      flow,
      mode = "timbra",
    }: {
      point: { x: number; y: number };
      radius: number;
      hardness: number;
      flow: number;
      mode?: StampMode;
    }) => {
      const s = S.sessione;
      // La gomma non ha bisogno di una sorgente: toglie dove passa. Pretenderla
      // costringerebbe a sceglierne una per cancellare, che non ha senso.
      if (!s || !S.dipingendo || !S.ultimo) return;
      if (mode !== "cancella" && !S.allineamento.offset) return;
      const pixel = sheetPointToSourcePixel(s.source, point);
      if (!pixel) return;

      for (const to of strokePoints(S.ultimo, pixel, radius)) {
        const from = sourceCenter(S.allineamento, to) ?? to;
        colpo(s, from, to, radius, hardness, flow, mode);
      }
      S.ultimo = pixel;
      S.toccato = true;
      s.retouch?.set({ dirty: true });
      S.inAttesa = { punto: point, radius };
      chiediRender();
    },

    /**
     * Fine del tratto: **un** salvataggio, quindi **un** annulla.
     *
     * Qui c'era un `setSrc` che trasformava il canvas di lavoro in un PNG, e
     * sembrava necessario per salvare il progetto. Non lo era, ed era dannoso:
     * `getSrc()` di Fabric, su un elemento che è un canvas, chiama da sé
     * `toDataURL()` — il salvataggio funziona senza fare niente. In compenso
     * `setSrc` **sostituiva l'elemento** dell'immagine, lasciando orfano il
     * canvas su cui si dipinge: dalla seconda pennellata in poi si dipingeva
     * su una superficie non più collegata a nulla.
     */
    endStamp: (): boolean => {
      if (!S.dipingendo) return false;
      S.dipingendo = false;
      S.ultimo = null;
      const s = S.sessione;
      if (!s?.retouch || !S.toccato) return false;
      S.toccato = false;
      s.retouch.set({ dirty: true });
      s.retouch.setCoords();
      canvas.requestRenderAll();
      save();
      return true;
    },

    /** C'è un livello di ritocco su questa foto? E quanto è visibile? */
    getRetouchState: (): { presente: boolean; opacity: number } => {
      const retouch = retouchDi();
      return { presente: Boolean(retouch), opacity: retouch?.opacity ?? 1 };
    },

    setRetouchOpacity: (value: number) => {
      const retouch = retouchDi();
      if (!retouch) return;
      retouch.set({ opacity: Math.max(0, Math.min(1, value)) });
      canvas.requestRenderAll();
      save();
    },

    /** Butta via il ritocco. La foto sotto non è mai stata toccata. */
    clearRetouch: (): boolean => {
      const retouch = retouchDi();
      if (!retouch) return false;
      canvas.remove(retouch);
      if (S.sessione?.retouch === retouch) S.sessione = null;
      canvas.requestRenderAll();
      save();
      return true;
    },

    /** Chiude la sessione: la chiamano i pannelli quando si chiudono. */
    endStampSession: () => {
      S.inAttesa = null;
      pulisciAnteprima();
      S.sessione = null;
      S.dipingendo = false;
      S.ultimo = null;
      if (S.frame) {
        cancelAnimationFrame(S.frame);
        S.frame = 0;
      }
      canvas.requestRenderAll();
    },
  };
};
