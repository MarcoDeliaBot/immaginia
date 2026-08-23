// ─────────────────────────────────────────────────────────────────────────────
// IL BANCO DI PROVA DELL'ESPORTAZIONE — la meta' che gira DENTRO il browser.
//
// ── PERCHE' STA IN UN FILE A PARTE, E NON DENTRO L'`evaluate` ──
// La prova sorella (`smoke-tela-effetti-pixel.ts`) porta un avvertimento che
// e' costato del tempo a qualcuno: dentro il callback di `page.evaluate` non
// si dichiarano funzioni di servizio, perche' `tsx` compila quel file con
// `keepNames` e avvolge ogni funzione interna in un aiutante `__name` che
// nella pagina non esiste. Il sintomo — «__name is not defined» — sembra un
// guasto del prodotto.
//
// Qui pero' le funzioni di servizio SERVONO davvero: `createExporters` vuole
// un `getWorkspace` e un `autoZoom`, cioe' due chiusure. Scritte dentro un
// `evaluate` sarebbero esattamente le funzioni che `__name` rompe.
//
// Allora il banco vive in questo file, che **esbuild** impacchetta insieme ai
// moduli veri del prodotto: esbuild non mette `keepNames`, quindi il problema
// non si pone, e in piu' questo file resta dentro `tsc --noEmit` — cioe' i
// tipi del banco sono controllati come quelli del prodotto, mentre una stringa
// di JavaScript iniettata a mano non lo sarebbe.
//
// ── CHE COSA C'E' DENTRO, E CHE COSA NON C'E' ──
// Qui c'e' solo l'IMPALCATURA: montare un foglio, chiedere un'esportazione,
// contare pixel. Il disegno, il ritaglio, la scala, i formati e i nomi MIME
// arrivano tutti da `editor-exporters.ts` e da `pages.ts`, cioe' dal prodotto.
// Niente di quello che questo banco misura e' scritto in questo banco.
//
// ── IL RIGHELLO E' UNO SOLO, ED E' IL PUNTO ──
// `misura()` conta i pixel della TELA e i pixel del FILE con lo stesso codice.
// Due contatori diversi per i due lati del confronto sarebbero una fabbrica di
// differenze inventate: la prima domanda davanti a uno scarto sarebbe «e' il
// file o e' il metro?», e non ci sarebbe modo di rispondere.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import { createExporters } from "@/features/editor/utils/editor-exporters";
import { createWorkspace, type PageState } from "@/features/editor/utils/pages";
import {
  applyTextEffect,
  applyTextTexture,
  inchiostroDelMotivo,
  scalaMotivo,
  type TextEffect,
  type TextTexture,
} from "@/features/editor/utils/text-effects";
import { creaMotivo } from "@/features/editor/utils/text-texture-motivi";

/** Che cosa si mette sul foglio. Una scena per volta. */
export type Scena = {
  /** Il colore del testo. */
  tinta: string;
  /** La trama dentro le lettere, se ce n'e' una. */
  trama?: TextTexture;
  /** Un effetto del pannello, se ce n'e' uno. */
  effetto?: TextEffect;
  /** Il difetto del nero ricostruito: inchiostro del motivo uguale al testo. */
  motivoPiatto?: boolean;
  /** Il difetto della tinta invisibile ricostruito sul tratto di «contorno». */
  trattoInvisibile?: boolean;
  /** Aggiunge una guida, una nota e una filigrana «solo export». */
  conIntrusi?: boolean;
};

export type Misura = {
  larg: number;
  alt: number;
  /**
   * Il fondo, LETTO e non dichiarato: e' il colore piu' frequente
   * dell'immagine. Vedi la nota su `misura` per il motivo per cui non e' il
   * pixel dell'angolo, che era la prima stesura e mentiva.
   */
  fondo: [number, number, number, number];
  /** Quanti pixel hanno quel colore. */
  fondoQuanti: number;
  /** Il pixel dell'angolo in alto a sinistra, che spesso NON e' il fondo. */
  angolo: [number, number, number, number];
  /** Pixel che si staccano dal fondo di almeno `soglia`. */
  dipinti: number;
  /** Gli stessi, ma con soglia 1: comprende la frangia dell'antialiasing. */
  dipintiFini: number;
  /**
   * `dipinti` senza la cornice di un pixel — ed e' il numero che decide nei
   * confronti fra la tela e il file.
   *
   * ⚠️ La cornice va tolta perche' NON e' contenuto: e' la frangia del
   * ritaglio, che c'e' anche su un foglio completamente vuoto (misurati 699
   * pixel su un foglio bianco senza niente sopra, vedi il capitolo del bordo).
   * Lasciandola dentro, il controllo negativo del tratto invisibile — quello
   * che deve dare **zero** su un file vuoto — darebbe 699 e sarebbe verde per
   * il motivo sbagliato: cioe' la sonda direbbe «c'e' del disegno» guardando
   * il proprio bordo.
   */
  dentro: number;
  /** Come `dentro`, ma con soglia 1: nemmeno un pixel di frangia. */
  dentroFini: number;
  /** Pixel della sola cornice di un pixel che si staccano dal fondo. */
  bordo: number;
  /**
   * Pixel a opacita' PIENA. Ha senso solo su un'immagine col fondo
   * trasparente — sul foglio bianco ogni pixel ha alfa 255 e il numero non
   * direbbe niente: in quel caso resta -1, cioe' «non misurabile qui».
   */
  interni: number;
  /** Distanza massima dal colore base fra i pixel interni. -1 se non misurabile. */
  stacco: number;
  /** Pixel di un colore cercato (per guide, note e filigrane). */
  trovati: number;
};

export type OpzioniMisura = {
  /** Quanto un pixel deve staccarsi dal fondo per contare come «dipinto». */
  soglia: number;
  /** Il colore del testo, per misurare lo stacco del motivo. `#rrggbb`. */
  base?: string;
  /** Un colore da cercare, `#rrggbb`, con la sua tolleranza per canale. */
  cerca?: string;
  tolleranzaCerca?: number;
};

const rgb = (colore: string): [number, number, number] => [
  parseInt(colore.slice(1, 3), 16),
  parseInt(colore.slice(3, 5), 16),
  parseInt(colore.slice(5, 7), 16),
];

/**
 * IL RIGHELLO. Lo stesso per la tela e per il file.
 *
 * ── ⚠️ IL FONDO E' IL COLORE PIU' FREQUENTE, NON IL PIXEL DELL'ANGOLO ──
 * Le due prove sorelle leggono il fondo dall'angolo, e li' va benissimo: il
 * loro riquadro e' pieno di fondo fino al bordo. Qui no, e la prima stesura
 * l'ha imparato uscendo rossa: il ritaglio dell'export comincia esattamente
 * sul bordo del foglio, dove ci sono l'ombra del foglio e mezzo pixel di
 * sfasamento. L'angolo del PNG scaricato e' `139,139,139,64` — un grigio
 * semitrasparente. Preso per fondo, faceva risultare «dipinti» **119.999
 * pixel su 120.000**, cioe' il foglio bianco intero: un numero credibile,
 * stabile, e completamente falso. E il difetto ricostruito col tratto
 * invisibile usciva verde per lo stesso motivo.
 *
 * Il colore piu' frequente invece si legge lo stesso dall'immagine — non si
 * dichiara, che e' la regola che conta — ma non si fa ingannare da un bordo:
 * su un foglio con una scritta sopra, il colore piu' frequente E' il foglio.
 * L'angolo resta misurato e restituito a parte, perche' la differenza fra
 * l'angolo e il fondo e' essa stessa un'informazione sul file.
 */
const misura = (
  dati: Uint8ClampedArray,
  larg: number,
  alt: number,
  opzioni: OpzioniMisura,
): Misura => {
  const conteggi = new Map<number, number>();
  for (let i = 0; i < dati.length; i += 4) {
    const chiave =
      dati[i] * 16_777_216 + dati[i + 1] * 65_536 + dati[i + 2] * 256 + dati[i + 3];
    conteggi.set(chiave, (conteggi.get(chiave) ?? 0) + 1);
  }
  let chiaveFondo = 0;
  let fondoQuanti = -1;
  for (const [chiave, quanti] of conteggi) {
    if (quanti > fondoQuanti) {
      fondoQuanti = quanti;
      chiaveFondo = chiave;
    }
  }
  const fondo: [number, number, number, number] = [
    Math.floor(chiaveFondo / 16_777_216),
    Math.floor(chiaveFondo / 65_536) % 256,
    Math.floor(chiaveFondo / 256) % 256,
    chiaveFondo % 256,
  ];
  const angolo: [number, number, number, number] = [
    dati[0],
    dati[1],
    dati[2],
    dati[3],
  ];
  const base = opzioni.base ? rgb(opzioni.base) : null;
  const cerca = opzioni.cerca ? rgb(opzioni.cerca) : null;
  const tolleranza = opzioni.tolleranzaCerca ?? 40;
  // Il fondo trasparente e' l'unico caso in cui «alfa 255» significa «dentro
  // la lettera»: sul foglio bianco l'alfa e' 255 dappertutto.
  const fondoTrasparente = fondo[3] === 0;

  let dipinti = 0;
  let dipintiFini = 0;
  let dentro = 0;
  let dentroFini = 0;
  let bordo = 0;
  let interni = 0;
  let stacco = 0;
  let trovati = 0;

  for (let i = 0; i < dati.length; i += 4) {
    const pixel = i / 4;
    const x = pixel % larg;
    const y = (pixel - x) / larg;
    const suCornice = x === 0 || y === 0 || x === larg - 1 || y === alt - 1;
    const scarto = Math.max(
      Math.abs(dati[i] - fondo[0]),
      Math.abs(dati[i + 1] - fondo[1]),
      Math.abs(dati[i + 2] - fondo[2]),
      Math.abs(dati[i + 3] - fondo[3]),
    );
    if (scarto >= 1) dipintiFini += 1;
    if (scarto >= opzioni.soglia) dipinti += 1;
    if (suCornice) {
      if (scarto >= 1) bordo += 1;
    } else {
      if (scarto >= 1) dentroFini += 1;
      if (scarto >= opzioni.soglia) dentro += 1;
    }
    if (fondoTrasparente && base && dati[i + 3] === 255) {
      interni += 1;
      const d = Math.max(
        Math.abs(dati[i] - base[0]),
        Math.abs(dati[i + 1] - base[1]),
        Math.abs(dati[i + 2] - base[2]),
      );
      if (d > stacco) stacco = d;
    }
    if (
      cerca &&
      dati[i + 3] > 200 &&
      Math.abs(dati[i] - cerca[0]) <= tolleranza &&
      Math.abs(dati[i + 1] - cerca[1]) <= tolleranza &&
      Math.abs(dati[i + 2] - cerca[2]) <= tolleranza
    ) {
      trovati += 1;
    }
  }

  return {
    larg,
    alt,
    fondo,
    fondoQuanti,
    angolo,
    dipinti,
    dipintiFini,
    dentro,
    dentroFini,
    bordo,
    interni: fondoTrasparente && base ? interni : -1,
    stacco: fondoTrasparente && base ? stacco : -1,
    trovati,
  };
};

type Strumenti = ReturnType<typeof createExporters>;

type Allestimento = {
  canvas: fabric.Canvas;
  foglio: fabric.Rect;
  testo: fabric.Textbox;
  strumenti: Strumenti;
  /** Il tratto che «contorno» aveva messo prima che lo rendessi invisibile. */
  trattoVero: string | null;
};

let allestito: Allestimento | null = null;

/** I colori degli intrusi. Distinti fra loro e dal resto del foglio. */
export const COLORI_INTRUSI = {
  guida: "#FF0000",
  nota: "#00A000",
  filigrana: "#0000FF",
} as const;

/**
 * Monta il foglio e costruisce le funzioni di esportazione VERE.
 *
 * ⚠️ `autoZoom` e' l'unica dipendenza finta, ed e' finta perche' nel prodotto
 * riadatta la VISTA dopo il salvataggio: tocca lo zoom dello schermo, non un
 * byte del file. Le altre tre — il canvas, il foglio e le pagine — sono quelle
 * vere, e `getWorkspace` cerca il rettangolo `name: "clip"` esattamente come
 * fa `use-editor.ts`.
 */
export const monta = async (
  scena: Scena,
  larghezzaTela: number,
  altezzaTela: number,
  larghezzaFoglio: number,
  altezzaFoglio: number,
  corpo: number,
): Promise<{ formati: string[]; foglio: { left: number; top: number; width: number; height: number } }> => {
  if (allestito) allestito.canvas.dispose();
  const el = document.getElementById("tela") as HTMLCanvasElement;
  el.width = larghezzaTela;
  el.height = altezzaTela;

  const canvas = new fabric.Canvas(el, {
    width: larghezzaTela,
    height: altezzaTela,
    // Le due opzioni del prodotto, copiate da `editor.tsx` riga 1414.
    controlsAboveOverlay: true,
    preserveObjectStacking: true,
    // ── ⚠️ E NESSUN `backgroundColor`, COME NEL PRODOTTO ────────────────────
    // La prima stesura ne metteva uno grigio, per accorgersi di un ritaglio
    // sbagliato: se il grigio fosse finito nel file, voleva dire coordinate
    // sbagliate. Idea giusta, oggetto sbagliato — quel grigio e' il fondo del
    // canvas, cioe' finisce **sotto il foglio**, e nel PNG trasparente
    // riempiva tutti i 120.000 pixel: la prova diceva «il trasparente non e'
    // trasparente» misurando una tinta che avevo messo io. Il ritaglio si
    // controlla con le dimensioni del file e col colore dominante, che sono
    // due misure che non hanno bisogno di sporcare la scena.
    //
    // ⚠️ `enableRetinaScaling: false` invece resta, ed e' l'unica differenza
    // voluta dal prodotto: senza, 1 pixel del foglio non sarebbe 1 pixel
    // misurato e i conteggi dipenderebbero dallo schermo di chi lancia la
    // prova. Non tocca cio' che si misura — il ritaglio dell'export lavora in
    // coordinate del foglio — ma toglie di mezzo la macchina.
    enableRetinaScaling: false,
  });
  const foglio = createWorkspace(canvas, larghezzaFoglio, altezzaFoglio) as fabric.Rect;

  // ── ⚠️ LA MASCHERA DI RITAGLIO E' UNA COPIA, E NON E' UN DETTAGLIO ────────
  // `createWorkspace` mette il foglio STESSO come `canvas.clipPath`. Nel
  // prodotto quello stato dura un istante: `use-auto-resize.ts` gira subito
  // dopo il montaggio e fa `localWorkspace.clone(...)`, cioe' rimpiazza la
  // maschera con una COPIA indipendente del foglio.
  //
  // Senza questa riga il banco misurerebbe una cosa che l'utente non vede mai,
  // e la prima stesura ci e' cascata: `savePngTransparent` svuota il
  // riempimento del foglio (`fill: ""`) per ottenere lo sfondo trasparente —
  // ma se la maschera E' il foglio, svuotarlo svuota anche la maschera, e
  // Fabric applica il ritaglio con `destination-in`: risultato, un PNG di
  // 120.000 pixel tutti a zero. Un file vuoto, senza un errore.
  // Con la copia — cioe' com'e' davvero nel prodotto — la lettera c'e'.
  //
  // La misura resta appesa a un filo che vale la pena conoscere: se un giorno
  // qualcuno «semplificasse» l'auto-zoom assegnando il foglio invece della sua
  // copia, ogni PNG trasparente scaricato sarebbe vuoto e nessun errore lo
  // direbbe.
  await new Promise<void>((risolvi) =>
    foglio.clone((copia: fabric.Rect) => {
      canvas.clipPath = copia;
      risolvi();
    }),
  );

  const testo = new fabric.Textbox("Aa", {
    left: (foglio.left ?? 0) + larghezzaFoglio / 2,
    top: (foglio.top ?? 0) + altezzaFoglio / 2,
    originX: "center",
    originY: "center",
    width: Math.round(larghezzaFoglio * 0.7),
    fontSize: corpo,
    fontFamily: "ProvaInter",
    fontWeight: 600,
    textAlign: "center",
    fill: scena.tinta,
  });
  canvas.add(testo);

  let trattoVero: string | null = null;
  if (scena.effetto) {
    applyTextEffect(testo, scena.effetto);
    if (scena.trattoInvisibile) {
      // ⚠️ Il difetto si ricostruisce dalla regola VERA: si applica l'effetto
      // col codice del prodotto, si LEGGE il tratto che ha messo lui, e solo
      // dopo lo si rende invisibile. Una copia scritta a mano proverebbe la
      // mia idea del difetto, non il difetto.
      trattoVero = String(testo.stroke ?? "");
      testo.set({ stroke: "transparent" });
    }
  }
  if (scena.trama) {
    await applyTextTexture(testo, scena.trama);
    if (scena.motivoPiatto) {
      const piatto = creaMotivo(
        scena.trama,
        scena.tinta,
        scena.tinta,
        scalaMotivo(corpo),
      );
      (testo.fill as unknown as { source: unknown }).source = piatto;
      testo.dirty = true;
    }
  }

  if (scena.conIntrusi) {
    // Una guida vera: `isGuide` guarda il nome, e le guide del prodotto sono
    // `fabric.Line` con `name: "guide"`.
    const guida = new fabric.Line(
      [
        (foglio.left ?? 0) + 20,
        (foglio.top ?? 0) + 24,
        (foglio.left ?? 0) + larghezzaFoglio - 20,
        (foglio.top ?? 0) + 24,
      ],
      { stroke: COLORI_INTRUSI.guida, strokeWidth: 12 },
    );
    guida.name = "guide";
    canvas.add(guida);

    const nota = new fabric.Rect({
      left: (foglio.left ?? 0) + 20,
      top: (foglio.top ?? 0) + altezzaFoglio - 50,
      width: 120,
      height: 30,
      fill: COLORI_INTRUSI.nota,
    });
    nota.name = "note";
    canvas.add(nota);

    // La filigrana «solo export»: invisibile sullo schermo, rivelata dal
    // meccanismo di `withExportObjectsHidden` per il tempo dell'export.
    const filigrana = new fabric.Rect({
      left: (foglio.left ?? 0) + larghezzaFoglio - 140,
      top: (foglio.top ?? 0) + altezzaFoglio - 50,
      width: 120,
      height: 30,
      fill: COLORI_INTRUSI.filigrana,
      visible: false,
    });
    (filigrana as unknown as { isWatermark: boolean; watermarkMode: string }).isWatermark = true;
    (filigrana as unknown as { isWatermark: boolean; watermarkMode: string }).watermarkMode = "export";
    canvas.add(filigrana);
  }

  canvas.discardActiveObject();
  canvas.renderAll();

  const pagine: PageState[] = [{ id: "pagina-1", name: "Pagina 1", json: "" }];
  const strumenti = createExporters({
    canvas,
    getWorkspace: () => canvas.getObjects().find((o) => o.name === "clip"),
    autoZoom: () => undefined,
    pagesRef: { current: pagine },
    activePageIdRef: { current: "pagina-1" },
  });

  allestito = { canvas, foglio, testo, strumenti, trattoVero };
  return {
    formati: Object.keys(strumenti),
    foglio: {
      left: foglio.left ?? 0,
      top: foglio.top ?? 0,
      width: foglio.width ?? 0,
      height: foglio.height ?? 0,
    },
  };
};

/** Il tratto letto dalla regola vera, per il controllo negativo. */
export const trattoVero = (): string | null => allestito?.trattoVero ?? null;

/** Il riempimento del testo: `transparent` quando l'effetto svuota la lettera. */
export const riempimento = (): string | null =>
  typeof allestito?.testo.fill === "string" ? allestito.testo.fill : null;

/**
 * Misura la TELA nel ritaglio del foglio — cioe' esattamente il rettangolo che
 * `generateSaveOptions` ritaglia. La vista non si tocca: si legge quello che
 * l'utente ha davanti agli occhi.
 */
export const misuraTela = (opzioni: OpzioniMisura): Misura => {
  const a = allestito;
  if (!a) throw new Error("nessun foglio montato");
  const el = a.canvas.getElement();
  const ctx = el.getContext("2d");
  if (!ctx) throw new Error("niente contesto 2d");
  const l = Math.round(a.foglio.left ?? 0);
  const t = Math.round(a.foglio.top ?? 0);
  const w = Math.round(a.foglio.width ?? 0);
  const h = Math.round(a.foglio.height ?? 0);
  return misura(ctx.getImageData(l, t, w, h).data, w, h, opzioni);
};

/** Misura un FILE gia' scaricato, ridandogli vita come immagine. */
export const misuraFile = async (
  base64: string,
  mime: string,
  opzioni: OpzioniMisura,
): Promise<Misura> => {
  const img = new Image();
  img.src = `data:${mime};base64,${base64}`;
  await img.decode();
  const tela = document.createElement("canvas");
  tela.width = img.naturalWidth;
  tela.height = img.naturalHeight;
  const ctx = tela.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("niente contesto 2d");
  // ⚠️ Niente `fillRect` bianco sotto: un PNG trasparente dipinto su bianco
  // perderebbe proprio l'informazione che serve — l'alfa — e lo stacco del
  // motivo non sarebbe piu' misurabile.
  ctx.clearRect(0, 0, tela.width, tela.height);
  ctx.drawImage(img, 0, 0);
  return misura(
    ctx.getImageData(0, 0, tela.width, tela.height).data,
    tela.width,
    tela.height,
    opzioni,
  );
};

/**
 * L'ordine in attesa, e il pulsante che lo esegue.
 *
 * ── ⚠️ PERCHE' L'EXPORT PASSA DA UN CLIC VERO ──
 * Chromium ha un limitatore (`DownloadRequestLimiter`) che dopo una decina di
 * scaricamenti avviati **senza un gesto dell'utente** smette di concederli, in
 * silenzio: nessun errore, nessuna eccezione, semplicemente il download non
 * parte piu'. Nella prima stesura la prova cadeva sempre all'undicesimo file
 * — «saveWebp: nessun download» — e sembrava un difetto del WebP sul testo
 * nero. Non lo era: chiamato a mano, `saveWebp` su quella stessa scena torna
 * `true` e produce `data:image/webp`. Era il browser a non concedere il
 * dodicesimo file di fila a una pagina che non aveva mai toccato nessuno.
 *
 * Un clic vero azzera quel contatore, e per giunta e' piu' fedele: nel
 * prodotto un export lo avvia sempre un dito su un pulsante.
 */
let ordine: { nome: string; argomenti: unknown[] } | null = null;

/** Da chiamare una volta sola, dopo aver caricato il banco nella pagina. */
export const collegaPulsante = (): void => {
  const pulsante = document.getElementById("scarica");
  if (!pulsante) throw new Error("manca il pulsante #scarica nella pagina");
  pulsante.addEventListener("click", () => {
    const o = ordine;
    ordine = null;
    if (o) void esporta(o.nome, ...o.argomenti);
  });
};

/** Mette in canna l'esportazione che il prossimo clic eseguira'. */
export const metti = (nome: string, argomenti: unknown[]): void => {
  ordine = { nome, argomenti };
};

/** Chiama una funzione di esportazione VERA, per nome. */
export const esporta = async (nome: string, ...argomenti: unknown[]): Promise<unknown> => {
  const a = allestito;
  if (!a) throw new Error("nessun foglio montato");
  const fn = (a.strumenti as unknown as Record<string, (...x: unknown[]) => unknown>)[nome];
  if (typeof fn !== "function") throw new Error(`non esiste l'esportazione «${nome}»`);
  return await fn(...argomenti);
};

/**
 * Il PNG che Fabric produce quando gli si chiede un formato che non esiste.
 *
 * Non e' un caso di scuola: e' il difetto del 26/7, quando «Salva JPG»
 * scaricava un PNG chiamato `.jpg` perche' il tipo MIME giusto e' `image/jpeg`
 * e nessuno lo aveva scritto. Serve come controllo negativo del fiutatore di
 * byte: se il fiutatore non riconoscesse un PNG travestito, non saprebbe
 * vedere quel difetto tornare.
 */
export const esportaConFormatoInventato = (): string => {
  const a = allestito;
  if (!a) throw new Error("nessun foglio montato");
  return a.canvas.toDataURL({
    format: "jpg" as unknown as "jpeg",
    quality: 0.92,
    multiplier: 1,
    width: a.foglio.width,
    height: a.foglio.height,
    left: a.foglio.left,
    top: a.foglio.top,
  });
};

/** L'inchiostro che il prodotto sceglie per una tinta. */
export const inchiostro = (tinta: string): string => inchiostroDelMotivo(tinta);
