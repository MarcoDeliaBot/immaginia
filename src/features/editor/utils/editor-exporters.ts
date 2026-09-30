// Funzioni di esportazione estratte da use-editor.ts (Marco 23/7: "spezzare in
// moduli i gruppi coesi come le funzioni di export"). Factory con dipendenze
// esplicite (canvas, workspace, autoZoom, ref delle pagine): niente closure sul
// file gigante, tutto testabile. jsPDF e pptxgenjs restano import dinamici.
// ── LE OPZIONI DEI SAVER (voce 290, incarico 105) ──
// Pagine, dimensioni e qualità entrano nelle FIRME del motore. Non hanno UI
// ancora: il pannello è l'incarico 106 — chi non passa opzioni ottiene byte
// per byte il comportamento di prima (default: moltiplicatore 1, qualità 0,92).
// Lettera 464: il predicato sta nella parte leggera — l'esportazione non deve
// tirarsi dietro il disegno del segnaposto solo per riconoscerlo.
import { haSegnaposto } from "@/features/editor/utils/cornici-leggero";
import { fabric } from "fabric";
import type { MutableRefObject } from "react";

import { JSON_KEYS } from "@/features/editor/serialization-keys";
import { downloadFile, sanitizeFilename } from "@/features/editor/utils";
import { esportaPsd } from "@/features/editor/utils/psd-export";
import { isGuide } from "@/features/editor/utils/grid-guides";
import type { PageState } from "@/features/editor/utils/pages";
import { logClientActivity } from "@/lib/activity-client";
import { trackProductEvent } from "@/lib/product-analytics";

export type OpzioniRaster = {
  moltiplicatore?: 1 | 2 | 3;
  /** Solo in [0.5, 1]: fuori intervallo si usa il default (0,92) con un avviso. */
  qualita?: number;
};

export interface ExporterCtx {
  canvas: fabric.Canvas;
  getWorkspace: () => fabric.Object | undefined;
  autoZoom: () => void;
  pagesRef: MutableRefObject<PageState[]>;
  activePageIdRef: MutableRefObject<string>;
  /**
   * Le due porte al ponte delle animazioni (voce 250-F4): servono a `saveGif`
   * per decidere se il documento è animato e per produrre la GIF dell'intero
   * documento riusando l'esportatore del pannello Anima. Opzionali: chi non le
   * passa ottiene solo la GIF della pagina corrente (documento piatto).
   */
  animatedCount?: () => number;
  animGifExport?: (
    durata: number,
    opzioni?: { fps?: number; latoMax?: number },
  ) => Promise<{ url: string; bytes: number; fotogrammi: number } | null>;
}

export interface Exporters {
  /** Esposta per le prove (voce 290/105): le opzioni effettive di un export
   * raster si leggono senza disegnare nulla. */
  generateSaveOptions: (
    multiplier?: number,
    kind?: "png" | "jpg" | "webp",
    qualita?: number | OpzioniRaster,
  ) => Record<string, unknown>;
  savePng: (filename?: string, opzioni?: OpzioniRaster) => void;
  saveSvg: (filename?: string, opzioni?: { trasparente?: boolean }) => void;
  savePngTransparent: (filename?: string, opzioni?: OpzioniRaster) => void;
  saveJpg: (filename?: string, opzioni?: OpzioniRaster) => void;
  /** Torna `false` se il browser non sa produrre WebP: vedi la nota su `saveWebp`. */
  saveWebp: (filename?: string, opzioni?: OpzioniRaster) => boolean;
  savePdf: (
    filename?: string,
    variant?: "standard" | "stampa",
    /** VOCE 19 (pezzo 3): segni di taglio — hanno senso solo in stampa e solo
     * con bleed attivo; il margine lo misura il rettangolo di bleed in tela.
     * VOCE 290 (incarico 105): `pagine` = indici 1-based; assente o vuoto =
     * tutte; gli indici fuori intervallo si ignorano. */
    opzioni?: { segniTaglio?: boolean; pagine?: number[]; comprimi?: boolean; separati?: boolean; documento?: { unita: string; dpi: number } },
  ) => Promise<void>;
  savePsd: (filename?: string) => Promise<void>;
  saveGif: (filename?: string) => Promise<void>;
  savePptx: (filename?: string) => Promise<void>;
  /**
   * L'immagine del foglio come `data:` URL, **senza scaricarla** (2/8).
   *
   * Nasce per la hero, che deve fare due cose che nessun `save*` copre: una
   * fotografia da mostrare nell'anteprima responsive, e i byte da mettere
   * dentro uno zip. Prima l'unico modo di ottenere quei pixel era scaricare un
   * file, cioè far comparire un download all'utente per disegnargli un'anteprima.
   *
   * ⚠️ Passa dallo stesso `withExportObjectsHidden` dei salvataggi, e questo è
   * il punto: guide, note e filigrane spariscono **per lo stesso meccanismo**,
   * non per una seconda regola scritta accanto. Una guida della hero che
   * comparisse nell'anteprima ma non nel PNG (o viceversa) sarebbe un'anteprima
   * che mente.
   *
   * Torna `null` se il browser non sa produrre il formato chiesto — succede col
   * WebP su qualche browser vecchio, e `toDataURL` in quel caso restituisce un
   * PNG **senza dirlo**.
   */
  immagineDataUrl: (
    kind?: "png" | "jpg" | "webp",
    multiplier?: number,
  ) => string | null;
}

/**
 * Il filtro delle pagine del PDF (voce 290, incarico 105).  sono
 * indici 1-based; assente o vuoto = tutte; gli indici fuori intervallo si
 * IGNORANO e se non ne sopravvive nessuno si tornano tutte, con avviso.
 * L'ordine della lista risultante è SEMPRE quello del documento — l'ordine
 * dell'elenco richiesto non conta (un PDF ha le pagine in ordine di lettura).
 * Pura: si prova senza tela né jsPDF.
 */
export const filtraPagine = <T,>(
  tutte: readonly T[],
  pagine?: number[],
): { pagine: T[]; avviso: boolean } => {
  if (!pagine?.length) return { pagine: [...tutte], avviso: false };
  const scelte = tutte.filter((_, i) => pagine.includes(i + 1));
  return scelte.length
    ? { pagine: scelte, avviso: false }
    : { pagine: [...tutte], avviso: true };
};

export const createExporters = (ctx: ExporterCtx): Exporters => {
  const { canvas, getWorkspace, autoZoom, pagesRef, activePageIdRef } = ctx;
  const trackExport = (format: string) =>
    trackProductEvent({
      name: "project_export",
      entityType: "project",
      source: "editor",
      properties: { format, pages: pagesRef.current.length },
    });

  /**
   * I formati che sappiamo produrre, col nome MIME giusto e la qualità giusta.
   *
   * ⚠️ **`jpg` non esiste come tipo MIME**: si scrive `jpeg`. Chiedere
   * «image/jpg» a un canvas non produce un errore — produce silenziosamente un
   * **PNG**, ed è esattamente il difetto che c'era qui (26/7): `generateSaveOptions`
   * aveva `format: "png"` fisso, quindi «Salva JPG» scaricava un PNG chiamato
   * `.jpg`. File tre-cinque volte più pesanti del dovuto, e rifiutati da alcuni
   * programmi che leggono l'intestazione invece dell'estensione.
   *
   * La qualità 0,92 per JPG e WebP è il compromesso standard: sotto si vedono
   * gli artefatti sui bordi del testo, sopra il file cresce senza che l'occhio
   * ne guadagni.
   */
  const FORMATS = {
    png: { format: "png", quality: 1 },
    jpg: { format: "jpeg", quality: 0.92 },
    webp: { format: "webp", quality: 0.92 },
  } as const;

  let avvisoQualitaDato = false;
  /** La qualità richiesta, o il default del formato se assente o fuori range
   * (fuori range: un `console.warn` una volta per sessione di build, non un errore). */
  const qualitaEffettiva = (q: number | undefined, defaultDelFormato: number): number => {
    if (q === undefined) return defaultDelFormato;
    if (q >= 0.5 && q <= 1) return q;
    if (!avvisoQualitaDato) {
      console.warn("qualità di export fuori intervallo [0.5, 1]: uso il default");
      avvisoQualitaDato = true;
    }
    return defaultDelFormato;
  };

  const generateSaveOptions = (
    multiplier = 1,
    kind: keyof typeof FORMATS = "png",
    qualita?: number | OpzioniRaster,
  ) => {
    const qRichiesta = typeof qualita === "object" ? qualita?.qualita : qualita;
    const { width, height, left, top } = getWorkspace() as fabric.Rect;

    return {
      name: "Image",
      quality: qualitaEffettiva(qRichiesta, FORMATS[kind].quality),
      format: FORMATS[kind].format,
      multiplier,
      width,
      height,
      left,
      top,
    };
  };

  // Guide, note e oggetti disattivati dall'utente non devono finire negli
  // export. Le filigrane "solo export", al contrario, vengono rivelate per il
  // tempo strettamente necessario. Ogni `visible` originale è poi ripristinato.
  const withExportObjectsHidden = <T,>(fn: () => T): T => {
    const changed = canvas.getObjects().flatMap((object) => {
      const custom = object as any;
      const mustHide =
        isGuide(object) ||
        custom.name === "note" ||
        custom.showInExport === false;
      const target = mustHide
        ? false
        : custom.isWatermark && custom.watermarkMode === "export"
          ? true
          : object.visible;
      return target !== object.visible
        ? [{ object, visible: object.visible, target }]
        : [];
    });
    changed.forEach(({ object, target }) => object.set({ visible: target }));

    // VOCE 187: il segnaposto «qui va una foto» dice un lavoro da fare, non un
    // contenuto: nell'export non ci va. La cornice resta, il segno no.
    const segnaposto = canvas
      .getObjects()
      .filter(haSegnaposto)
      .map((object) => ({ object, fill: object.fill }));
    segnaposto.forEach(({ object }) => object.set({ fill: "" }));

    canvas.renderAll();
    try {
      return fn();
    } finally {
      segnaposto.forEach(({ object, fill }) => object.set({ fill }));
      changed.forEach(({ object, visible }) => object.set({ visible }));
      canvas.renderAll();
    }
  };

  const savePng = (filename?: string, opzioni?: OpzioniRaster) => {
    const options = generateSaveOptions(opzioni?.moltiplicatore, undefined, opzioni?.qualita);

    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    const dataUrl = withExportObjectsHidden(() => canvas.toDataURL(options));

    if (!downloadFile(dataUrl, "png", filename)) return;
    logClientActivity("export.png");
    trackExport("png");
    autoZoom();
  };

  // SVG VETTORIALE VERO (#65) — prima scaricava un PNG rinominato .svg.
  // Gratis da noi, Canva lo tiene nel piano Pro.
  const saveSvg = (
    filename?: string,
    opzioni?: { trasparente?: boolean },
  ) => {
    const ws = getWorkspace() as fabric.Rect;

    // VOCE 297 (242): con `trasparente` il fondo del foglio si toglie per la
    // foto e si rimette dopo (l'idioma di savePngTransparent, qui sotto).
    const fondoPrima = ws.fill;
    const senzaFondo = opzioni?.trasparente === true;
    if (senzaFondo) ws.set({ fill: "" });

    const svg = withExportObjectsHidden(() =>
      (canvas as any).toSVG({
        width: `${ws.width ?? 0}`,
        height: `${ws.height ?? 0}`,
        viewBox: {
          x: ws.left ?? 0,
          y: ws.top ?? 0,
          width: ws.width ?? 0,
          height: ws.height ?? 0,
        },
      }),
    );
    if (senzaFondo) ws.set({ fill: fondoPrima });

    const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    if (!downloadFile(dataUrl, "svg", filename)) return;
    logClientActivity("export.svg");
    trackExport("svg");
  };

  // PNG con sfondo TRASPARENTE (#65) — anche questo Pro da Canva, gratis qui
  const savePngTransparent = (filename?: string, opzioni?: OpzioniRaster) => {
    const options = generateSaveOptions(opzioni?.moltiplicatore, undefined, opzioni?.qualita);

    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    const ws = getWorkspace();
    const prevFill = ws?.fill;
    const prevShadow = ws?.shadow;
    ws?.set({ fill: "", shadow: undefined });

    const dataUrl = withExportObjectsHidden(() => canvas.toDataURL(options));

    ws?.set({ fill: prevFill, shadow: prevShadow as fabric.Shadow });
    canvas.renderAll();
    // suffisso distintivo: altrimenti ha lo stesso nome del PNG normale e,
    // scaricandoli entrambi, il browser li confonde con un "(1)" finale
    if (!downloadFile(dataUrl, "png", `${sanitizeFilename(filename)}-trasparente`))
      return;
    logClientActivity("export.png-transparent");
    trackExport("png-transparent");
    autoZoom();
  };

  const saveJpg = (filename?: string, opzioni?: OpzioniRaster) => {
    const options = generateSaveOptions(opzioni?.moltiplicatore, "jpg", opzioni?.qualita);

    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    const dataUrl = withExportObjectsHidden(() => canvas.toDataURL(options));

    if (!downloadFile(dataUrl, "jpg", filename)) return;
    logClientActivity("export.jpg");
    trackExport("jpg");
    autoZoom();
  };

  /**
   * WebP (26/7): stessa immagine, circa il 30% di peso in meno a parità di
   * qualità. È il formato che i siti vogliono oggi, e lo producono tutti tranne
   * noi — ma il canvas del browser lo fa nativamente, quindi costava un'ora.
   *
   * Se il browser non lo sapesse produrre tornerebbe un PNG **senza dirlo**:
   * per questo si controlla il tipo del data URL invece di fidarsi. Meglio un
   * messaggio onesto che un file col nome sbagliato — che è esattamente il
   * difetto trovato oggi sul JPG.
   */
  const saveWebp = (filename?: string, opzioni?: OpzioniRaster): boolean => {
    const options = generateSaveOptions(opzioni?.moltiplicatore, "webp", opzioni?.qualita);

    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    const dataUrl = withExportObjectsHidden(() => canvas.toDataURL(options));
    autoZoom();

    if (!dataUrl.startsWith("data:image/webp")) return false;

    // ⚠️ `false`, non un `return` nudo: questa funzione promette un booleano
    // e chi la chiama lo legge. `undefined` avrebbe significato «il browser
    // non sa fare WebP» — un guasto inventato al posto di un divieto.
    if (!downloadFile(dataUrl, "webp", filename)) return false;
    logClientActivity("export.webp");
    trackExport("webp");
    return true;
  };

  // PDF (#28/#65): variante "standard" = risoluzione schermo, leggera, per
  // documenti/email. Variante "stampa" = stessa cosa ma a moltiplicatore ×3,
  // nitida anche su carta — differenza reale, non solo estetica nel menu.
  const savePdf = async (
    filename?: string,
    variant: "standard" | "stampa" = "standard",
    opzioni?: {
      segniTaglio?: boolean;
      pagine?: number[];
      /** VOCE 297 (242): pagine in JPEG 0,85 invece di PNG. */
      comprimi?: boolean;
      /** VOCE 297 (242): un PDF per pagina, in uno ZIP unico. */
      separati?: boolean;
      /** 288/184 FASE 3 (374): chi è il documento — ai PDF carta dà unità e
       *  densità perché la resa esca alla qualità del documento. */
      documento?: { unita: string; dpi: number };
    },
  ) => {
    const multiplier = variant === "stampa" ? 3 : 1;
    // VOCE 19 (pezzo 3): il margine dei segni È il bleed già in tela (voce
    // 267): il rettangolo-guida attorno al foglio ne porta la misura, e dalla
    // sua larghezza la si ricava — nessuno stato nuovo, nessuna sincronizzazione.
    const rettBleed = canvas
      .getObjects()
      .find((o) => (o as { bleed?: boolean }).bleed) as fabric.Rect | undefined;
    const foglio = getWorkspace() as fabric.Rect;
    const bleedPx =
      variant === "stampa" && rettBleed && foglio
        ? Math.max(
            0,
            Math.round(
              ((rettBleed.width ?? 0) * (rettBleed.scaleX ?? 1) -
                (foglio.width ?? 0) * (foglio.scaleX ?? 1)) /
                2,
            ),
          )
        : 0;
    const conSegni =
      variant === "stampa" && opzioni?.segniTaglio === true && bleedPx > 0;

    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    // jsPDF pesa parecchio (~350KB minificati) e serve SOLO all'export PDF:
    // import dinamico, così non gonfia il bundle iniziale dell'editor.
    const { buildEditorPagesPdf } = await import(
      "@/features/editor/utils/editor-pdf-export"
    );
    const scelte = filtraPagine(pagesRef.current, opzioni?.pagine);
    if (scelte.avviso)
      console.warn("pagine di export fuori intervallo: esporto tutte");
    // VOCE 297 (242): «Separati» = un PDF per pagina dentro uno ZIP unico
    // (N download a raffica farebbero scattare il blocco del browser).
    if (opzioni?.separati === true) {
      const { default: JSZip } = await import("jszip");
      const zip = new JSZip();
      const base = sanitizeFilename(filename);
      for (let i = 0; i < scelte.pagine.length; i++) {
        const pdfUno = await buildEditorPagesPdf({
          canvas,
          workspace: getWorkspace() as fabric.Object,
          pages: [scelte.pagine[i]],
          activePageId: activePageIdRef.current,
          multiplier,
          segniTaglio: conSegni,
          bleedPx: conSegni ? bleedPx : 0,
          comprimi: opzioni?.comprimi === true,
          documento: opzioni?.documento,
        });
        zip.file(`${base}-${i + 1}.pdf`, pdfUno.output("arraybuffer"));
      }
      const zipBlob = await zip.generateAsync({ type: "blob" });
      const zipUrl = URL.createObjectURL(zipBlob);
      // lo scaricamento passa dall'IMBUTO classificato (downloadFile): la
      // via manuale con <a> a mano era la via non classificata che il
      // test dell'inventario ha beccato
      downloadFile(zipUrl, "zip", `${base}-pagine`);
      logClientActivity("export.pdf", undefined, "separati");
      trackExport("pdf-separati");
      autoZoom();
      return;
    }

    const pdf = await buildEditorPagesPdf({
      canvas,
      workspace: getWorkspace() as fabric.Object,
      pages: scelte.pagine,
      activePageId: activePageIdRef.current,
      multiplier,
      segniTaglio: conSegni,
      bleedPx: conSegni ? bleedPx : 0,
      comprimi: opzioni?.comprimi === true,
      documento: opzioni?.documento,
    });

    const base = sanitizeFilename(filename);
    pdf.save(`${variant === "stampa" ? `${base}-stampa` : base}.pdf`);
    logClientActivity("export.pdf", undefined, variant);
    trackExport(variant === "stampa" ? "pdf-print" : "pdf");

    autoZoom();
  };

  // Presentazioni V2: export PowerPoint vero (tutte le pagine, testo
  // modificabile). Il grosso vive in utils/pptx-export.ts (dynamic import:
  // pptxgenjs pesa ~400KB e non deve gonfiare il bundle dell'editor).
  const savePptx = async (filename?: string) => {
    const currentJson = JSON.stringify(canvas.toJSON(JSON_KEYS));
    const pages = pagesRef.current.map((p) =>
      p.id === activePageIdRef.current ? { ...p, json: currentJson } : p,
    );
    const { exportPagesToPptx } = await import(
      "@/features/editor/utils/pptx-export"
    );
    await exportPagesToPptx({
      pages: pages.map((p) => ({ json: p.json })),
      fileName: `${sanitizeFilename(filename)}.pptx`,
    });
    logClientActivity("export.pptx");
    trackExport("pptx");
  };

  // PSD a livelli (voce 240): l'altra metà dell'import della 29b. Il modulo
  // si carica SOLO qui, come jsPDF e pptxgenjs — l'editor non lo paga.
  // I limiti violati (foglio enorme, troppi livelli) escono come
  // `PsdExportError`: chi chiama mostra la frase giusta, qui non si mentisce.
  const savePsd = async (filename?: string) => {
    const { esportaPsd } = await import("@/features/editor/utils/psd-export");
    const buffer = await esportaPsd(canvas, getWorkspace() as fabric.Object);
    // Blob → data URL: il downloadFile accetta solo data URL, e il PSD è
    // binario — la conversione passa da FileReader.
    const blob = new Blob([buffer as unknown as BlobPart], {
      type: "image/vnd.adobe.photoshop",
    });
    const dataUrl = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsDataURL(blob);
    });
    const scaricato = downloadFile(dataUrl, "psd", filename);
    if (scaricato) {
      logClientActivity("export.psd", undefined, `${blob.size} bytes`);
      trackExport("psd");
    }
    autoZoom();
  };

  /**
   * GIF (annesso alla voce 65 — PROMPT 4 di Marco, 29/8): il menu Esporta non
   * offriva il formato che l'editor produce già dal pannello Anima (il
   * codificatore LZW di `lib/gif-encoder.ts`, release 55). Due strade:
   *  · documento ANIMATO → la GIF animata dell'intero documento, riusando
   *    `animGifExport` (lo stesso motore dell'Anima, caricamento pigro);
   *  · documento PIATTO → la pagina corrente come GIF ferma: un fotogramma
   *    solo, codificato dallo stesso motore.
   * Il file passa dall'imbuto `downloadFile` come tutti gli altri (voce 105:
   * in demo l'imbuto è chiuso) e il log `export.gif` esce SOLO se il download
   * è davvero partito — lo stesso contratto di PNG e JPG.
   */
  const saveGif = async (filename?: string): Promise<void> => {
    const { quantizza, codificaGif } = await import("@/lib/gif-encoder");

    let blob: Blob | null = null;

    const animato = (ctx.animatedCount?.() ?? 0) > 0 && Boolean(ctx.animGifExport);
    if (animato && ctx.animGifExport) {
      // La durata è la più lunga fra le animazioni del foglio (ingresso+uscita):
      // tagliarla col default perderebbe le uscite. Minimo 2 s.
      let durata = 0;
      for (const o of canvas.getObjects()) {
        const a = (o as unknown as { anim?: { delay?: number; duration?: number } }).anim;
        if (!a) continue;
        durata = Math.max(durata, (a.delay ?? 0) + (a.duration ?? 0));
      }
      const esito = await ctx.animGifExport(Math.max(2, Math.ceil(durata)));
      // Stessa guardia del pannello Anima: una GIF da pochi byte non è una GIF.
      if (esito && esito.bytes >= 200) {
        blob = await fetch(esito.url).then((r) => r.blob());
        URL.revokeObjectURL(esito.url);
      }
    }

    if (!blob) {
      // Documento piatto (o animazione non riuscita): la pagina corrente come
      // GIF ferma — ridisegnata senza vista e senza segnaposto, come il PNG.
      canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
      const ws = getWorkspace() as fabric.Object;
      const w = Math.round(ws?.width ?? canvas.getWidth());
      const h = Math.round(ws?.height ?? canvas.getHeight());
      const scala = Math.min(1, 1080 / Math.max(w, h));
      const larghezza = Math.max(1, Math.round(w * scala));
      const altezza = Math.max(1, Math.round(h * scala));
      const tela = document.createElement("canvas");
      tela.width = larghezza;
      tela.height = altezza;
      const c2 = tela.getContext("2d", { willReadFrequently: true });
      const el = (canvas as unknown as { lowerCanvasEl?: HTMLCanvasElement }).lowerCanvasEl;
      if (!c2 || !el) return;
      withExportObjectsHidden(() => {
        c2.drawImage(el, 0, 0, larghezza, altezza);
      });
      const dati = c2.getImageData(0, 0, larghezza, altezza);
      const q = quantizza(dati.data);
      const byte = codificaGif({
        larghezza,
        altezza,
        fotogrammi: [
          {
            indici: q.indici,
            tavolozza: q.tavolozza,
            ritardoMs: 100,
            indiceTrasparente: q.indiceTrasparente,
          },
        ],
      });
      blob = new Blob([byte as unknown as BlobPart], { type: "image/gif" });
    }

    // Blob → data URL: il downloadFile accetta solo data URL, e la GIF è
    // binaria — la stessa conversione del PSD via FileReader.
    const dataUrl = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsDataURL(blob as Blob);
    });
    if (!downloadFile(dataUrl, "gif", filename)) return;
    logClientActivity("export.gif");
    trackExport("gif");
    autoZoom();
  };

  const immagineDataUrl = (
    kind: "png" | "jpg" | "webp" = "png",
    multiplier = 1,
  ): string | null => {
    const options = generateSaveOptions(multiplier, kind);
    const precedente = canvas.viewportTransform;
    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    const dataUrl = withExportObjectsHidden(() => canvas.toDataURL(options));
    // ⚠️ SI RIMETTE LA VISTA COM'ERA, e non è un dettaglio: gli altri `save*`
    // possono permettersi `autoZoom()` perché l'utente ha appena chiesto un
    // file e un riadattamento non stona. Qui l'immagine serve a un'anteprima
    // laterale: far saltare lo zoom del foglio a ogni anteprima sarebbe un
    // effetto collaterale che nessuno ha chiesto.
    if (precedente) canvas.setViewportTransform(precedente);
    canvas.requestRenderAll();
    // `toDataURL` con un formato che il browser non conosce non fallisce:
    // restituisce un PNG. Chi ha chiesto WebP deve poterlo sapere.
    const atteso = kind === "jpg" ? "image/jpeg" : `image/${kind}`;
    return dataUrl.startsWith(`data:${atteso}`) ? dataUrl : null;
  };

  return {
    generateSaveOptions,
    savePng,
    saveSvg,
    savePngTransparent,
    saveJpg,
    saveWebp,
    savePdf,
    savePsd,
    saveGif,
    savePptx,
    immagineDataUrl,
  };
};
