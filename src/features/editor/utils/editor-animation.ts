// ─────────────────────────────────────────────────────────────────────────────
// ANIMAZIONI — riproduzione e registrazione (27/7, A1 + punto C).
//
// Il modello temporale sta in `animation.ts` e non sa che Fabric esiste. Qui c'è
// l'applicazione agli oggetti, la riproduzione e l'export.
//
// ═════════════════════════════════════════════════════════════════════════════
// LA DECISIONE SUL CODIFICATORE, PRESA QUI E NON RIMANDATA
// ═════════════════════════════════════════════════════════════════════════════
// La roadmap (punto C) chiedeva di scegliere fra **WebCodecs** e **ffmpeg.wasm**
// insieme alle animazioni, non dopo: «costruire le animazioni sopra ffmpeg.wasm
// significa un export lento proprio nel formato che il mercato chiede».
//
// La scelta è: **nessuno dei due, per adesso.**
//
// ── ffmpeg.wasm: no ──
// È già una dipendenza (serve alla masterizzazione dei sottotitoli, dove il
// lavoro è su un video che c'è già). Ma per l'export animato vorrebbe dire
// generare centinaia di PNG in memoria e darli in pasto a un codificatore
// software: su un filmato di dieci secondi sono trecento immagini a piena
// risoluzione. È lento nel formato più richiesto, ed è esattamente ciò che la
// roadmap diceva di evitare.
//
// ── WebCodecs: sì, ma non ancora da solo ──
// `VideoEncoder` è accelerato dalla scheda grafica ed è la direzione giusta. Ma
// produce **pacchetti codificati**, non un file: serve un multiplatore MP4 in
// più, cioè una dipendenza nuova da valutare per licenza e peso.
//
// ── Quello che si usa oggi: `MediaRecorder` sul flusso del canvas ──
// È dentro al browser, non aggiunge nemmeno un byte di dipendenze, e sotto il
// cofano usa **la stessa accelerazione hardware di WebCodecs**. Registra il
// canvas mentre l'animazione va, quindi il costo è il tempo del filmato e non
// un ordine di grandezza in più. Dove il browser sa scrivere MP4 lo chiediamo;
// dove non sa, WebM — che è un video vero, non un ripiego.
//
// Il modello è già pronto per il passaggio a WebCodecs: i fotogrammi si chiedono
// a un **istante** e non a un indice, quindi cambiare codificatore non tocca né
// il documento né le animazioni salvate. È ciò che rende questa scelta
// reversibile invece che definitiva.
//
// ── QUELLO CHE NON C'È ANCORA, DETTO CHIARO ──
// **La GIF.** Una GIF animata vuole un codificatore LZW e la riduzione a 256
// colori con dithering: è un pezzo di lavoro a sé, e consegnarlo a metà darebbe
// file che certi programmi aprono e altri no. Resta in coda, scritto in roadmap.
// ═════════════════════════════════════════════════════════════════════════════
import { fabric } from "fabric";

import {
  defaultAnimation,
  objectStateAt,
  type AnimKind,
  type LoopKind,
  type ObjectAnimation,
} from "@/features/editor/utils/animation";
import { getEditorObjectId } from "@/features/editor/utils/object-id";

type Animabile = fabric.Object & {
  anim?: ObjectAnimation;
  /** Le misure a riposo, per rimettere tutto com'era dopo l'anteprima. */
  _animBase?: { left: number; top: number; scaleX: number; scaleY: number; angle: number; opacity: number };
};

interface StatoAnim {
  frame: number;
  inizio: number;
  fermando: boolean;
}

const STATI = new WeakMap<fabric.Canvas, StatoAnim>();
const statoDi = (canvas: fabric.Canvas): StatoAnim => {
  const trovato = STATI.get(canvas);
  if (trovato) return trovato;
  const nuovo: StatoAnim = { frame: 0, inizio: 0, fermando: false };
  STATI.set(canvas, nuovo);
  return nuovo;
};

/** I formati che si provano, dal più richiesto al più garantito. */
const FORMATI = [
  "video/mp4;codecs=avc1",
  "video/mp4",
  "video/webm;codecs=vp9",
  "video/webm",
];

/**
 * Il primo formato che il browser sa scrivere, o quello richiesto.
 *
 * `preferisci` non e' un parametro nato per i test: e' una scelta legittima
 * dell'utente — MP4 si carica ovunque, WebM pesa meno a parita' di qualita'. E
 * serve anche a un caso reale trovato provando: il guscio senza interfaccia con
 * cui girano le prove DICHIARA di sapere scrivere H.264 e poi va in crash
 * codificandolo. Un formato che si puo' chiedere esplicitamente e' l'unico modo
 * di non restare in balia di quella dichiarazione.
 */
export const formatoDisponibile = (
  preferisci?: "mp4" | "webm",
): { mime: string; ext: string } | null => {
  if (typeof MediaRecorder === "undefined") return null;
  const elenco = preferisci
    ? FORMATI.filter((m) => (preferisci === "mp4" ? m.includes("mp4") : m.includes("webm")))
    : FORMATI;
  for (const mime of elenco) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return { mime, ext: mime.includes("mp4") ? "mp4" : "webm" };
    }
  }
  return null;
};

export const createAnimationTools = ({
  canvas,
  save,
}: {
  canvas: fabric.Canvas;
  save: (skip?: boolean) => void;
}) => {
  const S = statoDi(canvas);

  const animabili = (): Animabile[] =>
    (canvas.getObjects() as Animabile[]).filter(
      (o) => (o as { name?: string }).name !== "clip" && Boolean(getEditorObjectId(o)),
    );

  /** Fotografa la posizione a riposo. Senza, l'anteprima lascerebbe tutto storto. */
  const memorizza = (o: Animabile) => {
    o._animBase = {
      left: o.left ?? 0,
      top: o.top ?? 0,
      scaleX: o.scaleX ?? 1,
      scaleY: o.scaleY ?? 1,
      angle: o.angle ?? 0,
      opacity: o.opacity ?? 1,
    };
  };

  const ripristina = (o: Animabile) => {
    if (!o._animBase) return;
    o.set(o._animBase);
    o.setCoords();
  };

  /** Applica lo stato calcolato a un oggetto, a partire dalla sua posizione a riposo. */
  const applica = (o: Animabile, t: number, durata: number) => {
    const a = o.anim;
    const base = o._animBase;
    if (!base) return;
    if (!a) {
      ripristina(o);
      return;
    }
    const s = objectStateAt(a, t, durata);
    // Lo spostamento è in frazione della MISURA dell'oggetto, non in pixel: così
    // un titolo grande e un'icona piccola scorrono in modo proporzionato invece
    // che di venti pixel entrambi.
    const w = (o.width ?? 0) * base.scaleX;
    const h = (o.height ?? 0) * base.scaleY;
    o.set({
      opacity: base.opacity * s.opacity,
      left: base.left + s.dx * w,
      top: base.top + s.dy * h,
      scaleX: base.scaleX * s.scale,
      scaleY: base.scaleY * s.scale,
      angle: base.angle + s.angle,
    });
    o.setCoords();
  };

  const fermaInterno = () => {
    if (S.frame) cancelAnimationFrame(S.frame);
    S.frame = 0;
    S.fermando = false;
    for (const o of animabili()) ripristina(o);
    canvas.requestRenderAll();
  };

  return {
    /** L'animazione di un oggetto, o quella predefinita se non ne ha. */
    getAnimation: (objectId: string): ObjectAnimation => {
      const o = (canvas.getObjects() as Animabile[]).find(
        (c) => getEditorObjectId(c) === objectId,
      );
      return o?.anim ?? defaultAnimation(objectId);
    },

    /** Cambia l'animazione dell'oggetto selezionato. */
    setAnimation: (patch: Partial<Omit<ObjectAnimation, "objectId">>): boolean => {
      const o = canvas.getActiveObject() as Animabile | null;
      const id = o ? getEditorObjectId(o) : null;
      if (!o || !id) return false;
      o.anim = { ...defaultAnimation(id), ...o.anim, ...patch, objectId: id };
      save();
      return true;
    },

    /** Quanti oggetti della pagina hanno un'animazione vera. */
    animatedCount: (): number =>
      animabili().filter(
        (o) => o.anim && (o.anim.entry !== "nessuna" || o.anim.exit !== "nessuna" || o.anim.loop !== "nessuno"),
      ).length,

    /**
     * Riproduce l'anteprima sul foglio.
     *
     * Alla fine rimette TUTTO com'era. Un'anteprima che lascia gli oggetti dove
     * li ha portati non è un'anteprima: è una modifica non richiesta, e per di
     * più registrata nella cronologia.
     */
    animPlay: (durata: number): void => {
      fermaInterno();
      const oggetti = animabili();
      for (const o of oggetti) memorizza(o);
      S.inizio = performance.now();
      const passo = () => {
        const t = (performance.now() - S.inizio) / 1000;
        for (const o of oggetti) applica(o, t, durata);
        canvas.requestRenderAll();
        if (t >= durata) {
          fermaInterno();
          return;
        }
        S.frame = requestAnimationFrame(passo);
      };
      S.frame = requestAnimationFrame(passo);
    },

    animStop: (): void => fermaInterno(),

    animPlaying: (): boolean => S.frame !== 0,

    /**
     * Registra l'animazione e torna un file scaricabile.
     *
     * `captureStream` filma il canvas mentre l'animazione va: il costo è il
     * tempo del filmato, non un ordine di grandezza in più come sarebbe
     * generando trecento PNG e dandoli a un codificatore software.
     */
    animExport: async (
      durata: number,
      preferisci?: "mp4" | "webm",
    ): Promise<{ url: string; ext: string; bytes: number } | null> => {
      const formato = formatoDisponibile(preferisci);
      const el = (canvas as unknown as { lowerCanvasEl?: HTMLCanvasElement }).lowerCanvasEl;
      if (!formato || !el?.captureStream) return null;

      const flusso = el.captureStream(30);
      const pezzi: Blob[] = [];
      const rec = new MediaRecorder(flusso, { mimeType: formato.mime });
      rec.ondataavailable = (e) => {
        if (e.data.size) pezzi.push(e.data);
      };

      const finito = new Promise<void>((ok) => {
        rec.onstop = () => ok();
      });

      const oggetti = animabili();
      for (const o of oggetti) memorizza(o);
      canvas.discardActiveObject();
      rec.start();

      const inizio = performance.now();
      await new Promise<void>((ok) => {
        const passo = () => {
          const t = (performance.now() - inizio) / 1000;
          for (const o of oggetti) applica(o, t, durata);
          canvas.renderAll();
          if (t >= durata) {
            ok();
            return;
          }
          requestAnimationFrame(passo);
        };
        requestAnimationFrame(passo);
      });

      rec.stop();
      await finito;
      for (const o of oggetti) ripristina(o);
      canvas.requestRenderAll();

      if (!pezzi.length) return null;
      const file = new Blob(pezzi, { type: formato.mime });
      // La misura torna insieme al file. Non e' un di piu': un filmato da zero
      // byte e' il modo tipico in cui questa strada fallisce — il registratore
      // parte, non riceve fotogrammi e finisce senza errori — e chi chiama deve
      // poterlo distinguere da un successo.
      return { url: URL.createObjectURL(file), ext: formato.ext, bytes: file.size };
    },
  };
};

export type { AnimKind, LoopKind, ObjectAnimation };
