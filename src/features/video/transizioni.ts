// ─────────────────────────────────────────────────────────────────────────────
// TRANSIZIONI FRA CLIP (2/8, voce 6 — la prima delle quattro).
//
// ── LA COSA CHE RENDE QUESTA FUNZIONE DIVERSA DA UN FILTRO ──
// Un filtro colora una clip e non cambia niente di quello che c'è intorno. Una
// transizione **accorcia il montaggio**: due clip da 5 s con una dissolvenza da
// 1 s non fanno 10 s, ne fanno 9 — perché quel secondo lo vivono insieme.
//
// Da lì viene tutto il lavoro. Se il tempo totale cambia, cambiano: dove cade
// il playhead, dove finisce ogni barra sulla timeline, **a che istante del
// filmato compaiono i testi**, e la lunghezza dell'audio. Metterla come
// un'opzione dell'esportazione e basta avrebbe prodotto un'anteprima che
// mostra un montaggio e un file che ne consegna un altro: il difetto che
// stiamo chiudendo oggi sui testi animati, ricreato accanto.
//
// Quindi il tempo si calcola **qui**, in un modulo puro, e anteprima, timeline
// ed esportazione lo leggono tutti da questo posto. Non è un accorgimento: è
// l'unica forma in cui i tre possono essere d'accordo per costruzione.
//
// ── PERCHÉ LA DURATA SI STRINGE DA SOLA, E NON SI RIFIUTA ──
// Una dissolvenza da 2 s fra due clip da 1 s non esiste: consumerebbe più
// tempo di quello che c'è. Rifiutarla vorrebbe dire un messaggio d'errore
// mentre qualcuno trascina un cursore. Si stringe al massimo possibile — metà
// della più corta delle due — e il numero mostrato è quello vero, non quello
// chiesto. Chi guarda vede subito che il cursore non sale oltre, e capisce.
// ─────────────────────────────────────────────────────────────────────────────

// ⚠️ NESSUN `import` DAI TIPI DEL PROGETTO, ed è una scelta.
// Questo modulo parla di TEMPO, non di clip: gli serve sapere quanto dura un
// pezzo e che transizione ha davanti, nient'altro. Legandolo a `VideoClip`
// sarebbe rimasto inutilizzabile dalla pagina dello Studio Video, che ha un
// suo tipo `Clip` con dentro il `File` e l'anteprima — e la conseguenza sarebbe
// stata un SECONDO calcolo del montaggio dentro la pagina. Due calcoli dello
// stesso tempo sono due tempi che prima o poi divergono, e a divergere
// sarebbero l'anteprima e il file.

/**
 * I tipi di transizione. Ognuno corrisponde a un `transition=` di `xfade`,
 * che è nel core ffmpeg.wasm che ospitiamo (verificato sulle stringhe della
 * sua tabella di opzioni, presenti nel binario).
 *
 * Sono **quattro** e non venti: xfade ne offre cinquanta, e un menu con
 * cinquanta voci di cui quarantasei nessuno userà mai è un modo di rendere
 * difficile trovare le quattro che servono.
 */
export const TIPI_TRANSIZIONE = ["dissolvenza", "nero", "bianco", "scorri"] as const;
export type TipoTransizione = (typeof TIPI_TRANSIZIONE)[number];

/** Il nome che vuole ffmpeg. Sta qui perché è la stessa scelta, non due. */
export const XFADE_DI: Record<TipoTransizione, string> = {
  dissolvenza: "fade",
  nero: "fadeblack",
  bianco: "fadewhite",
  scorri: "slideleft",
};

export interface Transizione {
  tipo: TipoTransizione;
  /** Durata chiesta, in secondi. Quella EFFETTIVA la decide `durataEffettiva`. */
  durata: number;
}

/** Il valore di partenza quando si accende una transizione. */
export const TRANSIZIONE_PREDEFINITA: Transizione = {
  tipo: "dissolvenza",
  durata: 0.5,
};
/** Sotto, non si vede: è un taglio con un difetto. */
export const DURATA_MIN = 0.1;
/** Oltre, non è più una giunzione fra due clip: è un effetto. */
export const DURATA_MAX = 2;

/**
 * Quanto dura DAVVERO la transizione che entra in `clip`, venendo da `prima`.
 *
 * Zero quando non c'è una clip prima (la prima del montaggio non ha niente da
 * cui uscire) o quando la transizione non è accesa.
 *
 * ⚠️ Il tetto è **metà della più corta delle due**, non metà della sola clip
 * che entra: una dissolvenza che consumasse tutta la clip precedente la farebbe
 * sparire, e chi l'ha messa nel montaggio non l'ha messa per non vederla.
 */
export const durataEffettiva = (
  clip: ClipTempo,
  prima: ClipTempo | undefined,
): number => {
  const t = clip.transition;
  if (!prima || !t || t.durata <= 0) return 0;
  const chiesta = Math.min(DURATA_MAX, Math.max(DURATA_MIN, t.durata));
  const tetto = Math.min(clip.durata, prima.durata) / 2;
  return Math.max(0, Math.min(chiesta, tetto));
};

/** Tutto ciò che serve al calcolo del tempo: una durata e una transizione. */
export interface ClipTempo {
  durata: number;
  transition?: Transizione;
}

export interface VoceMontaggio<T extends ClipTempo = ClipTempo> {
  clip: T;
  /** Quando questa clip comincia a vedersi, sul tempo del montaggio. */
  start: number;
  /** Quando smette. Fra `start` e `start + trans` è sovrapposta alla precedente. */
  end: number;
  /** La transizione che ENTRA in questa clip. 0 per la prima. */
  trans: number;
}

/**
 * Il montaggio: dove cade ogni clip sul tempo finale.
 *
 * Ogni clip comincia là dove finisce la precedente **meno** la durata della
 * transizione: è quella sottrazione, e nient'altro, a fare tutto il lavoro.
 */
export const montaggio = <T extends ClipTempo>(clips: T[]): VoceMontaggio<T>[] => {
  const voci: VoceMontaggio<T>[] = [];
  let cursore = 0;
  for (let i = 0; i < clips.length; i += 1) {
    const clip = clips[i];
    const trans = durataEffettiva(clip, clips[i - 1]);
    const start = Math.max(0, cursore - trans);
    const end = start + clip.durata;
    voci.push({ clip, start, end, trans });
    cursore = end;
  }
  return voci;
};

/** La durata del montaggio con le transizioni. Zero se non ci sono clip. */
export const durataMontaggio = (clips: ClipTempo[]): number => {
  const voci = montaggio(clips);
  return voci.length ? voci[voci.length - 1].end : 0;
};

export interface PosizioneMontaggio<T extends ClipTempo = ClipTempo> {
  /** La clip che si vede (o quella che ENTRA, durante una transizione). */
  clip: T;
  /** Tempo dentro quella clip. */
  local: number;
  /** La clip che ESCE, solo durante una transizione. */
  uscente?: T;
  /** Tempo dentro la clip uscente. */
  localUscente?: number;
  /**
   * Quanto è avanzata la transizione: 0 = si vede solo l'uscente,
   * 1 = si vede solo l'entrante. Fuori dalle transizioni vale 1.
   */
  mix: number;
}

/**
 * Da un istante del montaggio a che cosa si vede.
 *
 * ⚠️ Restituisce **due** clip durante la sovrapposizione, non una. È la
 * differenza che conta: l'anteprima disegna le due immagini una sull'altra col
 * `mix` come opacità, e l'esportazione passa lo stesso `mix` a `xfade`. Se
 * questa funzione ne tornasse una sola, l'anteprima mostrerebbe un taglio netto
 * dove il file ha una dissolvenza.
 */
export const posizioneA = <T extends ClipTempo>(
  clips: T[],
  time: number,
): PosizioneMontaggio<T> | null => {
  const voci = montaggio(clips);
  if (!voci.length) return null;
  const t = Math.max(0, time);

  // Si cerca dall'ULTIMA all'indietro: nella sovrapposizione due voci
  // contengono lo stesso istante, e quella giusta da mostrare "sopra" è
  // l'entrante. Cercando in avanti si troverebbe sempre l'uscente.
  for (let i = voci.length - 1; i >= 0; i -= 1) {
    const v = voci[i];
    if (t < v.start && i > 0) continue;
    const local = Math.min(Math.max(0, t - v.start), v.clip.durata);
    const precedente = voci[i - 1];
    if (v.trans > 0 && precedente && t < v.start + v.trans) {
      const avanzamento = (t - v.start) / v.trans;
      return {
        clip: v.clip,
        local,
        uscente: precedente.clip,
        localUscente: Math.min(
          Math.max(0, t - precedente.start),
          precedente.clip.durata,
        ),
        mix: Math.max(0, Math.min(1, avanzamento)),
      };
    }
    return { clip: v.clip, local, mix: 1 };
  }
  return null;
};

/**
 * Gli argomenti `xfade` per l'esportazione, uno per giunzione.
 *
 * `offset` è l'istante, **sul risultato accumulato fino a lì**, in cui la
 * transizione comincia. Si deriva dal montaggio invece di essere ricalcolato:
 * un secondo calcolo dello stesso numero è il modo in cui l'export si stacca
 * dall'anteprima.
 */
export interface PassoXfade {
  /** Indice della clip che entra (1 = la seconda). */
  indice: number;
  transition: string;
  durata: number;
  offset: number;
}

export const passiXfade = (clips: ClipTempo[]): PassoXfade[] => {
  const voci = montaggio(clips);
  const passi: PassoXfade[] = [];
  for (let i = 1; i < voci.length; i += 1) {
    const v = voci[i];
    if (v.trans <= 0) continue;
    const tipo = v.clip.transition?.tipo ?? "dissolvenza";
    passi.push({
      indice: i,
      transition: XFADE_DI[tipo] ?? "fade",
      durata: Number(v.trans.toFixed(3)),
      // La transizione comincia quando la clip entrante comincia a vedersi.
      offset: Number(v.start.toFixed(3)),
    });
  }
  return passi;
};
