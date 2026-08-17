// ─────────────────────────────────────────────────────────────────────────────
// IL VIDEO SULLA TELA DELL'EDITOR GRAFICO (voce 159, 17/8)
//
// ── PERCHÉ UNA CLASSE E NON UN'IMMAGINE FINTA ──
// Lo Studio Video ha già i suoi filmati: questa è la TELA dell'editor, dove
// un video è un oggetto come una foto — si trascina, si scala, sta sopra o
// sotto un testo. La strada più corta sarebbe incollare un fotogramma fisso:
// ma «il video si vede muoversi» è la voce, e un fermo immagine che finge
// sarebbe la bugia della roadmap riverniciata.
//
// ── COME FUNZIONA, IN TRE RIGHE ──
// `fabric.Video` è una `fabric.Image` il cui elemento è un `<video>` muto e
// in loop: il disegno lo fa il `_render` di Image (`drawImage` del frame
// corrente), quindi MUOVERE il fotogramma costa solo un ridisegno, e l'EXPORT
// ferma (PNG, PDF, PPTX) esce col fotogramma che si vede — dichiarato nella
// voce, non scoperto dall'utente. Un battito unico (requestAnimationFrame)
// ridisegna le tele che hanno almeno un video in riproduzione, e si spegne
// da solo quando l'ultimo si ferma.
//
// ── LA MEMORIA DEL SECONDO ──
// `videoTime` viaggia nel progetto dentro JSON_KEYS assieme a `src`: chiude
// e riapre, e il video riprende dallo stesso fotogramma (poi continua, muto,
// come fa Canva). La serializzazione ereda tutto da Image — `src` qui è
// l'indirizzo del video nel nostro spazio, e il save-guard che non permette
// di salvare un'immagine senza indirizzo protegge anche questa, stessa
// modalità di perdita, stesso rimedio.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

/** Un oggetto video sulla tela: un'immagine che sa riprendere a muoversi. */
export interface VideoTela extends fabric.Image {
  play(): void;
  pause(): void;
  /** Sta girando adesso? (metodo, non getter: `createClass` copia i getter
   *  come VALORE invocandoli sul letterale — il prototipo resterebbe con un
   *  booleano fermo per sempre, trovato dalla prova a fuoco della 159.) */
  staGirando(): boolean;
  /** Il secondo dell'ultimo fotogramma mostrato. Si salva col progetto. */
  videoTime: number;
}

/** Le proprietà che un video porta nel documento oltre a quelle di Image. */
export const PROPS_VIDEO = ["videoTime"];

/** I video che stanno girando adesso, su qualunque pagina. */
const attivi = new Set<fabric.Object>();
let idBattito: number | null = null;

const battito = () => {
  idBattito = null;
  const tele = new Set<fabric.StaticCanvas>();
  for (const oggetto of attivi) {
    // ⚠️ IL FOTOGRAMMA AVANZA SOLO SE LA CACHE DELL'OGGETTO SI SPORCA: con
    // `objectCaching` (che sta acceso) Image ridisegna dalla sua cache, e
    // senza `dirty` il video resterebbe FERMO AL PRIMO FOTogramma anche con
    // l'elemento che gira — trovato dalla prova a fuoco della 159, che due
    // campioni del foglio trovava identici.
    (oggetto as unknown as { dirty: boolean }).dirty = true;
    const tela = (oggetto as unknown as { canvas?: fabric.Canvas }).canvas;
    if (tela) tele.add(tela);
  }
  tele.forEach((tela) => tela.requestRenderAll());
  if (attivi.size > 0) idBattito = requestAnimationFrame(battito);
};

const avviaBattitoSeServe = () => {
  if (idBattito === null && attivi.size > 0) idBattito = requestAnimationFrame(battito);
};

/** `HTMLVideoElement` pronto: metadata letti e primo fotogramma decodificato. */
export const creaElementoVideo = (url: string): Promise<HTMLVideoElement> =>
  new Promise((resolve, reject) => {
    const el = document.createElement("video");
    // Muto e in loop dal momento in cui nasce: sulla tela è un'ANTEPRIMA,
    // non un player — l'audio del progetto vive nello Studio Video (voce 160).
    el.muted = true;
    el.loop = true;
    el.playsInline = true;
    el.crossOrigin = "anonymous";
    el.preload = "auto";
    const via = () => resolve(el);
    const male = () => {
      el.removeAttribute("src");
      reject(new Error("video-non-caricato"));
    };
    el.addEventListener("loadeddata", via, { once: true });
    el.addEventListener("error", male, { once: true });
    el.src = url;
  });

/** L'elemento di un oggetto video, se l'oggetto lo è davvero. */
const elementoDi = (oggetto: fabric.Object): HTMLVideoElement | null => {
  const el = (oggetto as unknown as { _element?: HTMLVideoElement })._element;
  return el instanceof HTMLVideoElement ? el : null;
};

const aggancia = (oggetto: fabric.Object, el: HTMLVideoElement) => {
  const riaccendi = () => {
    if (!el.paused) {
      attivi.add(oggetto);
      avviaBattitoSeServe();
    }
  };
  el.addEventListener("play", () => {
    attivi.add(oggetto);
    avviaBattitoSeServe();
  });
  el.addEventListener("pause", () => attivi.delete(oggetto));
  // `timeupdate` arriva dal browser circa quattro volte al secondo mentre
  // gira: aggiorna la memoria del fotogramma E tiene viva la pittura. Il
  // battito principale viaggia su requestAnimationFrame, ma rAF sta FERMO
  // in una scheda di secondo piano (e nei browser di prova): ogni otto
  // tick un ridisegno sincrono fa da riserva, così il foglio non resta
  // mai al fotogramma di nascita per colpa di un ciclo d'animazione
  // fermo. Due al secondo, su una tela tipica: poco piu' di nulla.
  let tick = 0;
  el.addEventListener("timeupdate", () => {
    (oggetto as unknown as { videoTime: number }).videoTime = el.currentTime;
    (oggetto as unknown as { dirty?: boolean }).dirty = true;
    const tela = (oggetto as unknown as { canvas?: { requestRenderAll(): void; renderAll(): void } }).canvas;
    if (tela) {
      tela.requestRenderAll();
      if (++tick % 2 === 0) tela.renderAll();
    }
  });
  // Un video rimosso dal foglio che continuasse a decodificare resterebbe
  // invisibile e vivo: la pausa qui lo spegne davvero.
  oggetto.on("removed", () => {
    el.pause();
    attivi.delete(oggetto);
  });
  // ⚠️ IL PRIMO FOTOGRAMMA NON PUO' DIPENDERE DA requestAnimationFrame:
  // in una scheda in secondo piano (e nei browser di prova) rAF sta fermo,
  // e il foglio riaperto resterebbe bianco finché la scheda non viene
  // guardata. Un ridisegno sincrono poco dopo l'arrivo sulla tela copre
  // quel caso; l'animazione continua poi col battito, dove rAF vive.
  oggetto.on("added", () => {
    riaccendi();
    setTimeout(() => {
      (oggetto as unknown as { dirty?: boolean }).dirty = true;
      (oggetto as unknown as { canvas?: { renderAll(): void } }).canvas?.renderAll();
    }, 350);
  });
};

let registrata = false;

/** Registra `fabric.Video` una volta sola: dopo, loadFromJSON lo trova da sé. */
export const registraVideoTela = (): void => {
  if (registrata || typeof window === "undefined") return;
  registrata = true;

  const classe = (fabric as unknown as { util: { createClass: Function } }).util.createClass(
    fabric.Image,
    {
      type: "video",

      initialize(this: fabric.Image & { videoTime: number }, element?: HTMLVideoElement, options?: Record<string, unknown>) {
        (this as unknown as { callSuper: (nome: string, ...argomenti: unknown[]) => void }).callSuper(
          "initialize",
          element,
          options,
        );
        // ⚠️ IL <video> NON HA NE' `.width` (l'attributo, 0 se assente) NE'
        // `naturalWidth` (solo <img>): senza questo rigo fabric gli mette
        // addosso larghezza zero, scaleToWidth fa 1080/0 e l'oggetto nasce
        // con coordinate NaN — un riquadro invisibile che non lancia errori
        // e non si puo' nemmeno selezionare. Le misure vere stanno nelle
        // proprieta' videoWidth/videoHeight del decodificatore.
        if (element instanceof HTMLVideoElement) {
          const io = this as unknown as { width?: number; height?: number };
          if (!io.width && element.videoWidth) io.width = element.videoWidth;
          if (!io.height && element.videoHeight) io.height = element.videoHeight;
        }
        this.videoTime =
          typeof options?.videoTime === "number" ? (options.videoTime as number) : 0;
        if (element) aggancia(this, element);
      },

      toObject(this: fabric.Image, propertiesToInclude?: string[]) {
        return (
          this as unknown as { callSuper: (nome: string, ...argomenti: unknown[]) => unknown }
        ).callSuper("toObject", PROPS_VIDEO.concat(propertiesToInclude ?? []));
      },

      play(this: fabric.Image) {
        const el = elementoDi(this);
        if (el) void el.play().catch(() => {});
      },

      pause(this: fabric.Image) {
        elementoDi(this)?.pause();
      },

      // ⚠️ METODO E NON GETTER: createClass copia le proprietà del letterale
      // invocandole sul letterale stesso — un getter qui diventerebbe un
      // booleano calcolato UNA volta, prima che l'elemento esista.
      staGirando(this: fabric.Image) {
        const el = elementoDi(this);
        return !!el && !el.paused;
      },
      dispose(this: fabric.Image) {
        const el = elementoDi(this);
        el?.pause();
        attivi.delete(this);
        const su = (fabric.Image.prototype as unknown as { dispose?: () => void }).dispose;
        if (typeof su === "function") su.call(this);
      },
    },
  ) as unknown as {
    new (element?: HTMLVideoElement, options?: Record<string, unknown>): fabric.Image & { videoTime: number };
    fromObject: (oggetto: Record<string, unknown>, callback: (istanza: fabric.Image | null, errore?: boolean) => void) => void;
  };

  classe.fromObject = (oggetto, callback) => {
    const src = typeof oggetto.src === "string" ? oggetto.src : "";
    const riprendiDa = typeof oggetto.videoTime === "number" ? oggetto.videoTime : 0;
    creaElementoVideo(src)
      .then((el) => {
        let fatto = false;
        const pronto = () => {
          if (fatto) return;
          fatto = true;
          const istanza = new classe(el, oggetto);
          callback?.(istanza, false);
          // L'anteprima riparte muta, come all'inserimento (voce 159: si vede
          // muoversi). Il play dopo il callback: l'oggetto deve già esistere
          // quando la tela comincia a ridisegnare.
          void el.play().catch(() => {});
        };
        if (riprendiDa > 0) {
          el.addEventListener("seeked", pronto);
          // Ripiego: se il seek non parte — file già su quel fotogramma, o un
          // decodificatore che non genera l'evento — non si resta appesi.
          setTimeout(pronto, 400);
          try {
            const durata = Number.isFinite(el.duration) ? el.duration : 0;
            el.currentTime = durata > 0 ? Math.min(riprendiDa, Math.max(0, durata - 0.05)) : riprendiDa;
          } catch {
            pronto();
          }
        } else {
          pronto();
        }
      })
      .catch(() => callback?.(null, true));
  };

  (fabric as unknown as Record<string, unknown>).Video = classe;
};

/** L'oggetto è un video della tela? (controllo difensivo, mai `instanceof`.) */
export const comeVideo = (o: fabric.Object | null | undefined): VideoTela | null =>
  o && (o as unknown as { type?: string }).type === "video"
    ? (o as unknown as VideoTela)
    : null;

/** Quanti video stanno girando, e il battito è acceso? (Solo per le prove.) */
export const diagnosticaVideo = (): { attivi: number; battito: boolean } => ({
  attivi: attivi.size,
  battito: idBattito !== null,
});
