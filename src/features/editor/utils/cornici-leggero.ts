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

// ── LA PARTE LEGGERA DEI SEGNAPOSTO (lettera 464 — i segnaposto a richiesta)
//
// I dieci colori del capitolato voce 243, il tipo e il predicato sono l'unica
// cosa che serve FUORI dal gesto «inserisci cornice»: l'esportazione deve
// sapere quali cornici mostrano il segnaposto (per non stamparlo), il
// pannello lo disegna in anteprima, il pannello proprietà lo legge. Sono
// stringhe e una bandierina: zero import runtime, zero Fabric. Il DISEGNO
// resta nel modulo pesante (`frame-placeholder.ts`), che qui non si tocca —
// importarlo qui sarebbe rimetterlo nel pacchetto principale.
//
// ── LA PALETTE DEL CAPITOLATO (voce 243) — azzurro polveroso, niente grigi ──
/** Fondo in alto alla sfumatura: quasi bianco, freddo. */
export const SEGNAPOSTO_SFONDO_ALTO = "#F7FBFF";
/** Fondo in basso: l'azzurro leggermente più pieno. */
export const SEGNAPOSTO_SFONDO_BASSO = "#EEF5FF";
/** Il fondo «piatto» di ripiego (anteprime e primi istanti): metà sfumatura. */
export const SEGNAPOSTO_SFONDO = "#F3F9FF";
/** Il bordo tratteggiato della cornice vuota. */
export const SEGNAPOSTO_BORDO = "#8CB8F5";
/** L'inchiostro del pittogramma: azzurro medio, leggibile sul quasi-bianco. */
export const SEGNAPOSTO_INCHIOSTRO = "#7DA8EE";
/** Il testo forte dell'invito (titolo): navy profondo, mai nero puro. */
export const SEGNAPOSTO_TESTO_FORTE = "#173A78";
/** Il testo secondario dell'invito. */
export const SEGNAPOSTO_TESTO_MUTO = "#667399";
/** Il riempimento pallido dell'illustrazione. */
export const SEGNAPOSTO_RIPIENO = "#DCEAFE";
/** Il «+» del pulsante circolare: il blu della funzione «aggiungi immagine»
    (il viola resta il colore di selezione, non tocca questa funzione). */
export const SEGNAPOSTO_PIU = "#3972CB";
/** Le stelle filanti attorno al gruppo. */
export const SEGNAPOSTO_STELLA = "#A9C9FA";

export type CorniceConSegnaposto = import("fabric").fabric.Object & {
  framePlaceholder?: boolean;
};

/** La cornice sta mostrando il segnaposto (e non una foto)? */
export const haSegnaposto = (o: unknown): boolean =>
  Boolean((o as CorniceConSegnaposto | null | undefined)?.framePlaceholder);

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

/**
 * La fabbrica del caricatore: memorizza la promessa del modulo pesante, ma
 * DIMENTICA un fallimento (lettera 464). Prima il caricatore teneva per sempre
 * anche una promessa RIFIUTATA: una rete caduta — o una pubblicazione che ha
 * cambiato il chunk mentre la pagina era aperta — condannava al silenzio ogni
 * gesto dopo, fino al ricaricamento della pagina. Ora il rigetto torna al
 * chiamante (il catch qui non ingoia niente: è solo il segno dell'oblio) e il
 * gesto dopo riprova il download.
 *
 * Fabbrica, e non una variabile con dentro l'oblio, perché le prove vogliono
 * il loro caricatore: `caricaCornici = creaCaricatore(() => import(...))` è
 * l'unico punto in cui il vero si monta.
 */
export const creaCaricatore = <T>(
  importa: () => Promise<T>,
): (() => Promise<T>) => {
  let promessa: Promise<T> | null = null;
  return () => {
    if (!promessa) {
      const tentativo = importa();
      promessa = tentativo;
      tentativo.catch(() => {
        if (promessa === tentativo) promessa = null;
      });
    }
    return promessa;
  };
};

/** Il modulo pesante, scaricato UNA volta sola per pagina: primo chiamante
 *  avvia il download, tutti gli altri si agganciano alla stessa promessa —
 *  salvo che non sia finita male: allora si riscarica. */
export const caricaCornici = creaCaricatore(() => import("./editor-frames"));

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

// ── IL CABLAGGIO DEI GESTI (lettera 463-bis) ────────────────────────────────
//
// La logica cornici di `use-canvas-events` vive qui, in forma pura: la tela,
// il salvataggio, la coda di `object:modified` e il caricatore entrano da
// fuori (il caricatore si può sostituire nelle prove). Il contratto:
//
//   (a) `attachFramePan` gira AL MASSIMO una volta per gancio montato, anche
//       se N cornici arrivano nello stesso ciclo di `loadFromJSON`: la guardia
//       si alza in modo SINCRONO alla prima richiesta, non nel `.then`;
//   (b) dopo `smonta` nessun aggancio tardivo: il `.then` guarda una
//       bandierina, e `smonta` stacca esattamente ciò che è stato agganciato;
//   (c) cornice modificata: `bakeFrameResize` true = finito (salva da sé);
//       false = spostata o ruotata senza ridimensionare → NULLA da incorporare
//       ma il gesto è accaduto: gira la coda, che salva (com'era su
//       `7b33b9a4`, difetto 2 della 463);
//   (d) foto modificata in un progetto con cornici: `assorbiFotoNellaCella`
//       true = finita; false = gira la coda (com'era e com'è);
//   (e) progetto senza cornici: aggiungere o modificare oggetti che non sono
//       cornici non chiama MAI il caricatore.
import type { fabric } from "fabric";

// Il cablaggio usa solo TRE pezzi del modulo pesante: questo è il suo
// contratto minimo, e nelle prove un finto modulo con questi tre basta.
type ModuloCorniciMinimo = Pick<
  CorniciPesanti,
  "attachFramePan" | "bakeFrameResize" | "assorbiFotoNellaCella"
>;

export const cablaCornici = (
  canvas: Parameters<CorniciPesanti["attachFramePan"]>[0],
  save: (skip?: boolean) => void,
  coda: (event: fabric.IEvent) => void,
  carica: () => Promise<ModuloCorniciMinimo> = caricaCornici as unknown as () => Promise<ModuloCorniciMinimo>,
) => {
  // (a) La richiesta del modulo si segna SUBITO, in modo sincrono: il `.then`
  // non decide più se agganciare, trova solo la risposta.
  let richiesto = false;
  // (b) Il gancio può smontarsi prima che il modulo arrivi (cambio pagina):
  // la bandierina blocca gli agganci tardivi, che non si staccherebbero mai.
  let smontato = false;
  let stacca: (() => void) | null = null;

  const agganciaPan = (): void => {
    if (richiesto || smontato) return;
    richiesto = true;
    void carica().then((m) => {
      if (smontato) return;
      stacca = m.attachFramePan(canvas, save);
    });
  };
  // Lettura leggera: è la bandierina che `addEmptyFrame`/`trasformaInCornice`
  // mettono sull'oggetto. Nessun modulo pesante per saperlo.
  const haCornici = (): boolean => canvas.getObjects().some((o) => isPictureFrame(o));

  return {
    /** All'apertura del progetto: se ha già cornici, aggancia il pan (e solo
     *  allora arriva il modulo pesante). */
    avvia: (): void => {
      if (haCornici()) agganciaPan();
    },
    /** `object:added`: alla prima cornice aggancia il pan (dopo l'id). */
    suAggiunto: (event: fabric.IEvent): void => {
      if (event.target && isPictureFrame(event.target)) agganciaPan();
    },
    /** `object:modified`: risponde `true` se l'evento è roba delle cornici
     *  (e allora ha già fatto tutto, coda compresa quando serve); `false` se
     *  la catena normale deve proseguire. */
    suModificato: (event: fabric.IEvent): boolean => {
      // (c) Ridimensionata: la scala si incorpora e il salvataggio aspetta il
      // ridisegno. Spostata o ruotata (scala 1): `bakeFrameResize` risponde
      // false → non c'è niente da incorporare, MA il gesto è accaduto: la
      // coda gira e salva, esattamente come la catena di `7b33b9a4`.
      if (isPictureFrame(event.target)) {
        void carica().then((m) => {
          if (!m.bakeFrameResize(canvas, event.target, save)) coda(event);
        });
        return true;
      }
      // (d) Una foto in un progetto che ha cornici può essere entrata in una
      // cella vuota. Se non entra, la coda gira (salva lei).
      if (haCornici() && (event.target as { type?: string } | undefined)?.type === "image") {
        void carica().then((m) => {
          if (!m.assorbiFotoNellaCella(canvas, event.target, save)) coda(event);
        });
        return true;
      }
      // (e) Niente cornici: niente caricatore, la catena prosegue.
      return false;
    },
    /** Lo smontaggio del gancio: stacca il pan agganciato, e dopo non
     *  aggancia più niente (nemmeno un `.then` già in volo). */
    smonta: (): void => {
      smontato = true;
      stacca?.();
      stacca = null;
    },
  };
};
