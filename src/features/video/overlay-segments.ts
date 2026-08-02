// ─────────────────────────────────────────────────────────────────────────────
// L'ANIMAZIONE DEI TESTI ESCE NEL FILE (2/8, voce 6 — la seconda delle quattro).
//
// ── IL DIFETTO CHE QUESTO FILE CHIUDE ──
// Fino a oggi l'esportazione cuoceva **un PNG per testo, all'istante di mezzo
// della sua vita**, cioè a regime. In `app/video/page.tsx` c'era scritto, per
// onestà: *«L'animazione di ingresso/uscita si vede in anteprima ma NON nel file
// esportato»*. Dichiarare un difetto è meglio che nasconderlo, ma resta il
// difetto peggiore che un editor possa avere: **l'anteprima promette una cosa e
// il file ne consegna un'altra**. Chi monta si fida di quello che vede.
//
// ── PERCHÉ NON BASTAVA «CUOCERE PIÙ FOTOGRAMMI» ──
// La strada ovvia — un PNG per fotogramma per ogni testo — non regge: quaranta
// testi per trenta secondi a trenta fotogrammi sono trentaseimila immagini, e
// `filter_complex` di ffmpeg riceverebbe trentaseimila ingressi. Non è lento:
// non parte.
//
// ── L'OSSERVAZIONE CHE RENDE IL PROBLEMA PICCOLO ──
// Un testo è animato **soltanto nelle rampe**: `animationAt` restituisce il
// valore fermo appena `t >= 1`, e la rampa dura al massimo `TEXT_ANIM_DUR`
// (0,35 s) per lato. Tutto il resto della vita del testo è **identico a sé
// stesso**, e un'immagine che non cambia si cuoce una volta sola.
//
// Quindi il tempo si taglia in **segmenti**: dentro le rampe si campiona a una
// cadenza dichiarata, fuori si fa un segmento solo. E dentro ogni segmento si
// cuociono **tutti i testi visibili insieme**, non uno per volta — così il
// numero di immagini dipende da quanta ANIMAZIONE c'è, non da quanti testi ci
// sono.
//
// Per un montaggio di trenta secondi con cinque testi: dieci rampe × quattro
// campioni + una manciata di tratti fermi ≈ cinquanta immagini. Con la vecchia
// strada, per la stessa parità, ne servivano novecento.
//
// ── E LA PARITÀ È PER COSTRUZIONE, non per attenzione ──
// Ogni segmento porta un ISTANTE. Chi cuoce chiama `drawOverlays` a
// quell'istante: la stessa identica funzione che l'anteprima chiama a ogni
// `requestAnimationFrame`. Non c'è un secondo calcolo dell'animazione da tenere
// allineato — c'è lo stesso, chiamato in due momenti.
//
// Modulo puro: nessun canvas, nessun ffmpeg, nessun DOM.
// ─────────────────────────────────────────────────────────────────────────────

import { TEXT_ANIM_DUR, type TextOverlay } from "./types";

export interface SegmentoOverlay {
  /** L'istante da cuocere: si passa tale e quale a `drawOverlays`. */
  istante: number;
  /** Da quando a quando questo fotogramma resta sullo schermo, in secondi. */
  start: number;
  end: number;
}

export interface EsitoSegmenti {
  segmenti: SegmentoOverlay[];
  /** La cadenza davvero usata dentro le rampe. */
  fps: number;
  /**
   * ⚠️ `true` quando la cadenza è stata abbassata per stare sotto il tetto.
   * Chi chiama **deve dirlo**: un'esportazione che riduce di nascosto la
   * fluidità produce un file diverso dall'anteprima senza che nessuno sappia
   * perché — cioè esattamente il difetto che questo file esiste per chiudere,
   * in una versione più difficile da trovare.
   */
  ridotto: boolean;
  /** Quanti testi sono stati esclusi dal tetto sul numero (0 = nessuno). */
  esclusi: number;
}

/**
 * Il tetto sui fotogrammi cotti. Non è una difesa dalla memoria del browser: è
 * il limite oltre il quale `filter_complex` di ffmpeg.wasm diventa una riga di
 * comando che non parte. Misurato per eccesso e tenuto largo il doppio del
 * caso realistico (cinquanta) — un tetto che morde nell'uso normale non è un
 * tetto, è un difetto.
 */
export const MAX_SEGMENTI = 240;
/** La cadenza di partenza dentro le rampe: 12 fotogrammi al secondo. */
export const FPS_RAMPA = 12;
/** Sotto questa cadenza l'animazione si vede a scatti: meglio non scendere. */
export const FPS_MINIMO = 5;
/** Oltre, un montaggio con centinaia di testi renderebbe il tetto inutile. */
export const MAX_TESTI = 40;

const rampaDi = (o: TextOverlay): number =>
  Math.min(TEXT_ANIM_DUR, Math.max(0.001, o.end - o.start) / 2);

/** Un testo che non anima non ha rampe: tutta la sua vita è un tratto fermo. */
const anima = (o: TextOverlay): boolean => o.animation !== "none";

/** Solo i testi che finiranno davvero sullo schermo. */
export const testiDaCuocere = (overlays: TextOverlay[]): TextOverlay[] =>
  overlays.filter((o) => o.text.trim() && o.end > o.start);

const arrotonda = (v: number): number => Math.round(v * 1000) / 1000;

/**
 * Taglia il tempo nei segmenti da cuocere.
 *
 * ⚠️ **I confini non si inventano: si derivano dai testi.** Ogni inizio, ogni
 * fine e ogni estremo di rampa è un punto in cui l'immagine cambia; fra due
 * punti consecutivi, se nessuna rampa è in corso, l'immagine è ferma. Costruire
 * una griglia a passo fisso su tutto il montaggio avrebbe cotto centinaia di
 * fotogrammi identici — e avrebbe comunque mancato i confini, perché un inizio
 * a 1,03 s non cade su nessuna griglia.
 */
export const segmentiOverlay = (
  overlays: TextOverlay[],
  opzioni: { fps?: number; maxSegmenti?: number } = {},
): EsitoSegmenti => {
  const tetto = opzioni.maxSegmenti ?? MAX_SEGMENTI;
  const tutti = testiDaCuocere(overlays);
  const esclusi = Math.max(0, tutti.length - MAX_TESTI);
  const testi = tutti.slice(0, MAX_TESTI);
  if (!testi.length) {
    return { segmenti: [], fps: opzioni.fps ?? FPS_RAMPA, ridotto: false, esclusi };
  }

  let fps = opzioni.fps ?? FPS_RAMPA;
  let ridotto = false;

  // Si prova la cadenza chiesta; se produce troppi fotogrammi si scende, e si
  // dichiara. Scendere è meglio che troncare: un'animazione un po' meno fluida
  // resta l'animazione giusta, un pezzo di montaggio senza testi no.
  for (;;) {
    const segmenti = costruisci(testi, fps);
    if (segmenti.length <= tetto || fps <= FPS_MINIMO) {
      return { segmenti, fps, ridotto, esclusi };
    }
    fps = Math.max(FPS_MINIMO, Math.floor(fps / 2));
    ridotto = true;
  }
};

const costruisci = (testi: TextOverlay[], fps: number): SegmentoOverlay[] => {
  const passo = 1 / fps;

  // ── 1. I punti in cui l'immagine può cambiare ──
  const punti = new Set<number>();
  const rampe: { da: number; a: number }[] = [];
  for (const o of testi) {
    punti.add(arrotonda(o.start));
    punti.add(arrotonda(o.end));
    if (!anima(o)) continue;
    const r = rampaDi(o);
    punti.add(arrotonda(o.start + r));
    punti.add(arrotonda(o.end - r));
    rampe.push({ da: o.start, a: o.start + r });
    rampe.push({ da: o.end - r, a: o.end });
  }

  // Dentro ogni rampa si campiona: sono gli istanti in cui il testo si muove.
  for (const r of rampe) {
    for (let t = r.da + passo; t < r.a; t += passo) punti.add(arrotonda(t));
  }

  const ordinati = [...punti].sort((a, b) => a - b);

  // ── 2. Da punti a intervalli, tenendo solo quelli in cui si vede qualcosa ──
  const segmenti: SegmentoOverlay[] = [];
  for (let i = 0; i < ordinati.length - 1; i += 1) {
    const start = ordinati[i];
    const end = ordinati[i + 1];
    if (end - start < 1e-4) continue;
    // L'istante da cuocere è il MEZZO dell'intervallo, non il suo inizio: sul
    // primo punto di una rampa l'opacità vale zero, e cuocere lì darebbe un
    // fotogramma trasparente — lo stesso motivo per cui l'anteprima a pausa
    // ferma disegna a regime (nota nel renderer, 28/7).
    const istante = (start + end) / 2;
    const visibile = testi.some(
      (o) => istante >= o.start && istante <= o.end && o.text.trim(),
    );
    if (!visibile) continue;
    segmenti.push({ istante: arrotonda(istante), start, end });
  }
  return segmenti;
};

/**
 * Quanti fotogrammi cuocerebbe la vecchia strada (uno per testo, a regime).
 * Serve solo a scrivere il confronto nel messaggio di avanzamento: un numero
 * che cresce senza un termine di paragone non dice niente a chi aspetta.
 */
export const segmentiAllaVecchiaManiera = (overlays: TextOverlay[]): number =>
  testiDaCuocere(overlays).slice(0, MAX_TESTI).length;
