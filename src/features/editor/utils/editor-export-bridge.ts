// ─────────────────────────────────────────────────────────────────────────────
// GLI EXPORT, CARICATI A RICHIESTA (29/7 — voce 2g).
//
// ── PERCHÉ ──
// PNG, JPG, WebP, SVG, PDF e PPTX sono sette modi di produrre un FILE. Nessuno
// serve per aprire un progetto, spostare un testo, cambiare un colore. Eppure
// il loro codice — compresa la costruzione del PDF e del PPTX — viaggiava nel
// caricamento iniziale dell'editor, cioè lo scaricava anche chi non esporta
// mai. È lo stesso caso della penna Bézier, e la stessa risposta: **estrarre**,
// non alzare il tetto.
//
// ── PERCHÉ QUI IL PONTE È SEMPLICE (a differenza della penna) ──
// Le sette funzioni sono tutte «fai un file e scaricalo»: nessuno legge un
// valore di ritorno, nessun pannello si iscrive a uno stato. Quindi non serve
// il meccanismo delle iscrizioni pendenti che la penna ha dovuto costruire —
// basta caricare il modulo e girare la chiamata.
//
// ── LA TRAPPOLA CHE ERA GIÀ COSTATA QUATTRO VOLTE ──
// `buildEditor` viene RICOSTRUITA da React a ogni cambio di cronologia, cioè a
// ogni salvataggio. Tenere il modulo caricato in una variabile di questa
// funzione vorrebbe dire ricaricarlo dopo ogni salvataggio: non un errore
// visibile, solo un `import()` di troppo ogni volta. Ciò che deve sopravvivere
// sta nella `WeakMap` legata al **canvas**, che invece resta lo stesso.
//
// ── E IL RITARDO DEL PRIMO CLIC ──
// La prima esportazione paga il caricamento del modulo (pochi millisecondi da
// rete veloce, di più da telefono). Per non farlo pagare al momento del clic
// c'è `preparaExport()`: chi apre il menu «Scarica» può chiamarla e il modulo
// arriva mentre l'utente sta ancora scegliendo il formato.
// ─────────────────────────────────────────────────────────────────────────────
import type { fabric } from "fabric";

import { bloccaInDemo, inDemo } from "@/features/editor/utils/demo-blocco";

type ModuloExport = typeof import("@/features/editor/utils/editor-exporters");
type Exporters = ReturnType<ModuloExport["createExporters"]>;
type OpzioniExport = Parameters<ModuloExport["createExporters"]>[0];

/** Il modulo caricato, legato al canvas: sopravvive alla ricostruzione di `buildEditor`. */
const PONTI = new WeakMap<
  fabric.Canvas,
  { strumenti: Exporters | null; caricamento: Promise<Exporters> | null }
>();

/**
 * Che cosa torna una funzione di export bloccata dalla demo.
 *
 * ── ⚠️ NON PUÒ TORNARE SEMPRE `undefined`, E LA PRIMA STESURA LO FACEVA ──
 * Le sette funzioni hanno contratti diversi, e due di loro vengono LETTE:
 * · `saveWebp` torna un booleano che significa una cosa sola — «il browser
 *   sa produrre WebP». `undefined` e' falso, quindi chi legge mostrava «il
 *   tuo browser non sa fare WebP»: un guasto inventato al posto di un
 *   divieto spiegato, e per giunta una calunnia al browser di chi legge.
 * · `savePdf` e `savePptx` tornano PROMESSE, e chi le chiama ci attacca un
 *   `.then()`. Su `undefined` quella riga solleva `TypeError` — cioe' un
 *   pulsante che rompe la pagina invece di spiegare un divieto.
 *
 * Qui il contratto resta quello dichiarato. `true` per il WebP e' la
 * risposta esatta alla domanda che quel booleano pone: il browser sa farlo,
 * e' questa pagina che non lo scarica.
 *
 * ⚠️ In pratica nessuno lo legge, perche' ogni pulsante ha la sua guardia a
 * monte e non arriva fin qui. Questo e' il fondo della rete, non la rete:
 * esiste perche' un pulsante NUOVO, scritto da chi non sa che la demo
 * esiste, non possa produrre un file — e non debba nemmeno rompersi.
 */
const esitoBloccato = (nome: string): unknown => {
  if (nome === "saveWebp") return true;
  if (
    nome === "savePdf" ||
    nome === "savePptx" ||
    nome === "savePsd" ||
    // La GIF (PROMPT 4) è asincrona come PDF/PPTX/PSD: bloccata in demo torna
    // una promessa mantenuta, e il `.then()` del pulsante non si rompe.
    nome === "saveGif"
  )
    return Promise.resolve();
  return undefined;
};

export const createExportBridge = (opts: OpzioniExport & { canvas: fabric.Canvas }) => {
  const cassetto = PONTI.get(opts.canvas) ?? { strumenti: null, caricamento: null };
  PONTI.set(opts.canvas, cassetto);

  // Una sola volta anche se l'utente clicca due formati di fila: due `import()`
  // darebbero due insiemi di funzioni sullo stesso canvas.
  const carica = (): Promise<Exporters> => {
    cassetto.caricamento ??= import("@/features/editor/utils/editor-exporters").then(
      (modulo) => {
        // Le opzioni si rileggono qui e non alla creazione del ponte: `opts`
        // porta riferimenti (`pagesRef`, `activePageIdRef`) che devono essere
        // quelli di ADESSO, non quelli di quando l'editor è stato costruito.
        cassetto.strumenti = modulo.createExporters(opts);
        return cassetto.strumenti;
      },
    );
    return cassetto.caricamento;
  };

  // Il ritorno e' «il valore, o la promessa del valore»: dopo il primo uso il
  // modulo e' in mano e la chiamata e' sincrona come prima. Chi legge un
  // risultato (`saveWebp` torna `false` se il browser non sa fare WebP) deve
  // quindi aspettarlo — ed e' l'unico punto in cui questo cambio si vede.
  // UN SOLO CAST, E DICHIARATO. Le sette funzioni hanno firme diverse (chi
  // torna `void`, chi `boolean`, chi una promessa): descrivere il giro con i
  // generici costava tre righe di acrobazie che nessuno avrebbe piu' letto.
  // Meglio una conversione sola, qui, con il tipo vero scritto accanto.
  const giro = <K extends keyof Exporters>(nome: K) =>
    ((...argomenti: unknown[]) => {
      // ── ⚠️ IL RIFIUTO DELLA DEMO ARRIVA PRIMA DI `carica()` (voce 105) ──
      // Qui passano anche PDF e PPTX, che NON passano da `downloadFile`
      // perche' jsPDF e pptxgenjs scrivono il file per conto loro: senza
      // questa riga sarebbero le due sole vie rimaste aperte.
      // E arriva prima del caricamento perche' quel modulo si porta
      // dietro ~750 kB di motori: rifiutare DOPO averli scaricati sarebbe
      // stato corretto e stupido insieme.
      // ⚠️ `immagineDataUrl` e' fuori dal divieto, e non e' una svista:
      // non scarica niente, serve alle anteprime dentro la pagina — e la
      // demo deve restare interamente provabile.
      if (nome !== "immagineDataUrl" && bloccaInDemo("esporta")) {
        return esitoBloccato(nome);
      }
      const chiama = (t: Exporters) =>
        (t[nome] as (...a: unknown[]) => unknown)(...argomenti);
      return cassetto.strumenti ? chiama(cassetto.strumenti) : carica().then(chiama);
    }) as (
      ...a: Parameters<Exporters[K]>
    ) => ReturnType<Exporters[K]> | Promise<Awaited<ReturnType<Exporters[K]>>>;

  return {
    /**
     * Da chiamare all'apertura del menu «Scarica»: toglie l'attesa dal clic.
     *
     * ⚠️ In demo non si prepara niente. Oggi la barra non ci arriva
     * nemmeno — il menu «Scarica» in demo non si apre affatto, rifiuta
     * all'apertura e spiega perche' — quindi questa riga e' il fondo
     * della rete come tutte le altre di questo file: vale per un
     * chiamante futuro che chieda la preparazione da un'altra strada, e
     * gli evita di scaricare ~750 kB di motori per un'azione vietata.
     * (Una versione precedente di questo commento diceva «il menu si apre
     * (deve invogliare)»: era vero mentre lo scrivevo e falso mezz'ora
     * dopo, quando la barra ha smesso di aprirlo.)
     */
    preparaExport: () => {
      if (inDemo()) return;
      void carica();
    },
    savePng: giro("savePng"),
    savePsd: giro("savePsd"),
    // (voce 240: il PSD entra nel ponte come gli altri — e in demo
    // viene bloccato dal stesso cancello di sopra)
    // La GIF (PROMPT 4): stessa strada del PSD — modulo pigro, giro, demo chiusa.
    saveGif: giro("saveGif"),
    saveSvg: giro("saveSvg"),
    savePngTransparent: giro("savePngTransparent"),
    saveJpg: giro("saveJpg"),
    saveWebp: giro("saveWebp"),
    savePdf: giro("savePdf"),
    savePptx: giro("savePptx"),
    // L'immagine senza scaricarla (2/8): la vuole la hero, per l'anteprima
    // responsive e per lo zip. Passa dal giro come le altre, quindi anche lei
    // aspetta il modulo la prima volta e poi e' sincrona.
    immagineDataUrl: giro("immagineDataUrl"),
  };
};
