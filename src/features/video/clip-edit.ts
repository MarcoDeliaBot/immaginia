// ─────────────────────────────────────────────────────────────────────────────
// TAGLIARE E SPOSTARE UNA CLIP — LA MATEMATICA (28/7).
//
// ── PROVENIENZA ──
// Le invarianti qui sotto sono state ricavate LEGGENDO
// `apps/web/src/timeline/group-resize/compute-resize.ts` di
// opencut-app/opencut-classic (MIT, Copyright 2025-2026 OpenCut). Nessuna riga
// e' stata copiata: quel file lavora su tick interi (`TICKS_PER_SECOND =
// 120000`) con assert che lanciano sui non-interi e su una frequenza razionale
// `{numerator, denominator}`. Immaginia tiene i tempi in secondi decimali:
// adottare quel dominio avrebbe voluto dire migrare il modello, il formato di
// salvataggio e gli snapshot di annulla/ripeti — molto piu' lavoro delle 319
// righe che si sarebbero «risparmiate».
//
// Quello che si prende e' il RAGIONAMENTO, che e' la parte difficile e che
// nessun altro dei nove repository analizzati esprime altrettanto bene.
// Registrato in THIRD-PARTY-NOTICES.md.
//
// ── L'INVARIANTE CHE CONTA ──
// «Arrotonda il delta al fotogramma UNA VOLTA SOLA, poi ricava ogni campo da
// quel singolo valore arrotondato.» Il motivo e' che lo stesso delta viene
// aggiunto da una parte della clip e tolto dall'altra: se si arrotondasse ogni
// estremo separatamente, i due arrotondamenti non si compenserebbero e dopo un
// taglio le due meta' non ricomporrebbero piu' la sorgente. Il difetto si
// vedrebbe solo dopo diversi tagli, come una deriva di qualche millisecondo.
//
// ── E LA REGOLA CHE VIENE DOPO ──
// Riapplica i vincoli DOPO l'arrotondamento. I limiti dati dalle clip vicine
// sono gia' allineati ai fotogrammi, quindi di solito non cambia nulla; ma il
// limite dato dalla durata della sorgente non lo e' quasi mai — e li' vince il
// vincolo, perche' non si puo' allungare una clip oltre il video che esiste.
// ─────────────────────────────────────────────────────────────────────────────

/** Quale estremo si sta trascinando. */
export type LatoClip = "inizio" | "fine";

/** Durata di un fotogramma, in secondi. */
export const durataFotogramma = (fps: number): number =>
  fps > 0 ? 1 / fps : 1 / 30;

/**
 * Porta un valore al fotogramma piu' vicino.
 *
 * `Math.round` e non `Math.floor`: troncare farebbe scivolare indietro ogni
 * trascinamento di mezzo fotogramma, e su venti aggiustamenti si accumula.
 */
export const alFotogramma = (secondi: number, fps: number): number => {
  const f = durataFotogramma(fps);
  return Math.round(secondi / f) * f;
};

export interface ClipTagliabile {
  /** `video` ha una sorgente di lunghezza fissa, `image` no. */
  kind: "video" | "image";
  /** Durata della sorgente (solo video). */
  mediaDur: number;
  /** Taglio d'entrata, in secondi sulla sorgente (solo video). */
  start: number;
  /** Taglio d'uscita, in secondi sulla sorgente (solo video). */
  end: number;
  /** Durata scelta per le immagini. */
  imgDur: number;
}

export interface EsitoTaglio {
  start: number;
  end: number;
  imgDur: number;
  /** Vero se il vincolo ha impedito di arrivare dove chiedeva il mouse. */
  limitato: boolean;
}

/** Durata visibile della clip sul montaggio. */
export const durataClip = (c: ClipTagliabile): number =>
  c.kind === "image" ? c.imgDur : Math.max(0, c.end - c.start);

/**
 * Ricalcola i tagli di una clip mentre se ne trascina un estremo.
 *
 * `deltaSec` e' lo spostamento del mouse convertito in secondi: positivo verso
 * destra, qualunque estremo si stia tirando.
 *
 * `maxDurata` limita l'allungamento di un'IMMAGINE, che non ha una sorgente e
 * potrebbe crescere all'infinito.
 */
export const ridimensionaClip = ({
  clip,
  lato,
  deltaSec,
  fps,
  maxDurata = 600,
}: {
  clip: ClipTagliabile;
  lato: LatoClip;
  deltaSec: number;
  fps: number;
  maxDurata?: number;
}): EsitoTaglio => {
  const minima = durataFotogramma(fps);

  // ── IMMAGINE: non c'e' una sorgente, si cambia solo la durata ──
  if (clip.kind === "image") {
    // Tirando l'INIZIO verso destra la clip si accorcia, tirando la FINE verso
    // destra si allunga: il segno del delta va interpretato, non applicato.
    const grezza = clip.imgDur + (lato === "fine" ? deltaSec : -deltaSec);
    const arrotondata = alFotogramma(grezza, fps);
    const durata = Math.min(maxDurata, Math.max(minima, arrotondata));
    return {
      start: clip.start,
      end: clip.end,
      imgDur: durata,
      limitato: Math.abs(durata - arrotondata) > 1e-9,
    };
  }

  // ── VIDEO: i tagli si muovono dentro la sorgente ──
  //
  // Prima si calcola QUANTO si puo' muovere, poi si arrotonda il movimento una
  // volta sola, poi si riapplicano i limiti. L'ordine e' l'intera sostanza di
  // questa funzione: invertire gli ultimi due passi produce clip che sforano
  // la sorgente di una frazione di fotogramma, e in export si vede come un
  // fotogramma nero.
  const durataAttuale = clip.end - clip.start;

  let minDelta: number;
  let maxDelta: number;
  if (lato === "inizio") {
    // Verso sinistra fino all'inizio della sorgente; verso destra fino a
    // lasciare almeno un fotogramma.
    minDelta = -clip.start;
    maxDelta = durataAttuale - minima;
  } else {
    // Verso sinistra fino a lasciare un fotogramma; verso destra fino alla
    // fine della sorgente.
    minDelta = -(durataAttuale - minima);
    maxDelta = clip.mediaDur - clip.end;
  }

  const vincolato = Math.min(maxDelta, Math.max(minDelta, deltaSec));
  // UNA SOLA volta, sul delta.
  const arrotondato = alFotogramma(vincolato, fps);
  // E dopo l'arrotondamento il vincolo vince: la sorgente non si allunga.
  const finale = Math.min(maxDelta, Math.max(minDelta, arrotondato));

  const esito =
    lato === "inizio"
      ? { start: clip.start + finale, end: clip.end }
      : { start: clip.start, end: clip.end + finale };

  return {
    ...esito,
    imgDur: clip.imgDur,
    // «Limitato» significa: il mouse chiedeva di piu' di quanto fosse
    // possibile. Serve all'interfaccia per smettere di seguire il puntatore
    // invece di far finta che stia ancora funzionando.
    limitato: Math.abs(finale - deltaSec) > minima / 2,
  };
};

/**
 * Sposta una clip in una nuova posizione della sequenza.
 *
 * Le clip di Immaginia sono in fila senza buchi: «spostare» vuol dire
 * riordinare, non cambiare un istante di inizio. Restituisce il nuovo ordine
 * degli identificativi.
 */
export const spostaNellaSequenza = (
  ids: string[],
  id: string,
  nuovoIndice: number,
): string[] => {
  const da = ids.indexOf(id);
  if (da < 0) return ids;
  const a = Math.min(ids.length - 1, Math.max(0, nuovoIndice));
  if (a === da) return ids;
  const out = [...ids];
  out.splice(da, 1);
  out.splice(a, 0, id);
  return out;
};

/**
 * In quale posizione della sequenza cade un istante del montaggio.
 *
 * Serve al trascinamento: mentre la clip segue il mouse bisogna sapere fra
 * quali due vicine andra' a finire se si rilascia adesso.
 */
export const indiceAllIstante = (
  durate: number[],
  istante: number,
): number => {
  let acc = 0;
  for (let i = 0; i < durate.length; i++) {
    const meta = acc + durate[i] / 2;
    // Il confronto e' col CENTRO della clip, non col suo inizio: e' cosi' che
    // il riordino scatta a meta' della clip vicina invece che appena la si
    // sfiora, che sarebbe nervoso da usare.
    if (istante < meta) return i;
    acc += durate[i];
  }
  return durate.length - 1 < 0 ? 0 : durate.length - 1;
};
