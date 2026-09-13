// ─────────────────────────────────────────────────────────────────────────────
// LE REGOLE DI RITMO DEI REEL (voce 4 — incarico 339).
//
// Il difficile della voce 4 non è montare un video: è DECIDERE IL RITMO. Le
// decisioni stanno tutte qui, sono FUNZIONI PURE e hanno un numero scritto
// accanto, perché una regola senza il suo numero non si discute: si subisce.
// Chi trova il risultato insopportabile non cerca nel codice una magia: cambia
// una costante, e la prova della costante lo segue.
//
// Zero import: da un testo o da un numero di foto a uno storyboard di scene,
// senza canvas, senza rete e senza AI (la voce 4 qui è regole, non chiamate).
// Prove: tests/reel-ritmo-339.test.ts.
// ─────────────────────────────────────────────────────────────────────────────

// ── LE COSTANTI CHE SI DISCUTONO ────────────────────────────────────────────
/** Secondi che una scena di testo dura OLTRE il tempo di lettura: respiro. */
export const DURATA_BASE_TESTO = 1.8;
/** Quanto rallenta la durata per ogni carattere della scena (~13 al secondo:
 *  la velocità di chi legge con calma su un telefono). */
export const SECONDI_PER_CARATTERE = 0.075;
/** Nessuna scena di testo dura più di così: un paragrafo non è una scena. */
export const DURATA_MAX_TESTO = 7;
/** Ogni foto dura così. Semplice, e il montaggio la cambia a mano se vuole. */
export const DURATA_FOTO = 2.6;
/** La dissolvenza tra le scene (la «pausa» del reel: due scene vivono lo
 *  stesso mezzo secondo). È la transizione predefinita di casa. */
export const DISSOLVENZA = 0.5;
/** Oltre questa lunghezza una frase si spezza: un testo che esce dal
 *  fotogramma non è una scena, è un refuso. */
export const LIMITE_FRASE = 140;
/** Quanto si stringe l'inquadratura all'ultimo keyframe: il movimento che fa
 *  capire «questa immagine è viva» senza mai uscire dal bordo. */
export const ZOOM_FINALE = 0.92;

/** Le scene da testo nascono su questi gradienti, in ciclo. Colori del
 *  marchio, scuro abbastanza da tenere il testo bianco leggibile. */
export const PALETTE: { da: string; a: string }[] = [
  { da: "#1E1B4B", a: "#7C3AED" },
  { da: "#0B1220", a: "#2563EB" },
  { da: "#3B0764", a: "#DB2777" },
  { da: "#052E16", a: "#059669" },
];

// ── I TIPI DELLO STORYBOARD ─────────────────────────────────────────────────
export type MovimentoReel = "zoom-out" | "zoom-in" | "pan";

export interface ScenaReel {
  /** Posizione nella sequenza, da 0. */
  indice: number;
  /** Il testo della scena: sempre presente da testo, mai presente da foto. */
  testo: string | null;
  durata: number;
  movimento: MovimentoReel;
  /** I due colori del gradiente di fondo (le foto non lo vogliono). */
  fondo: { da: string; a: string } | null;
}

export interface StoryboardReel {
  scene: ScenaReel[];
  /** Il formato del reel: verticale, quello delle piattaforme. */
  formato: "9:16";
  durataTotale: number;
}

// ── LE REGOLE ───────────────────────────────────────────────────────────────

/** Il testo si spezza su blocchi e frasi: due ritorni a capo separano sempre,
 *  poi contano `. ! ? …`. Una frase più lunga del limite si spezza sull'ultima
 *  virgola che sta sotto il limite — se non c'è, sull'ultima parola. */
export const spezzaTesto = (testo: string): string[] => {
  const blocchi = testo
    .split(/\n{2,}/)
    .map((b) => b.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const frasi: string[] = [];
  for (const blocco of blocchi) {
    const pezzi = blocco
      .split(/(?<=[.!?…])\s+/)
      .map((p) => p.trim())
      .filter(Boolean);
    for (const pezzo of pezzi) {
      if (pezzo.length <= LIMITE_FRASE) {
        frasi.push(pezzo);
        continue;
      }
      // troppo lunga: si spezza sulle virgole, poi per forza sulle parole
      let resto = pezzo;
      while (resto.length > LIMITE_FRASE) {
        const finestra = resto.slice(0, LIMITE_FRASE);
        const taglio = Math.max(finestra.lastIndexOf(", "), finestra.lastIndexOf(" "));
        const lato = taglio > 0 ? taglio + 1 : LIMITE_FRASE;
        frasi.push(resto.slice(0, lato).trim());
        resto = resto.slice(lato).trim();
      }
      if (resto) frasi.push(resto);
    }
  }
  return frasi;
};

/** La durata di una scena di testo: il respiro più il tempo di lettura, con
 *  un pavimento (una parola sola si deve poter vedere) e un tetto. */
export const durataScena = (testo: string): number => {
  const grezza = DURATA_BASE_TESTO + SECONDI_PER_CARATTERE * testo.length;
  return Math.min(DURATA_MAX_TESTO, Math.max(DURATA_BASE_TESTO, grezza));
};

/** Il movimento alterna in modo prevedibile: le scene pari si allargano
 *  (zoom-out), le dispari stringono (zoom-in). Il terzo tipo («pan») serve
 *  alle foto e lo decide `storyboardDaFoto`. */
export const movimentoPer = (indice: number): MovimentoReel =>
  indice % 2 === 0 ? "zoom-out" : "zoom-in";

/** Il fondo ciclico: stessa scena, stesso colore, a ogni rigenerazione. */
export const fondoPer = (indice: number): { da: string; a: string } =>
  PALETTE[indice % PALETTE.length];

/** I tempi sul montaggio: ogni scena comincia DISSOLVENZA prima che la
 *  precedente finisca (la stessa regola di `montaggio` in transizioni.ts —
 *  con scene dal pavimento 1.8 s il tetto di `durataEffettiva` non scende mai
 *  sotto la dissolvenza, quindi i due conti non possono divergere). */
export const tempiScene = (
  sb: Pick<StoryboardReel, "scene">,
): { indice: number; start: number; end: number }[] => {
  let start = 0;
  return sb.scene.map((scena, indice) => {
    const inizio = indice === 0 ? 0 : start - DISSOLVENZA;
    const fine = inizio + scena.durata;
    start = fine;
    return { indice, start: inizio, end: fine };
  });
};

/** Da un testo a uno storyboard: una frase, una scena; il testo cade a tempo
 *  (i tempi esatti li dà `tempiScene`), il movimento e il fondo alternano. */
export const storyboardDaTesto = (testo: string): StoryboardReel => {
  const frasi = spezzaTesto(testo);
  const scene: ScenaReel[] = frasi.map((frase, indice) => ({
    indice,
    testo: frase,
    durata: durataScena(frase),
    movimento: movimentoPer(indice),
    fondo: fondoPer(indice),
  }));
  const tempi = tempiScene({ scene });
  return {
    scene,
    formato: "9:16",
    durataTotale: tempi.length ? tempi[tempi.length - 1].end : 0,
  };
};

/** Da un gruppo di foto a uno storyboard: l'ordine è quello di chi le ha
 *  scelte (non è un algoritmo: è una scelta che era già stata fatta), le
 *  durate sono uguali, il movimento alterna zoom-in e pan orizzontale. Il
 *  fondo non serve: la scena È la foto. */
export const storyboardDaFoto = (quante: number): StoryboardReel => {
  const scene: ScenaReel[] = [];
  for (let indice = 0; indice < quante; indice += 1) {
    scene.push({
      indice,
      testo: null,
      durata: DURATA_FOTO,
      movimento: indice % 2 === 0 ? "zoom-in" : "pan",
      fondo: null,
    });
  }
  const tempi = tempiScene({ scene });
  return {
    scene,
    formato: "9:16",
    durataTotale: tempi.length ? tempi[tempi.length - 1].end : 0,
  };
};
