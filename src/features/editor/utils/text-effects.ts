import { fabric } from "fabric";

// ─────────────────────────────────────────────────────────────────────────────
// Effetti testo (#57) — come il pannello "Effetti" di Canva.
// L'effetto attivo vive nella prop custom `textEffect` (in JSON_KEYS);
// il risultato visivo usa proprietà native di Fabric (shadow, stroke, fill,
// backgroundColor) che si serializzano da sole. La curva usa text-on-path
// e viene ri-applicata al load da applyCurve (prop custom `curve`).
// ─────────────────────────────────────────────────────────────────────────────

export type TextEffect =
  | "none"
  | "ombra"
  | "lift"
  | "contorno"
  | "neon"
  | "splice"
  | "sfondo"
  | "gradiente"
  | "eco"
  | "glitch"
  | "blocco"
  | "rilievo";

export const TEXT_EFFECTS: { value: TextEffect; label: string }[] = [
  { value: "none", label: "Nessuno" },
  { value: "ombra", label: "Ombra" },
  { value: "lift", label: "Lift" },
  { value: "contorno", label: "Contorno" },
  { value: "neon", label: "Neon" },
  { value: "splice", label: "Splice" },
  { value: "sfondo", label: "Sfondo" },
  { value: "gradiente", label: "Gradiente" },
  { value: "eco", label: "Eco" },
  { value: "glitch", label: "Glitch" },
  // ⚠️ Etichette NON tradotte, come Lift/Neon/Splice/Glitch qui sopra: sono
  // nomi propri di effetti tipografici, si dicono così in ogni lingua. Una
  // chiave nuova costerebbe trentadue dizionari per due parole che nessuno
  // tradurrebbe comunque.
  { value: "blocco", label: "Block" },
  { value: "rilievo", label: "3D" },
];

// ── Eco / Glitch (#67): Fabric ha UNA sola shadow per oggetto, non basta per
// ripetizioni multiple. Qui si sovrascrive `_render` sul PROTOTIPO di
// Textbox una volta sola (stesso principio della maniglia di rotazione qui
// sopra): ogni istanza continua a disegnarsi da sola, ma se ha
// `textEffect` "eco"/"glitch" disegna prima le copie sfalsate e poi
// l'originale nitido sopra. Attivo per QUALSIASI Textbox, anche dopo un
// caricamento da JSON, perché legge `textEffect` (già serializzato) invece
// di dipendere da un hook per-istanza che si perderebbe al reload.
/** Il colore delle copie che formano blocco ed estrusione. */
const OMBRA_PIENA = "#1A1533";

let __textFxReady = false;
function setupTextFxRender() {
  if (__textFxReady || typeof window === "undefined") return;
  __textFxReady = true;

  const proto = fabric.Textbox.prototype as any;
  const orig = proto._render as (ctx: CanvasRenderingContext2D) => void;
  if (typeof orig !== "function") return;

  // ── ⚠️ IL MOTIVO NON ENTRA NEL PROGETTO SALVATO (8/8) ──
  // Misurato dalla prova, non temuto: `toJSON` portava dentro il motivo come
  // immagine in chiaro (`data:image/png;base64,…`) per OGNI testo con texture.
  // Dieci scritte sarebbero state decine di kilobyte dentro ogni salvataggio,
  // e quel peso viaggia a ogni apertura E a ogni salvataggio automatico.
  //
  // Qui il riempimento salvato torna a essere il COLORE: il motivo si ridisegna
  // all'apertura da `textTexture`, che è una parola. Stessa scelta del
  // tracciato delle forme — ciò che si sa ricalcolare non si conserva.
  const origToObject = proto.toObject as (chiavi?: string[]) => Record<string, unknown>;
  if (typeof origToObject === "function") {
    proto.toObject = function (this: TextboxInterno, chiavi?: string[]) {
      const out = origToObject.call(this, chiavi);
      if (this.textTexture) {
        out.fill =
          (this as unknown as { effectBaseFill?: string }).effectBaseFill ?? "#1A1533";
      }
      return out;
    };
  }

  proto._render = function (this: fabric.Textbox, ctx: CanvasRenderingContext2D) {
    const effect = (this as any).textEffect as TextEffect | undefined;
    const fontSize = this.fontSize ?? 32;
    const baseAlpha = ctx.globalAlpha;

    // ── MESH: la lettera cambia FORMA, non posizione (voce 62, 8/8) ────────
    // È l'ultima differenza con Kittl, ed è di natura diversa dalle altre: le
    // forme su tracciato spostano e ruotano i glifi, ma il loro disegno resta
    // quello del carattere. Qui il disegno stesso si deforma.
    //
    // ── PERCHÉ NON SI LEGGONO I CONTORNI DEL FONT ──
    // La strada «giusta» sarebbe estrarre i tracciati dei glifi e piegarne i
    // punti: vuole una libreria che sappia leggere i font (opentype e simili),
    // cioè **centinaia di kilobyte** su un editor che ha appena alzato un
    // tetto di 5.000 byte. Qui invece si deforma il RENDERING: la scritta si
    // disegna una volta su una tela di servizio e si ricopia a strisce
    // verticali, ognuna con la sua altezza. Il risultato è la stessa
    // deformazione, a costo quasi zero.
    //
    // ⚠️ Il limite, detto invece di lasciarlo scoprire: essendo una
    // deformazione del disegno e non dei contorni, ai forti ingrandimenti i
    // bordi sono quelli della tela di servizio. Sullo schermo e in stampa a
    // dimensioni normali non si distingue; su un poster ingrandito dieci volte
    // sì. La mesh «vera» resta un motore a sé, e non viene finta.
    const mesh = (this as TextboxInterno).textMesh;
    if (mesh && typeof document !== "undefined") {
      const w = Math.max(2, Math.ceil(this.width ?? 0));
      const h = Math.max(2, Math.ceil(this.height ?? 0));
      const tela = document.createElement("canvas");
      tela.width = w;
      tela.height = h;
      const tc = tela.getContext("2d");
      if (tc) {
        tc.translate(w / 2, h / 2);
        orig.call(this, tc);
        // strisce da 2 pixel: a 1 il disegno raddoppia di costo e la
        // differenza non si vede; a 4 comincia a comparire la scalettatura.
        const passo = 2;
        for (let x = 0; x < w; x += passo) {
          const u = x / w;
          // bombata: alta al centro · prospettiva: alta a sinistra
          const k = mesh === "bombata" ? Math.sin(u * Math.PI) : 1 - u;
          const alt = h * (1 + 0.5 * k);
          ctx.drawImage(tela, x, 0, passo, h, x - w / 2, -alt / 2, passo, alt);
        }
        return;
      }
    }

    if (effect === "eco") {
      const steps = 4;
      const dx = fontSize * 0.085;
      const dy = fontSize * 0.085;
      for (let i = steps; i >= 1; i--) {
        ctx.save();
        ctx.globalAlpha = baseAlpha * 0.14;
        ctx.translate(dx * i, dy * i);
        orig.call(this, ctx);
        ctx.restore();
      }
      orig.call(this, ctx);
      return;
    }

    // ── OMBRA A BLOCCO E 3D (voce 62, 8/8) ──
    // Kittl le ha, noi avevamo solo ombre sfocate. La differenza non è
    // estetica: un'ombra a blocco è **piena e netta**, ed è ciò che dà a un
    // poster l'aria stampata. `fabric.Shadow` non serve — sfoca o non sfoca,
    // ma resta UNA copia sola, e un'estrusione ne vuole molte.
    //
    // Si disegna la stessa scritta più volte, spostandola di poco, con il
    // colore dell'ombra; poi l'originale sopra. Il numero di copie è ciò che
    // separa le due: **una** per il blocco, **molte e vicine** per il 3D, che
    // è quello che rende la parete continua invece di una scaletta.
    //
    // ⚠️ Si cambia `this.fill` per il tempo delle copie e lo si rimette:
    // `_render` legge il riempimento mentre disegna, quindi è il solo punto in
    // cui si può colorare l'ombra senza toccare l'oggetto per davvero. Se
    // qualcosa lanciasse in mezzo, il testo resterebbe del colore dell'ombra:
    // per questo il ripristino sta in un `finally`.
    if (effect === "blocco" || effect === "rilievo") {
      const copie = effect === "blocco" ? 1 : 16;
      const passo = fontSize * (effect === "blocco" ? 0.085 : 0.011);
      const fillVero = this.fill;
      try {
        this.fill = OMBRA_PIENA;
        for (let i = copie; i >= 1; i--) {
          ctx.save();
          ctx.globalAlpha = baseAlpha;
          ctx.translate(passo * i, passo * i);
          orig.call(this, ctx);
          ctx.restore();
        }
      } finally {
        this.fill = fillVero;
      }
      orig.call(this, ctx);
      return;
    }

    if (effect === "glitch") {
      // ombra colorata disegnata a mano sul contesto (ctx.shadowColor/…)
      // invece di passare da `this.shadow`: Fabric legge `this.shadow` UNA
      // volta nel wrapper esterno `render()`, PRIMA di arrivare qui dentro,
      // quindi assegnarlo a runtime dentro `_render` arriva troppo tardi e
      // non produce nessun effetto visibile. Impostare le proprietà native
      // del canvas invece funziona sempre, indipendentemente da quando
      // Fabric stesso guarda `this.shadow`.
      const off = Math.max(3, fontSize * 0.065);

      ctx.save();
      ctx.globalAlpha = baseAlpha;
      ctx.shadowColor = "#FF2D6B";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = -off;
      ctx.shadowOffsetY = off * 0.3;
      orig.call(this, ctx);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = baseAlpha;
      ctx.shadowColor = "#26E0FF";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = off;
      ctx.shadowOffsetY = -off * 0.3;
      orig.call(this, ctx);
      ctx.restore();

      return;
    }

    orig.call(this, ctx);
  };
}
setupTextFxRender();

// gli effetti eco/glitch disegnano copie sfalsate FUORI dal riquadro che
// Fabric usa per la cache offscreen: senza disattivarla verrebbero tagliate.
// Stessa necessità della curva qui sotto — le due condizioni si combinano.
const needsUncachedRender = (o: fabric.Object): boolean => {
  const effect = (o as any).textEffect as TextEffect | undefined;
  const curve = (o as any).curve as number | undefined;
  // ⚠️ Blocco e rilievo entrano in questo elenco per la stessa ragione di
  // eco e glitch: disegnano copie FUORI dal riquadro che Fabric ritaglia per
  // la cache. Dimenticarli qui non darebbe un errore — darebbe un'ombra
  // tagliata a metà, che si nota solo guardando.
  return (
    effect === "eco" ||
    effect === "glitch" ||
    effect === "blocco" ||
    effect === "rilievo" ||
    !!(o as TextboxInterno).textMesh ||
    !!curve
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ VOCE 83 — «SCRIVO IL TITOLO IN BIANCO E POI TORNA NERO DA SOLO»
//
// Segnalato da Marco il 3/8, rimasto senza spiegazione per cinque giorni.
// Riprodotto in browser l'8/8, e la sequenza è questa:
//
//   1. testo nero, si applica un'ombra   → `effectBaseFill` = #000000
//   2. si cambia il colore in BIANCO     → schermo #ffffff, ricordato #000000
//   3. si cambia (o si riapplica) l'effetto → **il testo torna #000000**
//
// La causa era in questa funzione: leggeva `effectBaseFill` **prima** del
// colore attuale. Quel campo nasce per ricordare il colore quando il
// riempimento smette di essere un colore — con «contorno» diventa
// `transparent`, con una texture diventa un motivo — ma una volta scritto
// vinceva **per sempre**, anche dopo che l'utente aveva scelto un altro colore.
//
// ⚠️ «Senza che nessuno lo tocchi» si spiega così: non serve toccare il testo,
// basta una qualunque azione che riapplichi l'effetto. Il ritardo di mezz'ora
// resta non spiegato da questo meccanismo — nel codice non esiste nessun
// lavoro programmato — ma il sintomo che si vede è esattamente questo.
//
// Adesso il colore ATTUALE vince, e il ricordo serve solo quando il
// riempimento non è leggibile come colore. È l'ordine giusto: quello che
// l'utente vede sullo schermo è quello che ha scelto.
// ─────────────────────────────────────────────────────────────────────────────
const NON_COLORI = new Set(["", "transparent", "none", "rgba(0,0,0,0)"]);

const baseFill = (o: fabric.Object): string => {
  const f = o.fill;
  if (typeof f === "string" && !NON_COLORI.has(f.trim().toLowerCase())) return f;
  const saved = (o as any).effectBaseFill;
  return typeof saved === "string" && saved ? saved : "#1A1533";
};

export const applyTextEffect = (o: fabric.Object, effect: TextEffect) => {
  const t = o as fabric.Textbox;
  const fill = baseFill(t);
  (t as any).effectBaseFill = fill; // ricordiamo il colore "vero"
  (t as any).textEffect = effect;

  const fontSize = t.fontSize ?? 32;

  // reset totale, poi si applica il singolo effetto
  t.set({
    shadow: undefined,
    stroke: undefined,
    strokeWidth: 0,
    fill,
    backgroundColor: undefined,
  } as Partial<fabric.Textbox>);

  switch (effect) {
    case "ombra":
      t.set({
        shadow: new fabric.Shadow({
          color: "rgba(26,21,51,0.5)",
          blur: 6,
          offsetX: fontSize * 0.06,
          offsetY: fontSize * 0.1,
        }),
      });
      break;
    case "lift":
      t.set({
        shadow: new fabric.Shadow({
          color: "rgba(26,21,51,0.38)",
          blur: fontSize * 0.35,
          offsetX: 0,
          offsetY: fontSize * 0.12,
        }),
      });
      break;
    case "contorno":
      t.set({
        fill: "transparent",
        stroke: fill,
        strokeWidth: Math.max(1, fontSize / 24),
      });
      break;
    case "neon":
      t.set({
        fill: "#F4E9FF",
        stroke: "#C026D3",
        strokeWidth: Math.max(1, fontSize / 40),
        shadow: new fabric.Shadow({
          color: "#C026D3",
          blur: fontSize * 0.55,
          offsetX: 0,
          offsetY: 0,
        }),
      });
      break;
    case "splice":
      t.set({
        fill: "transparent",
        stroke: fill,
        strokeWidth: Math.max(1, fontSize / 26),
        shadow: new fabric.Shadow({
          color: "rgba(124,58,237,0.55)",
          blur: 0,
          offsetX: fontSize * 0.1,
          offsetY: fontSize * 0.1,
        }),
      });
      break;
    case "sfondo":
      t.set({ backgroundColor: "rgba(124,58,237,0.16)" });
      break;
    case "gradiente":
      t.set({
        fill: new fabric.Gradient({
          type: "linear",
          gradientUnits: "percentage",
          coords: { x1: 0, y1: 0, x2: 1, y2: 0 },
          colorStops: [
            { offset: 0, color: "#7C3AED" },
            { offset: 0.5, color: "#C026D3" },
            { offset: 1, color: "#FFB13D" },
          ],
        }) as unknown as string,
      });
      break;
    case "eco":
    case "glitch":
    case "blocco":
    case "rilievo":
      // il disegno vero e proprio (copie sfalsate) lo fa _render, patchato
      // una volta sola sul prototipo in setupTextFxRender(); qui basta aver
      // salvato textEffect e aver azzerato shadow/stroke/fill sopra.
      break;
    case "none":
    default:
      break;
  }

  t.set({ objectCaching: !needsUncachedRender(t) });
  t.dirty = true;
};

export const getTextEffect = (o?: fabric.Object | null): TextEffect =>
  ((o as any)?.textEffect as TextEffect) ?? "none";

// ── FORME DEL TESTO (voce 62, 8/8) ──────────────────────────────────────────
// Fino a oggi c'era UNA sola deformazione: l'arco. Kittl ne ha sei, ed è la
// differenza che si vede mettendo due lavori accanto — poster, magliette e
// copertine sono tipografia con effetti, non impaginazione.
//
// ── PERCHÉ SI RIUSA IL TRACCIATO INVECE DI DEFORMARE I GLIFI ──
// Fabric sa già disporre il testo lungo un `path`, ed è il meccanismo che
// l'arco usava dal #57. Cambiare FORMA vuol dire quindi cambiare **una
// stringa di path**, non scrivere un motore di deformazione: quattro forme
// costano quanto ne costava una. È anche il motivo per cui l'effetto resta
// **vivo e modificabile** invece di diventare un'immagine appiattita — che è
// il confine scritto nella voce 62.
//
// ⚠️ Quello che questo NON fa, detto invece di lasciarlo scoprire: i glifi
// restano nella loro forma e si dispongono lungo la linea, ruotando. Kittl
// deforma anche il disegno della lettera (mesh). Quella è un'altra cosa e
// costa un motore intero: qui non viene finta.
export type TextShape = "arco" | "onda" | "bandiera" | "cerchio" | "salita";

export const TEXT_SHAPES: { value: TextShape; label: string }[] = [
  { value: "arco", label: "Arco" },
  { value: "onda", label: "Onda" },
  { value: "bandiera", label: "Bandiera" },
  { value: "cerchio", label: "Cerchio" },
  { value: "salita", label: "Rise" },
];

/**
 * La riga di comando SVG della forma, per una larghezza `w` e un'intensità
 * `amount` (-100..100). Funzione **pura**: si prova senza un canvas, ed è il
 * pezzo dove i conti possono sbagliare.
 */
export const pathDellaForma = (
  shape: TextShape,
  w: number,
  amount: number,
): string => {
  const k = Math.min(100, Math.abs(amount)) / 100; // 0..1
  const verso = amount >= 0 ? 1 : -1;
  switch (shape) {
    case "cerchio": {
      // circonferenza = larghezza del testo, così il giro si chiude esatto.
      // `k` stringe o allarga il cerchio invece di non fare niente.
      const r = (w / (2 * Math.PI)) * (1 + k);
      // due semicerchi: uno solo non può tornare al punto di partenza.
      return `M 0 0 A ${r} ${r} 0 1 ${verso > 0 ? 1 : 0} ${2 * r} 0 A ${r} ${r} 0 1 ${verso > 0 ? 1 : 0} 0 0`;
    }
    case "onda": {
      // due gobbe: `T` riflette la curva precedente, quindi la seconda è
      // speculare senza doverne ricalcolare i punti.
      const a = k * w * 0.22 * verso;
      return `M 0 0 Q ${w / 4} ${-a} ${w / 2} 0 T ${w} 0`;
    }
    case "salita": {
      // «Rise»: la scritta sale da sinistra a destra, e sale **accelerando** —
      // una retta inclinata darebbe solo un testo storto, che è un'altra cosa.
      // La curva parte piatta e si alza verso la fine.
      const a = k * w * 0.42 * verso;
      return `M 0 0 Q ${w * 0.62} ${-a * 0.18} ${w} ${-a}`;
    }
    case "bandiera": {
      // una S: sale da una parte e scende dall'altra, come un drappo teso.
      const a = k * w * 0.2 * verso;
      return `M 0 0 C ${w * 0.3} ${-a} ${w * 0.7} ${a} ${w} 0`;
    }
    case "arco":
    default: {
      // ⚠️ `theta` non può arrivare a 0: `sin(0)` è 0 e il raggio diventerebbe
      // infinito (`Infinity` dentro una stringa di path la rende illeggibile a
      // Fabric, che smette di disegnare senza dare errore). Chi chiama non
      // arriva qui con 0 — la forma si toglie prima — ma questa funzione è
      // pubblica e provata da sola, quindi si difende.
      const theta = Math.max(0.01, k * Math.PI);
      const r = w / (2 * Math.sin(theta / 2));
      return `M 0 0 A ${r} ${r} 0 0 ${amount >= 0 ? 1 : 0} ${w} 0`;
    }
  }
};

/**
 * Il Textbox con le proprietà nostre e i due metodi interni di Fabric che
 * servono qui. ⚠️ Dichiararlo invece di spargere `as any` non è stile: il
 * budget `test:budgets` conta le asserzioni `as any` e le tiene sotto una
 * soglia, quindi ogni scorciatoia qui la pagherebbe qualcun altro dopo.
 */
// ⚠️ `path` è dichiarato `string` nei tipi di Fabric 5, ma a runtime vuole un
// oggetto `Path` — è così che funziona il testo su tracciato, ed è anche come
// lo usava già la curva del #57. Si dichiara qui una volta invece di forzare
// il tipo a ogni chiamata.
export type TextMesh = "bombata" | "prospettiva";

export const TEXT_MESHES: { value: TextMesh; label: string }[] = [
  { value: "bombata", label: "Bombata" },
  { value: "prospettiva", label: "Prospett." },
];

type TextboxInterno = Omit<fabric.Textbox, "path"> & {
  path?: fabric.Path;
  curve?: number;
  textShape?: TextShape;
  textTexture?: TextTexture;
  textMesh?: TextMesh;
  // La larghezza del riquadro PRIMA che la forma lo allargasse (voce 189).
  // Senza, togliere la forma lascia il riquadro largo per sempre.
  textWidthBeforeShape?: number;
  calcTextWidth?: () => number;
  initDimensions?: () => void;
};

// ─────────────────────────────────────────────────────────────────────────────
// TEXTURE DENTRO LE LETTERE (voce 62, 8/8)
//
// ── PERCHÉ SI GENERA INVECE DI CARICARLA ──
// Kittl mette immagini dentro i glifi. Un'immagine però va scaricata, pesa nel
// progetto e va servita da qualche parte. Qui il motivo si **disegna da
// codice** su un quadratino di 12-24 pixel che poi si ripete: zero file, zero
// rete, zero byte nel pacchetto — e si adatta al colore del testo invece di
// combatterlo.
//
// ⚠️ IL MOTIVO NON VIENE SALVATO NEL PROGETTO, e non è un dettaglio: un
// `Pattern` di Fabric si serializza come immagine in chiaro dentro il JSON, e
// dieci scritte diventerebbero decine di kilobyte dentro ogni salvataggio. Si
// salva **il nome** (`textTexture`) e si ridisegna all'apertura — la stessa
// scelta fatta per il tracciato delle forme poche ore fa, e per la stessa
// ragione: ciò che si può ricalcolare non si conserva.
// ─────────────────────────────────────────────────────────────────────────────
export type TextTexture = "righe" | "puntini" | "quadretti" | "grana";

export const TEXT_TEXTURES: { value: TextTexture; label: string }[] = [
  { value: "righe", label: "Righe" },
  { value: "puntini", label: "Punti" },
  { value: "quadretti", label: "Quadri" },
  { value: "grana", label: "Grana" },
];

/**
 * Misure del quadratino che si ripete. Pura: si prova senza un canvas.
 *
 * ⚠️ `scala` non è una rifinitura: senza, il motivo si vede solo sui testi
 * piccoli. Misurato guardando lo schermo — a corpo 96 un quadratino da 12
 * pixel è così fitto che i tratti si fondono, e la scritta esce semplicemente
 * «di un arancione più scuro». La prova che conta i colori diceva di sì (101 →
 * 242) mentre l'occhio diceva di no: il motivo c'era, non si distingueva.
 * Il quadratino cresce col corpo del testo, con un tetto perché su un titolo
 * enorme non diventi una bandiera a due righe.
 */
export const parametriMotivo = (t: TextTexture, scala = 1) => {
  const k = Math.max(1, Math.min(4, scala));
  const m = (x: number) => Math.round(x * k * 10) / 10;
  switch (t) {
    case "puntini":
      return { lato: m(14), passo: m(7), spessore: m(2.2) };
    case "quadretti":
      return { lato: m(18), passo: m(9), spessore: m(1.8) };
    case "grana":
      return { lato: m(24), passo: m(6), spessore: m(2.4) };
    case "righe":
    default:
      return { lato: m(14), passo: m(7), spessore: m(2.6) };
  }
};

/** Quanto ingrandire il motivo per un dato corpo del testo. */
export const scalaMotivo = (fontSize: number): number =>
  Math.max(1, Math.min(4, (fontSize || 32) / 34));

/**
 * Lo STACCO minimo, su 255, che l'inchiostro del motivo deve avere dal colore
 * del testo. Sotto questa soglia il motivo c'è ma non si distingue: è
 * esattamente la lettera «piatta» che la texture dovrebbe evitare.
 *
 * ⚠️ Il numero non è tondo per caso, è il piu' alto che NON cambia i colori
 * dove oggi la trama funziona. Il piu' scuro fra quelli è il blu della
 * palette, `#1A1533`: scurendolo lo stacco vale 22,95, quindi qualunque
 * soglia fino a 22 lo lascerebbe dov'è — ma 22 significa deciderlo per
 * novantacinque centesimi di punto, cioè un arrotondamento. 16 lascia il
 * margine e garantisce comunque il 6,3% di stacco.
 */
const STACCO_MINIMO = 16;

/**
 * L'INCHIOSTRO DEL MOTIVO: dato il colore del testo, il colore con cui si
 * disegna la trama dentro le lettere. Pura, e provata: è il pezzo che decide
 * se la texture si VEDE — un motivo troppo vicino al colore di fondo produce
 * lettere che sembrano piatte, cioè un effetto che non c'è.
 *
 * ⚠️ SI CHIAMAVA `scurisci`, E IL NOME ERA IL DIFETTO (22/8). Scuriva sempre,
 * moltiplicando per 0,55 — e `0 x 0,55 = 0`. Su un testo NERO il motivo
 * usciva nero su nero: il quadratino conteneva **un solo colore**, misurato,
 * contro i 21-35 di ogni altra tinta. Cioè il nero — il colore di testo piu'
 * comune che esista — applicava la trama e non succedeva niente, senza un
 * avviso. Il commento di allora il rischio lo conosceva gia' e scriveva
 * proprio questa frase; quello che mancava era il controllo.
 *
 * La regola nuova sta in una riga: **il verso conta meno dello stacco**.
 * Finche' c'è qualcosa da togliere si scurisce, come sempre — quindi viola,
 * arancione, blu e bianco restano identici a prima. Quando il colore è cosi'
 * scuro che scurirlo non stacca, si SCHIARISCE della stessa frazione, misurata
 * sullo spazio che resta verso il bianco. Il nero esce cosi' con lo stacco
 * esatto del bianco, 115 su 255: i due estremi sono l'uno lo specchio
 * dell'altro, e non c'è un capo della scala che vale meno dell'altro.
 *
 * Un colore che non si sa leggere torna scuro invece di lanciare: qui dentro
 * arrivano anche gradienti e motivi, e un'eccezione fermerebbe il disegno.
 */
export const inchiostroDelMotivo = (colore: string, quanto = 0.45): string => {
  const m = /^#([0-9a-f]{6})$/i.exec(colore.trim());
  if (!m) return "#1A1533";
  const n = parseInt(m[1], 16);
  const canale = (spostamento: number) => (n >> spostamento) & 255;
  // Il canale piu' alto decide il verso: è quello che ha piu' da perdere, e
  // se non stacca lui non stacca niente.
  const piuAlto = Math.max(canale(16), canale(8), canale(0));
  const schiarisce = piuAlto * quanto < STACCO_MINIMO;
  const tinto = (spostamento: number) => {
    const v = canale(spostamento);
    const t = schiarisce ? v + (255 - v) * quanto : v * (1 - quanto);
    return Math.min(255, Math.max(0, Math.round(t)));
  };
  const hex = (v: number) => v.toString(16).padStart(2, "0");
  return `#${hex(tinto(16))}${hex(tinto(8))}${hex(tinto(0))}`;
};

export const getTextTexture = (o?: fabric.Object | null): TextTexture | null =>
  ((o as TextboxInterno | null | undefined)?.textTexture as TextTexture) ?? null;

export const getTextMesh = (o?: fabric.Object | null): TextMesh | null =>
  ((o as TextboxInterno | null | undefined)?.textMesh as TextMesh) ?? null;

/** Mette (o toglie, con `null`) la deformazione del disegno. */
export const applyTextMesh = (o: fabric.Object, mesh: TextMesh | null) => {
  const t = o as TextboxInterno;
  t.textMesh = mesh ?? undefined;
  // ⚠️ Senza questo la deformazione viene TAGLIATA: cresce oltre il riquadro
  // che Fabric ritaglia per la cache, esattamente come le ombre a blocco.
  t.set({ objectCaching: !needsUncachedRender(t) });
  t.dirty = true;
  t.canvas?.requestRenderAll();
};

/** Mette (o toglie, con `null`) il motivo dentro le lettere. */
export const applyTextTexture = async (
  o: fabric.Object,
  tipo: TextTexture | null,
) => {
  const t = o as TextboxInterno;
  const base = baseFill(t);
  // ⚠️ IL COLORE VERO SI RICORDA PRIMA, e la prova ha mostrato perché: appena
  // il riempimento diventa un motivo, `fill` non è più una stringa — quindi
  // alla seconda chiamata `baseFill` non saprebbe più leggerlo e ripiegherebbe
  // sul colore predefinito. Togliendo la texture il testo diventava viola
  // scuro invece di tornare arancione: il colore scelto, perso in silenzio.
  (t as unknown as { effectBaseFill?: string }).effectBaseFill = base;
  t.textTexture = tipo ?? undefined;
  if (!tipo) {
    t.set({ fill: base });
    t.dirty = true;
    return;
  }
  // ⚠️ IL DISEGNO ARRIVA DIFFERITO, e non è eleganza: tenendolo qui dentro il
  // «Peso totale per aprire l'editor» sforava di 2.813 byte (1.678.813 su
  // 1.676.000). Il tetto non si alza — e questo codice serve solo a chi una
  // texture la applica davvero, quindi chi non la usa non lo scarica.
  // Nessuno aspetta questa promessa: su un progetto che si riapre con una
  // texture il testo compare a tinta unita per un lampo e poi si riempie.
  const { creaMotivo } = await import(
    "@/features/editor/utils/text-texture-motivi"
  );
  const tela = creaMotivo(
    tipo,
    base,
    inchiostroDelMotivo(base),
    scalaMotivo(t.fontSize ?? 32),
  );
  if (!tela) return;
  t.set({
    fill: new fabric.Pattern({
      source: tela as unknown as string,
      repeat: "repeat",
    }) as unknown as string,
  });
  t.canvas?.requestRenderAll();
  t.dirty = true;
};

export const getTextShape = (o?: fabric.Object | null): TextShape =>
  (o as TextboxInterno | null | undefined)?.textShape ?? "arco";

/**
 * Applica forma + intensità. `amount` 0 toglie la deformazione.
 *
 * ⚠️ `curve` resta la chiave dell'INTENSITÀ, con lo stesso significato di
 * prima: i progetti salvati quando esisteva solo l'arco si riaprono identici,
 * perché senza `textShape` la forma predefinita è «arco».
 */
/** La larghezza della riga piu' lunga: quella che la forma impone al riquadro. */
const larghezzaDellaRiga = (t: TextboxInterno) =>
  Math.max(40, t.calcTextWidth ? Number(t.calcTextWidth()) : Number(t.width ?? 200));

export const applyTextShape = (
  o: fabric.Object,
  shape: TextShape,
  amount: number,
) => {
  const t = o as TextboxInterno;
  t.curve = amount;
  t.textShape = shape;

  if (!amount) {
    t.set({ path: undefined } as Partial<fabric.Textbox>);
    // ── ⚠️ E SI RIMETTE IL RIQUADRO COM'ERA (voce 189, difetto di Marco) ──
    // Applicando la forma il riquadro viene allargato apposta, qui sotto, per
    // togliere il ritorno a capo. Fino al 20/8 quell'allargamento NON tornava
    // mai indietro: misurato in browser su «ONDA VERA» a corpo 56 dentro un
    // riquadro da 180 — con la forma diventa 330 su una riga, e riportando
    // l'intensità a zero restava **330 su una riga**. Due righe perse per
    // sempre, senza un errore che lo dicesse: esattamente «non posso più
    // tornare indietro».
    //
    // ⚠️ Si rimette SOLO se la larghezza è ancora quella che avevamo imposto
    // noi. Se nel frattempo la persona ha ridimensionato il riquadro a mano,
    // comanda lei: rimettere il numero vecchio le cancellerebbe il gesto.
    const memoria = t.textWidthBeforeShape;
    if (memoria !== undefined) {
      const nostra = larghezzaDellaRiga(t);
      if (Math.abs((t.width ?? 0) - nostra) < 1) {
        t.set({ width: memoria });
        t.initDimensions?.();
      }
      t.textWidthBeforeShape = undefined;
    }
    t.set({ objectCaching: !needsUncachedRender(t) });
    t.dirty = true;
    return;
  }

  // ── ⚠️ SU UN TRACCIATO IL TESTO STA SU UNA RIGA SOLA (8/8) ──
  // Difetto trovato guardando lo SCHERMO, non le asserzioni: «ONDA VERA» a
  // corpo 56 usciva come un groviglio illeggibile. La causa non era il
  // tracciato — misurato lungo 179 contro 162 di testo, quindi lo spazio
  // c'era — ma il ritorno a capo: un `Textbox` largo quanto la sua riga più
  // lunga spezzava il testo in DUE righe («ONDA» / «VERA»), e su un tracciato
  // ogni riga riparte dallo stesso punto. Le due righe finivano una sopra
  // l'altra.
  //
  // ⚠️ Vale anche per l'ARCO, che esiste dal #57: il testo curvo è stato
  // illeggibile in produzione da luglio per ogni scritta che andasse a capo.
  // Le forme di oggi non l'hanno causato, l'hanno reso evidente.
  //
  // Il rimedio è quello che fa Canva: curvando, la scritta diventa una riga.
  // Si allarga il riquadro fino a togliere il ritorno a capo — e ci si allarga
  // PRIMA di misurare, o si misurerebbe la larghezza vecchia.
  const misura = () => larghezzaDellaRiga(t);
  if ((t.textLines?.length ?? 1) > 1) {
    // La larghezza vera si ricorda PRIMA di allargare, e una volta sola: se
    // si riscrivesse a ogni cambio di forma, passare da «arco» a «onda»
    // memorizzerebbe il riquadro gia' allargato e la memoria non servirebbe
    // piu' a niente.
    if (t.textWidthBeforeShape === undefined) t.textWidthBeforeShape = t.width;
    t.set({ width: 1e5 });
    t.initDimensions?.();
    t.set({ width: Math.max(40, misura()) });
    t.initDimensions?.();
  }
  const w = Math.max(40, misura());

  const path = new fabric.Path(pathDellaForma(shape, w, amount), {
    visible: false,
  });

  // ⚠️ `set` passa da `unknown` e non da `any`: i tipi di Fabric 5 dichiarano
  // `path` come stringa mentre a runtime vuole l'oggetto, e le asserzioni
  // `as any` hanno un tetto contato da `test:budgets` — una scorciatoia qui la
  // pagherebbe la prossima persona che ne ha davvero bisogno.
  (t as unknown as fabric.Object).set({
    path,
    pathAlign: "center",
    pathSide: "left",
    pathStartOffset: 0,
    objectCaching: false,
  } as unknown as Partial<fabric.Object>);
  t.dirty = true;
};

/** L'intensità sola, sulla forma già scelta (retrocompatibile con il #57). */
export const applyCurve = (o: fabric.Object, amount: number) =>
  applyTextShape(o, getTextShape(o), amount);

// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ UN TESTO DEFORMATO NON SI RIAPRIVA — difetto TROVATO l'8/8, VIVO DAL #57
//
// Misurato in browser, con il controllo positivo accanto:
//   · testo con `curve` → `ed.loadJson(...)` fallisce: «e.isNotVisible is not
//     a function», e sul foglio non arriva niente;
//   · stesso testo SENZA deformazione → si riapre benissimo.
// Quindi non era il caricamento in generale: era il testo su tracciato. Il
// difetto non l'hanno introdotto le forme di oggi — le forme l'hanno solo
// FATTO VEDERE, perché la voce 62 pretende che un effetto «si riapra e si
// modifichi» e quindi la prova andava a guardare proprio lì.
//
// ── LA CAUSA ──
// Fabric serializza `path` come oggetto semplice, ma al ricaricamento lo
// rimette sul Textbox COSÌ COM'È, senza ricostruirlo come `fabric.Path`. Alla
// prima passata di disegno chiama `isNotVisible()` su quell'oggetto nudo, che
// non ha metodi. L'eccezione parte dentro `loadFromJSON`, cioè prima che
// qualunque codice nostro possa accorgersene.
//
// ── PERCHÉ SI RICALCOLA INVECE DI RIPARARE ──
// Il tracciato è un DERIVATO: da `textShape` e `curve` — che sono salvati e
// bastano — si rifà identico. Tentare di reidratare l'oggetto serializzato
// significherebbe fidarsi di una forma che Fabric può cambiare fra due
// versioni; ricalcolarlo dipende solo da codice nostro. Per lo stesso motivo
// il `path` viene TOLTO dal JSON prima del caricamento: se entra, esplode.
// È la stessa forma della normalizzazione dello sfondo (voce 84): ciò che non
// viaggia nel salvataggio si riapplica all'apertura.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Toglie i tracciati dai testi PRIMA del caricamento: sono derivati e
 * verrebbero rimessi come oggetti nudi, facendo fallire il disegno.
 *
 * Riceve e restituisce i dati già interpretati (non una stringa), e non lancia
 * mai: un JSON di forma inattesa deve poter essere caricato lo stesso.
 */
export const senzaTracciatiDelTesto = <T,>(data: T): T => {
  const oggetti = (data as { objects?: unknown[] } | null)?.objects;
  if (!Array.isArray(oggetti)) return data;
  for (const o of oggetti) {
    const obj = o as { type?: string; path?: unknown; fill?: unknown; textTexture?: unknown };
    if (!obj || typeof obj !== "object" || obj.type !== "textbox") continue;
    if (obj.path) delete obj.path;
    // ⚠️ E lo stesso vale per il MOTIVO dentro le lettere: un `Pattern`
    // serializzato porta con sé l'immagine in chiaro, e al ricaricamento
    // arriverebbe come oggetto nudo esattamente come il tracciato. Si toglie
    // il riempimento **solo se** c'è il nome per rifarlo — altrimenti si
    // cancellerebbe il colore di chi la texture non la usa.
    if (obj.textTexture && obj.fill && typeof obj.fill === "object") {
      delete obj.fill;
    }
  }
  return data;
};

/**
 * Rimette la deformazione DOPO il caricamento, ricalcolandola da `textShape` e
 * `curve`. Idempotente: si può chiamare su ogni percorso di apertura senza
 * chiedersi se un altro l'ha già fatto.
 */
export const normalizzaFormeTesto = (canvas: fabric.Canvas) => {
  for (const o of canvas.getObjects()) {
    if (o.type !== "textbox") continue;
    // il motivo prima della forma: rifà il riempimento, che la forma non tocca.
    // ⚠️ Non si aspetta: il disegno del motivo arriva differito, e mettere in
    // attesa il caricamento di un progetto per un riempimento sarebbe pagare
    // con l'apertura di tutti una cosa che riguarda un testo solo.
    const texture = getTextTexture(o);
    if (texture) void applyTextTexture(o, texture);
    const amount = getCurve(o);
    if (amount) applyTextShape(o, getTextShape(o), amount);
  }
};

export const getCurve = (o?: fabric.Object | null): number =>
  Number((o as TextboxInterno | null | undefined)?.curve ?? 0);
