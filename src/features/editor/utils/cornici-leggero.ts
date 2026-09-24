// ─────────────────────────────────────────────────────────────────────────────
// LA PARTE LEGGERA DELLE CORNICI (lettera 463 — le cornici a richiesta).
//
// Il motore delle cornici (`editor-frames.ts`, con `forma-in-cornice.ts` e il
// carico di Fabric che tira) stava nel pacchetto principale dell'editor e si
// scaricava a OGNI apertura, anche nei progetti che non ne hanno mai avuta
// una. Da oggi il motore parte con `import()` solo quando serve — apertura di
// un progetto che contiene cornici, o primo gesto su una cornice — e qui
// resta il solo insieme che deve rispondere SUBITO, senza aspettare:
//
//   · i PREDICATI: il menu contestuale e il trascinamento devono sapere
//     all'istante se l'oggetto è una cornice o può diventarlo;
//   · i LETTORI di stato del pannello (c'è una cornice? c'è la foto? a che
//     zoom?) — sono letture di proprietà dell'oggetto, non geometria;
//   · il CARICATORE UNICO, memorizzato: il modulo pesante si scarica una
//     volta sola per pagina, qualunque sia il gesto che lo chiama;
//   · l'API LENTA: le stesse porte di `createAllFrameTools` — le azioni
//     aspettano il caricamento e poi agiscono, i predicati e i lettori
//     restano sincroni. Il contratto verso chi chiama cambia solo in questo:
//     le azioni tornano una promessa (vedi `types.ts`).
//
// Zero import da Fabric (solo tipi, cancellati a compile). L'unica eccezione
// è `getFrameName` (le cornici maschere), già nel pacchetto per il pannello
// proprietà: qui non costa un byte in più. La geometria vera sta dove stava:
// `frame-fit.ts` e `forma-in-cornice.ts`.
import { getFrameName } from "@/features/editor/utils/frames";
// ─────────────────────────────────────────────────────────────────────────────

/** Riconoscere una cornice è guardare una bandierina che l'oggetto porta
 *  addosso (messa da `addEmptyFrame`/`trasformaInCornice`): niente moduletti,
 *  niente geometria. Il parametro è `unknown` di proposito: ogni oggetto del
 *  canvas arriva qui, e la bandierina o c'è o non c'è. */
export const isPictureFrame = (object: unknown): boolean =>
  Boolean((object as { isFrame?: boolean } | null | undefined)?.isFrame);

// ── LA PROMOZIONE: chi può diventare cornice ─────────────────────────────────
// (da `forma-in-cornice.ts`, che le geometrie se le porta ora nel pesante.)

/** I tipi che possono diventare cornice. Fuori: `image` (è già una foto),
 *  i testi, i gruppi (dove i figli decidono). */
export const TIPI_PROMUOVIBILI = [
  "polygon",
  "path",
  "rect",
  "ellipse",
  "circle",
] as const;

export const promuovibile = (tipo: string): boolean =>
  (TIPI_PROMUOVIBILI as readonly string[]).includes(tipo);

export interface FiglioGruppoSvg {
  type?: string;
  /** I comandi del tracciato, come li conserva Fabric: ["M", x, y, ...]. */
  path?: unknown;
}

export const eGruppoSvgPromuovibile = (
  figli: readonly FiglioGruppoSvg[],
): boolean =>
  figli.length > 0 &&
  figli.every(
    (f) =>
      f.type === "path" &&
      Array.isArray(f.path) &&
      (f.path as unknown[]).length >= 2 &&
      // gli archi («A») non si trasformano con una matrice affine: un SVG che
      // li usa resta fuori portata finché la conversione non esiste
      !(f.path as unknown[]).some(
        (comando) => String((comando as (string | number)[])[0]).toUpperCase() === "A",
      ),
  );

// ── IL CARICATORE UNICO ─────────────────────────────────────────────────────
type CorniciPesanti = typeof import("./editor-frames");
let promessa: Promise<CorniciPesanti> | null = null;

/** Il modulo pesante, scaricato UNA volta sola per pagina: primo chiamante
 *  avvia il download, tutti gli altri si agganciano alla stessa promessa. */
export const caricaCornici = (): Promise<CorniciPesanti> =>
  (promessa ??= import("./editor-frames"));

// ── I LETTORI SINCRONI del pannello cornici ─────────────────────────────────
// Rispondono come `getFrameState`/`getFrameZoom`/`getFrameKey` di
// `editor-frames.ts`, leggendo le proprietà che l'oggetto porta addosso: il
// pannello chiama questi durante il render, e il render non può aspettare un
// `import()`.
type LetturaCornice = {
  isFrame?: boolean;
  objectId?: string;
  frameImageSrc?: string;
  frameImageSize?: { width?: number; height?: number };
  width?: number;
  height?: number;
  framePlacement?: { scale?: number };
};

const attiva = (canvas: { getActiveObject?: () => unknown }): LetturaCornice | null =>
  (canvas.getActiveObject?.() as LetturaCornice | undefined) ?? null;

/** C'è una cornice selezionata, e ha già una foto dentro? */
export const statoCorniceDi = (
  canvas: { getActiveObject?: () => unknown },
): { frame: boolean; photo: boolean } => {
  const frame = attiva(canvas);
  return { frame: isPictureFrame(frame), photo: Boolean(frame?.frameImageSrc) };
};

/** L'identità della cornice selezionata: serve a rimontare i comandi. */
export const chiaveCorniceDi = (
  canvas: { getActiveObject?: () => unknown },
): string => attiva(canvas)?.objectId ?? "";

/** Il fattore da mostrare nel cursore: 1 = coperta esatta.
 *  È `zoomOf` di `frame-fit.ts` inline (`placement.scale / coverScale`): qui
 *  servono le quattro righe di aritmetica, non il modulo della geometria. */
export const zoomCorniceDi = (
  canvas: { getActiveObject?: () => unknown },
): number => {
  const frame = attiva(canvas);
  const image = frame?.frameImageSize;
  if (!frame || !image?.width || !image.height) return 1;
  // Le stesse guardie di `safe()` in `frame-fit.ts`: una misura degenerata
  // vale uno, mai zero (una divisione per zero sarebbe un cursore a Infinity).
  const largo = (frame.width ?? 1) > 0 ? (frame.width as number) : 1;
  const alto = (frame.height ?? 1) > 0 ? (frame.height as number) : 1;
  const copre = Math.max(largo / image.width, alto / image.height);
  return (frame.framePlacement?.scale ?? 1) / copre;
};

// ── L'API LENTA ─────────────────────────────────────────────────────────────
export interface OpzioniCornici {
  canvas: { getActiveObject?: () => unknown; getObjects?: () => unknown[] };
  save: (skip?: boolean) => void;
  selectedObjects: unknown[];
  // `never`: chi passa la sua funzione (per esempio su `fabric.Object`) ci
  // resta compatibile — un accettatore di `never` li accetta tutti.
  isLocked: (object: never) => boolean;
}

// I metodi-AZIONE: aspettano il modulo e poi agiscono. I lettori e i
// predicati non sono qui — stanno sopra, sincroni. Uno per uno, con la firma
// concreta del metodo: niente tipi generici da allineare fra leggero e
// pesante, il compilatore vede ogni porta da sola.
type StrumentiCornici = ReturnType<CorniciPesanti["createAllFrameTools"]>;

/** Le porte delle cornici per l'API dell'editor. Stessi nomi, stesso contratto
 *  — cambia solo che le azioni tornano una promessa che SI RISOLVE dopo aver
 *  agito, non prima (vedi `types.ts`). */
export const corniciApiLenta = (opts: OpzioniCornici) => {
  const strumenti = (m: CorniciPesanti): StrumentiCornici =>
    m.createAllFrameTools(
      opts as unknown as Parameters<CorniciPesanti["createAllFrameTools"]>[0],
    );

  return {
    isPictureFrame,
    getFrameState: () => statoCorniceDi(opts.canvas),
    getFrameZoom: () => zoomCorniceDi(opts.canvas),
    getFrameKey: () => chiaveCorniceDi(opts.canvas),
    // Le cornici MASCHERANTI leggono il nome dal modulo `frames.ts`, che il
    // pacchetto principale porta già per il pannello proprietà: qui non costa
    // un byte in più. Come prima, si legge la PRIMA delle selezionate.
    getImageFrame: () => getFrameName(opts.selectedObjects[0] as never),
    addEmptyFrame: async (
      ...args: Parameters<StrumentiCornici["addEmptyFrame"]>
    ) => strumenti(await caricaCornici()).addEmptyFrame(...args),
    fillFrameWithImage: async (
      ...args: Parameters<StrumentiCornici["fillFrameWithImage"]>
    ) => strumenti(await caricaCornici()).fillFrameWithImage(...args),
    riempiGruppoCornici: async (
      ...args: Parameters<StrumentiCornici["riempiGruppoCornici"]>
    ) => strumenti(await caricaCornici()).riempiGruppoCornici(...args),
    trasformaInCornice: async (
      ...args: Parameters<StrumentiCornici["trasformaInCornice"]>
    ) => strumenti(await caricaCornici()).trasformaInCornice(...args),
    panFrameImage: async (
      ...args: Parameters<StrumentiCornici["panFrameImage"]>
    ) => strumenti(await caricaCornici()).panFrameImage(...args),
    zoomFrameImage: async (
      ...args: Parameters<StrumentiCornici["zoomFrameImage"]>
    ) => strumenti(await caricaCornici()).zoomFrameImage(...args),
    clearFrameImage: async (
      ...args: Parameters<StrumentiCornici["clearFrameImage"]>
    ) => strumenti(await caricaCornici()).clearFrameImage(...args),
    setImageFrame: async (
      ...args: Parameters<StrumentiCornici["setImageFrame"]>
    ) => strumenti(await caricaCornici()).setImageFrame(...args),
    bakeFrameResize: async (
      ...args: Parameters<StrumentiCornici["bakeFrameResize"]>
    ) => strumenti(await caricaCornici()).bakeFrameResize(...args),
    fillEmptyFrames: async (
      ...args: Parameters<StrumentiCornici["fillEmptyFrames"]>
    ) => strumenti(await caricaCornici()).fillEmptyFrames(...args),
    swapFrameImages: async (
      ...args: Parameters<StrumentiCornici["swapFrameImages"]>
    ) => strumenti(await caricaCornici()).swapFrameImages(...args),
  };
};
