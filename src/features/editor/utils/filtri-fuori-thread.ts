// ─────────────────────────────────────────────────────────────────────────────
// APPLICARE I FILTRI FUORI DAL THREAD, E DIRLO (voce 95 — confine canonico).
//
// ⚠️ SI CARICA A RICHIESTA (`import()`), MAI nell'apertura dell'editor: il worker
// e la matematica pesante non entrano nel conto del budget di chi non usa un
// filtro.
//
// ── CORREZIONI DELL'AUDIT, PUNTO PER PUNTO ──
//  #1 `salva` OBBLIGATORIO, atteso, chiamato UNA VOLTA SOLA (strutturale) dopo
//     installazione + frame dipinto.
//  #2 IL MUTEX SI ACQUISISCE PRIMA DI TOCCARE `image.filters`: `preparaCatena`
//     gira solo DOPO `avviaElaborazione`. Un clic rifiutato non muta i filtri.
//  #3 OWNERSHIP CHIARA del risultato: lo possiede il RUNNER, che ne chiude il
//     bitmap UNA volta sola in `finally` dopo `installa` (anche se `installa`
//     solleva prima di leggerlo). `installa` NON chiude nulla. Nel worker si
//     chiude quello d'ingresso (finally); un risultato che torna SENZA richiesta
//     (stale) si chiude alla ricezione; su un annullamento il non-consumato si
//     chiude una volta.
//  #7/atomicita' TUTTO-O-NIENTE: si calcola l'intera catena PRIMA di installare
//     qualsiasi cosa (un filtro ignoto o un worker in errore fa fallire senza
//     toccare le immagini). A ogni fallimento — preparaCatena, worker,
//     installazione, salvataggio — si fa ROLLBACK dalle istantanee: schermo e
//     progetto restano coerenti, mai «meta' gruppo filtrata e non salvata».
//     Un'immagine che diventa STALE torna DA SOLA al suo snapshot mentre le
//     altre proseguono. E se `completa` sollevasse DOPO un salvataggio riuscito,
//     lo stato diventa errore (mai appeso), senza rollback perche' il lavoro e'
//     gia' salvato.
//
// Disegno B (approvato): il worker torna un ImageBitmap; l'installazione e' un
// solo `drawImage` (niente picchi di GC, misurato su 3x20 ripetizioni).
//
// Dipendenze INIETTABILI: worker, `createImageBitmap`, DOM e frame arrivano da
// fuori → mutex/salvataggio/stale/errore si provano in Node, deterministici.
// ─────────────────────────────────────────────────────────────────────────────
import type { fabric } from "fabric";

import type { TranslationKey } from "@/lib/i18n";
import {
  avviaElaborazione,
  completaElaborazione,
  elaborazioneInCorso,
  erroreElaborazione,
  fineElaborazione,
} from "@/features/editor/utils/editor-elaborazione";
import { descrittoriDa } from "@/features/editor/utils/filtri-descrittori";
import type { Descrittore } from "@/features/editor/utils/filtri-kernel";

export interface Risultato {
  bitmap: unknown; // ImageBitmap (opaco: chiuso dopo drawImage)
  width: number;
  height: number;
}

// ── IL WORKER, PIGRO E SINGOLO ───────────────────────────────────────────────
let worker: Worker | null = null;
let seq = 0;
const inSospeso = new Map<number, { ok: (r: Risultato) => void; ko: (e: unknown) => void }>();

const chiudiBitmap = (b: unknown) => {
  try {
    (b as { close?: () => void })?.close?.();
  } catch {
    /* niente */
  }
};

const ottieniWorker = (): Worker => {
  if (worker) return worker;
  worker = new Worker(new URL("./filtri.worker.ts", import.meta.url), { type: "module" });
  worker.onmessage = (e: MessageEvent) => {
    const { id, bitmap, width, height, errore } = e.data || {};
    const p = inSospeso.get(id);
    if (!p) {
      // #3: un risultato SENZA richiesta (stale, o richiesta gia' abbattuta):
      // il suo bitmap non lo installera' nessuno → si chiude, non si perde.
      if (bitmap) chiudiBitmap(bitmap);
      return;
    }
    inSospeso.delete(id);
    if (errore) p.ko(new Error(String(errore)));
    else p.ok({ bitmap, width, height });
  };
  worker.onerror = (e) => {
    for (const [, p] of inSospeso) p.ko(new Error("worker filtri: " + (e.message || "errore")));
    inSospeso.clear();
    try {
      worker?.terminate();
    } catch {
      /* niente */
    }
    worker = null;
  };
  return worker;
};

const calcolaReale = (bitmap: ImageBitmap, descrittori: Descrittore[]): Promise<Risultato> =>
  new Promise((ok, ko) => {
    const id = ++seq;
    inSospeso.set(id, { ok, ko });
    try {
      ottieniWorker().postMessage({ id, bitmap, descrittori }, [bitmap]);
    } catch (e) {
      // #3: il trasferimento non e' avvenuto → il bitmap e' ancora nostro: chiuderlo.
      inSospeso.delete(id);
      chiudiBitmap(bitmap);
      ko(e);
    }
  });

// ── INSTALLAZIONE (disegno B): un solo `drawImage`, poi si chiude il bitmap. Lo
//    stato in cui `applyFilters` lascia l'immagine, ma calcolato fuori dal
//    thread. `_originalElement` NON si tocca. ──────────────────────────────────
const installaFiltratoReale = (image: any, ris: Risultato): boolean => {
  if (typeof document === "undefined") return false;
  const tela = document.createElement("canvas");
  tela.width = ris.width;
  tela.height = ris.height;
  const ctx = tela.getContext("2d");
  // ⚠️ IL RUNNER POSSIEDE IL RISULTATO e lo chiude lui (in `finally` dopo di me):
  // qui NON si chiude nulla, cosi' l'ownership non e' ambigua e non c'e' doppia
  // chiusura ne' perdita se questo `drawImage` sollevasse.
  if (!ctx) return false;
  ctx.drawImage(ris.bitmap as CanvasImageSource, 0, 0); // legge i pixel; il bitmap lo chiude il runner
  image._element = tela;
  image._filteredEl = tela;
  image._filterScalingX = 1;
  image._filterScalingY = 1;
  if (image.cacheKey && typeof image.removeTexture === "function") {
    try {
      image.removeTexture(image.cacheKey + "_filtered");
    } catch {
      /* niente */
    }
  }
  if (typeof image.set === "function") image.set("dirty", true);
  return true;
};

const installaNeutroReale = (image: any) => {
  image._element = image._originalElement;
  image._filteredEl = null;
  image._filterScalingX = 1;
  image._filterScalingY = 1;
  if (typeof image.set === "function") image.set("dirty", true);
};

const ancoraSulCanvasReale = (canvas: any, image: any): boolean => {
  if (typeof canvas?.contains === "function") return canvas.contains(image, true);
  return image?.canvas === canvas;
};

const attendiFrameReale = (): Promise<void> =>
  new Promise((risolvi) => {
    if (typeof requestAnimationFrame !== "function") {
      setTimeout(risolvi, 0);
      return;
    }
    requestAnimationFrame(() => setTimeout(risolvi, 0));
  });

export interface DipendenzeFiltro {
  ottieniBitmap: (src: CanvasImageSource) => Promise<ImageBitmap>;
  calcola: (bitmap: ImageBitmap, descrittori: Descrittore[]) => Promise<Risultato>;
  installa: (image: any, ris: Risultato) => boolean;
  installaNeutro: (image: any) => void;
  ancoraSulCanvas: (canvas: any, image: any) => boolean;
  chiudiBitmap: (b: unknown) => void;
  render: (canvas: any) => void;
  attendiFrame: () => Promise<void>;
  // Lo stato di elaborazione, iniettabile: cosi' mutex/completamento/errore si
  // provano deterministici (anche il caso in cui `completa` sollevi).
  inCorso: (canvas: any) => boolean;
  avvia: (canvas: any, ancora: any, messaggio: TranslationKey) => boolean;
  completa: (canvas: any) => void;
  errore: (canvas: any, testo: string, riprova: () => void) => void;
  fine: (canvas: any) => void;
}

export const dipendenzeReali = (): DipendenzeFiltro => ({
  ottieniBitmap: (src) => createImageBitmap(src as ImageBitmapSource),
  calcola: calcolaReale,
  installa: installaFiltratoReale,
  installaNeutro: installaNeutroReale,
  ancoraSulCanvas: ancoraSulCanvasReale,
  chiudiBitmap,
  render: (canvas) => canvas.renderAll(),
  attendiFrame: attendiFrameReale,
  inCorso: elaborazioneInCorso,
  avvia: avviaElaborazione,
  completa: completaElaborazione,
  errore: erroreElaborazione,
  fine: fineElaborazione,
});

export type EsitoFiltro = "fatto" | "occupato" | "annullato" | "senza-immagine" | "fallito";

export interface CorsaFiltro {
  canvas: fabric.Canvas | null | undefined;
  ancora: fabric.Object | null | undefined;
  immagini: fabric.Image[];
  /**
   * Costruisce `image.filters` (imposta preset/regolazione/fx SENZA applicare la
   * matematica). ⚠️ Chiamata SOLO dopo che il mutex e' stato acquisito.
   */
  preparaCatena: () => void;
  messaggio: TranslationKey;
  testoErrore: string;
  riprova: () => void;
  /** OBBLIGATORIO: «completata» non si annuncia senza. Atteso, una volta sola. */
  salva: () => void | Promise<void>;
}

// ── ISTANTANEA/ROLLBACK: i campi che una corsa filtri puo' toccare. Copiati per
//    RIFERIMENTO — `preparaCatena` e l'installazione RIASSEGNANO queste
//    proprieta' (non le mutano sul posto), quindi ripristinare il riferimento
//    riporta lo stato esatto di partenza. ─────────────────────────────────────
const CAMPI_STATO = [
  "filters", "filterName", "adjust", "fx",
  "_element", "_filteredEl", "_filterScalingX", "_filterScalingY",
] as const;

const istantanea = (img: any): Record<string, unknown> => {
  const s: Record<string, unknown> = {};
  for (const k of CAMPI_STATO) s[k] = img[k];
  return s;
};

const ripristina = (img: any, snap: Record<string, unknown>) => {
  for (const k of CAMPI_STATO) img[k] = snap[k];
  if (typeof img.set === "function") img.set("dirty", true);
};

/**
 * Applica la catena filtri fuori dal thread, con i tre stati. Non solleva.
 *
 * ⚠️ ATOMICA — o TUTTE le immagini finiscono filtrate-e-salvate, o NESSUNA
 * cambia. Si calcola tutto PRIMA di installare; il commit visivo e' un giro
 * sincrono; a QUALUNQUE fallimento (preparaCatena, worker, installazione,
 * salvataggio) si fa rollback completo dalle istantanee. Un'immagine che diventa
 * STALE viene riportata da sola al suo snapshot, senza filtri preparati residui,
 * mentre le altre proseguono. Il RUNNER possiede ogni risultato e ne chiude il
 * bitmap ESATTAMENTE una volta.
 */
export const applicaFiltriFuoriThread = async (
  o: CorsaFiltro,
  deps: DipendenzeFiltro = dipendenzeReali(),
): Promise<EsitoFiltro> => {
  const { canvas, ancora, immagini } = o;
  if (!canvas || !ancora || immagini.length === 0) return "senza-immagine";

  // #2 — MUTEX PRIMA DELLA MUTAZIONE.
  if (deps.inCorso(canvas)) return "occupato";
  if (!deps.avvia(canvas, ancora, o.messaggio)) return "occupato";

  // Istantanea PRIMA di ogni mutazione (anche di `preparaCatena`).
  const mappa = new Map<any, Record<string, unknown>>();
  for (const img of immagini) mappa.set(img, istantanea(img));
  const calcolati: Array<{ image: any; ris: Risultato; consumato: boolean }> = [];
  const neutri: any[] = [];

  const rollbackTotale = () => {
    for (const [img, snap] of mappa) ripristina(img, snap);
  };
  const rollbackUna = (img: any) => {
    const snap = mappa.get(img);
    if (snap) ripristina(img, snap);
  };
  const chiudiNonConsumati = () => {
    for (const c of calcolati) {
      if (!c.consumato) {
        deps.chiudiBitmap(c.ris.bitmap);
        c.consumato = true;
      }
    }
  };

  try {
    o.preparaCatena(); // muta filters/filterName; se solleva → catch → rollback

    // ── FASE 1: calcolo di TUTTO. Niente installato, nessun `_element` toccato. ──
    for (const image of immagini) {
      if (!deps.ancoraSulCanvas(canvas, image)) {
        rollbackUna(image); // rimossa: torna al suo snapshot, niente filtri residui
        continue;
      }
      const originale = (image as { _originalElement?: CanvasImageSource })._originalElement;
      if (!originale) throw new Error("immagine senza sorgente");
      const descrittori = descrittoriDa(image); // SOLLEVA sui filtri ignoti → rollback totale
      if (descrittori.length === 0) {
        neutri.push(image);
        continue;
      }
      const bitmap = await deps.ottieniBitmap(originale);
      const ris = await deps.calcola(bitmap, descrittori); // il worker chiude il bitmap d'ingresso
      calcolati.push({ image, ris, consumato: false });
    }

    if (calcolati.length === 0 && neutri.length === 0) {
      rollbackTotale();
      deps.fine(canvas);
      return "annullato";
    }

    // ── FASE 2: COMMIT VISIVO. Il runner chiude ogni risultato in `finally`. ──
    let installate = 0;
    for (const image of neutri) {
      if (!deps.ancoraSulCanvas(canvas, image)) {
        rollbackUna(image);
        continue;
      }
      deps.installaNeutro(image);
      installate++;
    }
    for (const c of calcolati) {
      if (!deps.ancoraSulCanvas(canvas, c.image)) {
        // STALE al commit: si scarta il risultato e si riporta l'immagine allo
        // snapshot (niente filtri preparati residui), mentre le altre proseguono.
        deps.chiudiBitmap(c.ris.bitmap);
        c.consumato = true;
        rollbackUna(c.image);
        continue;
      }
      let ok = false;
      try {
        ok = deps.installa(c.image, c.ris);
      } finally {
        // Ownership: il runner chiude il risultato SEMPRE, una volta — anche se
        // `installa` ha sollevato prima di leggerlo.
        deps.chiudiBitmap(c.ris.bitmap);
        c.consumato = true;
      }
      if (!ok) throw new Error("installazione del filtrato non riuscita");
      installate++;
    }

    if (installate === 0) {
      rollbackTotale();
      deps.fine(canvas);
      return "annullato";
    }

    // ── FASE 3: dipingere, salvare. ──
    deps.render(canvas);
    await deps.attendiFrame();
    try {
      await o.salva(); // #1: obbligatorio, atteso, una volta sola
    } catch (e) {
      // (c) salvataggio fallito DOPO l'installazione: rollback totale, cosi'
      // schermo e progetto concordano (niente e' cambiato), e si mostra errore.
      console.error("[filtri] salvataggio non riuscito", e);
      rollbackTotale();
      deps.render(canvas);
      deps.errore(canvas, o.testoErrore, o.riprova);
      return "fallito";
    }

    // #7: «completata» solo DOPO un salvataggio riuscito. Se sollevasse, lo stato
    // diventa errore (non appeso). NIENTE rollback: il lavoro e' gia' salvato.
    try {
      deps.completa(canvas);
    } catch (e) {
      console.error("[filtri] completamento non riuscito", e);
      deps.errore(canvas, o.testoErrore, o.riprova);
      return "fallito";
    }
    return "fatto";
  } catch (errore) {
    chiudiNonConsumati(); // solo i risultati non ancora consumati (niente doppia chiusura)
    rollbackTotale();
    console.error("[filtri]", errore);
    deps.errore(canvas, o.testoErrore, o.riprova);
    return "fallito";
  }
};
