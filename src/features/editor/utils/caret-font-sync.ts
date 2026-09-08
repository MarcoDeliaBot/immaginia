import { fabric } from "fabric";

import { isTextType } from "@/features/editor/utils";
import { caricaFontFamily } from "@/features/editor/utils/carica-font";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 144-C — QUANDO IL FONT VERO ARRIVA, LE MISURE VANNO RIFATTE.
//
// Il difetto, misurato (`e2e/test-caret-grafema.mjs`): il caret non sta dove
// l'utente vede il carattere. Fino a 63 px di scarto sullo schermo a zoom 200%,
// 18 px a corpo 48 in grassetto, 2 px riaprendo un progetto.
//
// La causa non e' nel nostro calcolo del punto — noi non ne abbiamo uno: la
// geometria del caret e' tutta dentro Fabric. E' che i due lati leggono
// grandezze DIVERSE:
//
//   · IL GRAFEMA lo posiziona il BROWSER. Il testo normale (nessuno stile per
//     carattere, nessun charSpacing, nessun tracciato) passa dalla scorciatoia
//     di `_renderChars`, che disegna **tutta la riga con una sola `fillText`**:
//     l'avanzamento fra un carattere e l'altro lo decide il font VERO, quello
//     che nel frattempo e' sceso.
//   · IL CARET lo posiziona `__charBounds[riga][n].left`, che viene dalla cache
//     GLOBALE `fabric.charWidthsCache[famiglia][stile_peso]`.
//
// E quella cache si riempie UNA VOLTA SOLA, nell'istante in cui il testo viene
// misurato. I font di design di Immaginia sono self-hosted e pigri
// (`src/app/fonts-design.css`): nel momento in cui l'utente sceglie la famiglia
// dalla barra — o riapre un progetto che la usa — il file non e' ancora sceso,
// quindi Fabric misura il RIPIEGO DI SISTEMA e archivia quelle larghezze
// **sotto il nome della famiglia vera**. Poi il font arriva, il disegno cambia,
// e la cache resta bugiarda per tutta la sessione.
//
// Non e' una nostra scoperta: e' scritto nella documentazione di Fabric stessa,
// sopra `clearFabricFontCache` (`fabric/dist/fabric.js`):
//   «If a text object is added when its own font is not loaded yet, you will
//    get wrong measurement and so wrong bounding boxes. After the font cache is
//    cleared, either change the textObject text content or call
//    initDimensions() to trigger a recalculation».
// `clearFabricFontCache` non era chiamata da nessuna parte in tutto `src/`.
//
// ── DOVE SI AGGANCIA, E PERCHE' LI' (31/8, seconda stesura) ──────────────────
// La prima stesura si agganciava SOLO all'evento globale `document.fonts`
// `loadingdone`, e si fidava del suo carico (`evento.fontfaces`) per sapere
// quali famiglie invalidare. Misurato: alla RIAPERTURA di un progetto non
// scattava mai — lo scarto restava +2,33 px, identico a prima della cura —
// perche' l'evento o non porta facce, o e' gia' passato prima che gli oggetti
// del progetto entrassero in tela, e allora non c'e' niente da rimisurare.
//
// Quindi l'aggancio non e' piu' l'evento globale, ma **il punto in cui una
// famiglia viene applicata a un oggetto**. La domanda a cui si risponde e' una
// sola: *quando questa famiglia viene usata, le sue larghezze in cache sono
// state misurate col font VERO?* Se no, si buttano e si rimisura.
// I punti d'uso sono due, e sono tutti i modi in cui una famiglia entra in tela:
//   1. l'utente la sceglie dalla barra           -> `changeFontFamily`
//   2. un oggetto di testo entra nella tela       -> `object:added`
//      (creazione, incolla, e soprattutto la RIAPERTURA del progetto, che passa
//       da `loadFromJSON` e da li' aggiunge ogni oggetto)
// `loadingdone` resta come rete di sicurezza per i font che arrivano per altre
// strade, ma non e' piu' l'unico aggancio — e non decide piu' da solo.
//
// ── IL SEGNALE UNICO ────────────────────────────────────────────────────────
// `assicuraMisureVere` non e' «parti e spera»: e' una PROMESSA, e finche' non
// e' risolta le misure di quella famiglia non sono ancora vere. Tutte le
// promesse in volo si drenano con `misurePronte()`, che il modulo PUBBLICA
// (anche su `window.__caretFontSync`). Chi deve leggere una misura — a partire
// dalla prova e2e, che legge sia l'ATTESO sia il VERO — attende QUELLA, la
// stessa che attende la cura. Una sola fonte di verita': senza, i due lati del
// confronto si sincronizzano su segnali diversi e sbagliano a turno.
//
// ⚠️ SOLO GLI OGGETTI DI PRIMO LIVELLO. Il caret esiste dove si scrive, e si
// scrive negli oggetti di testo della tela. Non si scende dentro i gruppi
// (tabelle, diagrammi, icone): rimisurare un Textbox dentro un gruppo puo'
// cambiare l'andare a capo e quindi la forma di una tabella, che e' un rischio
// di regressione che questa voce non ha motivo di correre.
// ─────────────────────────────────────────────────────────────────────────────

type FacciaArrivata = { family?: string };

/** Il nome della famiglia come lo indicizza Fabric: senza virgolette, minuscolo. */
const chiave = (famiglia: unknown): string =>
  String(famiglia ?? "")
    .replace(/["']/g, "")
    .trim()
    .toLowerCase();

/** Le promesse non ancora risolte: `misurePronte()` le drena. */
const inVolo = new Set<Promise<void>>();

/** Famiglie gia' rimisurate DOPO l'arrivo del loro file: non si rifa' il giro. */
const giaVere = new Set<string>();

/**
 * Il segnale unico. Risolve quando nessuna famiglia ha piu' una rimisura in
 * volo — cioe' quando ogni larghezza in cache e' stata presa col font vero.
 * Il ciclo c'e' perche' una rimisura puo' farne nascere un'altra (un peso
 * diverso, una seconda famiglia): si drena finche' non resta niente.
 */
export const misurePronte = async (): Promise<void> => {
  let giri = 0;
  while (inVolo.size > 0 && giri < 20) {
    await Promise.all([...inVolo]);
    giri += 1;
  }
};

/** Butta le larghezze della famiglia e rifa' le misure dei testi che la usano. */
const rimisura = (canvas: fabric.Canvas, famiglia: string): void => {
  fabric.util.clearFabricFontCache(famiglia);
  let rifatto = false;
  for (const oggetto of canvas.getObjects()) {
    if (!isTextType(oggetto.type)) continue;
    const testo = oggetto as fabric.Textbox;
    if (chiave(testo.fontFamily) !== famiglia) continue;
    // Le larghezze in cache erano del ripiego: `initDimensions` le rifa'
    // (e con loro `__charBounds`, da cui il caret legge la sua posizione).
    testo.initDimensions?.();
    // La posizione del caret e' memorizzata a parte: senza questa riga
    // continuerebbe a rispondere col punto calcolato prima.
    (testo as unknown as { cursorOffsetCache: unknown }).cursorOffsetCache = {};
    testo.dirty = true;
    rifatto = true;
  }
  if (rifatto) canvas.requestRenderAll();
};

/**
 * IL PUNTO D'USO. «Questa famiglia sta per essere usata: assicurati che le sue
 * larghezze siano state misurate col font vero.» Attende che il file sia sceso
 * — la stessa attesa che gia' faceva `changeFontFamily` per ridisegnare — e
 * SOLO ALLORA butta la cache e rimisura. La promessa e' registrata: chi deve
 * leggere una misura attende `misurePronte()`.
 */
export const assicuraMisureVere = (
  canvas: fabric.Canvas,
  famiglia: unknown,
  peso?: unknown,
): Promise<void> => {
  const f = chiave(famiglia);
  if (!f || typeof document === "undefined" || !document.fonts?.load) {
    return Promise.resolve();
  }
  // Gia' rimisurata dopo l'arrivo del file: la cache di questa famiglia e'
  // buona, e rifare il giro costerebbe una rimisura di tutti i testi a ogni
  // oggetto aggiunto.
  if (giaVere.has(f)) return Promise.resolve();

  const nome = String(famiglia).replace(/["']/g, "").trim();
  // I pesi che servono davvero: i due canonici (che `changeFontFamily` gia'
  // chiedeva) piu' quello dell'oggetto, se e' un terzo — un 600 misurato sul
  // ripiego sbaglia esattamente come un 400.
  const pesi = new Set(["400", "700", String(peso ?? "400")]);
  // Voce 37: prima delle facce serve il loro CSS su richiesta. Senza questo
  // fonts.load risolve con [] e la cache del ripiego sarebbe dichiarata vera.
  const promessa = caricaFontFamily(nome)
    .then(() => Promise.all(
      [...pesi].map((p) => document.fonts.load(`${p} 16px "${nome}"`)),
    ))
    .catch(() => [])
    .then(() => {
      giaVere.add(f);
      rimisura(canvas, f);
    });

  inVolo.add(promessa);
  void promessa.finally(() => inVolo.delete(promessa));
  return promessa;
};

export const sincronizzaMisureQuandoArrivanoIFont = (
  canvas: fabric.Canvas,
): (() => void) => {
  if (typeof document === "undefined" || !document.fonts?.addEventListener) {
    return () => {};
  }

  // PUNTO D'USO 2: un testo entra in tela. Copre la creazione, l'incolla e —
  // il caso che l'evento globale non prendeva mai — la RIAPERTURA del progetto,
  // che aggiunge i suoi oggetti uno per uno passando di qui.
  const quandoEntra = (e: fabric.IEvent) => {
    const o = e.target as fabric.Textbox | undefined;
    if (!o || !isTextType(o.type)) return;
    void assicuraMisureVere(canvas, o.fontFamily, o.fontWeight);
  };
  canvas.on("object:added", quandoEntra);

  // RETE DI SICUREZZA: un font che scende per una strada che non passa da un
  // punto d'uso (un preload, un'altra parte della pagina). Qui l'evento e'
  // solo un suggerimento in piu', non l'unico aggancio.
  const quandoArrivano = (evento: Event) => {
    const facce = (evento as unknown as { fontfaces?: FacciaArrivata[] }).fontfaces ?? [];
    for (const faccia of facce) {
      const f = chiave(faccia.family);
      if (!f) continue;
      giaVere.add(f);
      rimisura(canvas, f);
    }
  };
  document.fonts.addEventListener("loadingdone", quandoArrivano);

  // Il segnale, PUBBLICATO: chi legge una misura attende la stessa promessa che
  // attende la cura. La prova e2e legge da qui sia l'ATTESO sia il VERO.
  (window as unknown as { __caretFontSync?: unknown }).__caretFontSync = {
    pronte: misurePronte,
    assicura: (fam: unknown, p?: unknown) => assicuraMisureVere(canvas, fam, p),
  };

  return () => {
    canvas.off("object:added", quandoEntra as never);
    document.fonts.removeEventListener("loadingdone", quandoArrivano);
  };
};
