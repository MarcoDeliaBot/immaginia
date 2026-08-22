// ==========================================================================
// LE ANTEPRIME «Aa» DEGLI EFFETTI DEL TESTO — SOLO LA FACCIATA
// ==========================================================================
// Ogni riquadro della sezione «Effetti» mostra la parola «Aa» con l'effetto
// addosso e il nome sotto: si sceglie guardando, non leggendo un elenco di
// parole. Prima c'erano ventitre' nomi e nessuna immagine, e l'unico modo di
// sapere che cosa fosse «Splice» era premerlo.
//
// ⚠️ QUESTA NON E' LA MACCHINA VERA. Sono regole di CSS statico, scritte a
// mano e approvate da Marco, che SOMIGLIANO all'effetto. Il motore che
// disegna davvero sulla tela vive in `utils/text-effects.ts` e qui NON viene
// chiamato: farlo per ventitre' riquadri a ogni cambio di selezione
// vorrebbe dire ventitre' disegni fuori schermo per una miniatura alta
// ventotto pixel. L'anteprima e' un'anteprima.
//
// ⚠️ E STA IN `catalogs/` PER UN MOTIVO PRECISO: e' un ELENCO DI DATI, non
// interfaccia. `scripts/check-grafica.mjs` legge i soli `.tsx` e salta
// comunque questa cartella — i colori scritti qui dentro sono il CONTENUTO
// dell'effetto (il magenta del neon E' il neon), non lo stile della pagina.
// Se questa tabella vivesse dentro il componente, ogni tinta di ogni effetto
// verrebbe contata come un colore fuori tema, e il cancello direbbe che la
// grafica e' peggiorata mentre invece e' migliorata.
// ==========================================================================
import type { CSSProperties } from "react";

export type AnteprimaEffetto = {
  /** Applicato alle due lettere insieme. */
  testo?: CSSProperties;
  /**
   * Applicato alla SOLA seconda lettera. Serve a «Onda» e a «Rise», che non
   * si vedono su una lettera sola: sono un dislivello fra due lettere.
   */
  seconda?: CSSProperties;
};

/** Chiave = il `value` dell'effetto in `utils/text-effects.ts`. */
export const ANTEPRIME_EFFETTI: Record<string, AnteprimaEffetto> = {
  // — TEXT_EFFECTS: colore e profondita' —
  none: {},
  ombra: { testo: { textShadow: "2px 3px 0 rgba(120,120,140,.55)" } },
  lift: { testo: { textShadow: "0 6px 9px rgba(60,60,90,.45)" } },
  // ⚠️ ANCHE QUI SI SVUOTA IL RIEMPIMENTO, NON `color` (22/8, seconda volta).
  //   Il bordo e' disegnato con `currentColor`, quindi `color: transparent`
  //   non lasciava le lettere vuote: le CANCELLAVA. Misurato in Chromium,
  //   riquadro 120x60: **zero** pixel dipinti su 7.200 — il riquadro
  //   «Contorno» era vuoto tanto quanto le quattro trame, e per la stessa
  //   ragione esatta. Lo stesso vale per «Splice» qui sotto, dove restava
  //   visibile la sola ombra magenta: le lettere non c'erano.
  contorno: {
    testo: {
      WebkitTextStroke: "1.4px currentColor",
      WebkitTextFillColor: "transparent",
    },
  },
  neon: {
    testo: {
      color: "#fff",
      textShadow: "0 0 5px #c026d3,0 0 12px #c026d3,0 0 20px #7c3aed",
    },
  },
  splice: {
    testo: {
      WebkitTextStroke: "1.2px currentColor",
      WebkitTextFillColor: "transparent",
      textShadow: "3px 3px 0 #c026d3",
    },
  },
  sfondo: {
    testo: {
      background: "#ffb13d",
      color: "#231a0a",
      padding: "0 6px",
      borderRadius: "4px",
    },
  },
  gradiente: {
    testo: {
      background: "linear-gradient(120deg,#7c3aed,#c026d3)",
      WebkitBackgroundClip: "text",
      backgroundClip: "text",
      color: "transparent",
    },
  },
  eco: {
    testo: {
      textShadow: "3px 3px 0 rgba(192,38,211,.5),6px 6px 0 rgba(192,38,211,.25)",
    },
  },
  glitch: { testo: { textShadow: "-2px 0 #22d3ee,2px 0 #ef4444" } },
  blocco: { testo: { textShadow: "4px 4px 0 #1a1533" } },
  rilievo: {
    testo: {
      textShadow:
        "1px 1px 0 #a78bfa,2px 2px 0 #8b5cf6,3px 3px 0 #7c3aed,4px 4px 3px rgba(0,0,0,.3)",
    },
  },

  // — TEXT_SHAPES: forma del testo —
  arco: { testo: { transform: "rotate(-7deg)" } },
  onda: { seconda: { transform: "translateY(4px)" } },
  bandiera: { testo: { transform: "skewY(-7deg)" } },
  cerchio: { testo: { transform: "rotate(14deg)" } },
  salita: { seconda: { transform: "translateY(-4px) scale(1.15)" } },

  // — TEXT_TEXTURES: trame. Usano `currentColor`, cosi' la trama e' del
  //   colore del testo del riquadro e non di una tinta decisa qui.
  //
  //   ⚠️ E PER QUESTO SI SVUOTA `-webkit-text-fill-color`, NON `color`
  //   (22/8). Fino a oggi tutte e quattro scrivevano `color: "transparent"`,
  //   copiando la riga di «gradiente» — dove pero' funziona, perche' li' le
  //   due tinte sono scritte a mano. Qui no: `currentColor` E' il valore
  //   calcolato di `color` sullo stesso elemento, quindi valeva
  //   `transparent`, e il gradiente dipingeva trasparente ritagliato dentro
  //   lettere trasparenti. Misurato in Chromium, riquadro 120x60: **zero**
  //   pixel dipinti su 7.200, tutte e quattro. Nessun errore, nessuna
  //   console rossa — solo quattro riquadri vuoti che sembravano «effetti
  //   che non fanno niente».
  //   `WebkitTextFillColor` svuota il riempimento del glifo e lascia `color`
  //   intatto, cosi' `currentColor` torna a valere il colore vero del testo:
  //   che e' esattamente l'intenzione scritta qui sopra, e regge anche di
  //   notte, dove una tinta fissa dipingerebbe scuro su scuro. —
  righe: {
    testo: {
      background:
        "repeating-linear-gradient(0deg,currentColor 0 2px,transparent 2px 4px)",
      WebkitBackgroundClip: "text",
      backgroundClip: "text",
      WebkitTextFillColor: "transparent",
    },
  },
  puntini: {
    testo: {
      background: "radial-gradient(currentColor 1px,transparent 1.2px) 0 0/4px 4px",
      WebkitBackgroundClip: "text",
      backgroundClip: "text",
      WebkitTextFillColor: "transparent",
    },
  },
  quadretti: {
    testo: {
      background:
        "repeating-conic-gradient(currentColor 0 25%,transparent 0 50%) 0 0/6px 6px",
      WebkitBackgroundClip: "text",
      backgroundClip: "text",
      WebkitTextFillColor: "transparent",
    },
  },
  grana: {
    testo: {
      background:
        "repeating-linear-gradient(45deg,currentColor 0 1px,transparent 1px 3px)",
      WebkitBackgroundClip: "text",
      backgroundClip: "text",
      WebkitTextFillColor: "transparent",
    },
  },

  // — TEXT_MESHES: deformazioni —
  bombata: { testo: { transform: "perspective(40px) rotateX(9deg)" } },
  prospettiva: { testo: { transform: "perspective(60px) rotateY(22deg)" } },
};

/**
 * I titoli delle quattro famiglie di effetti.
 *
 * ⚠️ Scritti in italiano qui e non nel dizionario, come gia' i nomi degli
 * effetti stessi («Ombra», «Arco», «Grana») in `utils/text-effects.ts`: sono
 * l'etichetta del catalogo, e aggiungerli al dizionario vorrebbe dire
 * toccare trentuno traduzioni per quattro parole. Il giorno che gli effetti
 * si traducono, si traducono tutti insieme e da qui.
 */
export const FAMIGLIE_EFFETTI = {
  effetti: "Colore e profondità",
  forme: "Forma del testo",
  trame: "Trame",
  deformazioni: "Deformazioni",
} as const;
