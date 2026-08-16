// ─────────────────────────────────────────────────────────────────────────────
// LA CATENA `-vf` DELL'ESPORTAZIONE (15/8, voce 6).
//
// ── PERCHE' ESISTE ──
// Questa catena viveva dentro `exportMovie`, in una chiusura dentro un
// componente React di 2.490 righe: non importabile, quindi non provata. La
// sorvegliava solo l'occhio di chi legge la diff. Il ritaglio deve entrarci in
// mezzo, in un punto preciso, e farlo su codice non provato vuol dire scoprire
// gli effetti collaterali aprendo l'MP4.
//
// ⚠️ QUI NON C'E' NIENTE DI NUOVO OLTRE AL RITAGLIO. L'ordine, le stringhe e i
// ripieghi sono quelli che `page.tsx` produceva prima, riga per riga: le prove
// in `tests/video-catena-filtri.test.ts` li fissano BYTE PER BYTE, cosi'
// transizioni, taglio, velocita', filtri colore e dissolvenza continuano a
// passare per la catena che li ha provati.
//
// ── L'ORDINE, CHE NON E' ESTETICO ──
//   transpose → setpts → crop → scale+pad → colore → fade → fps+format
// · `transpose` per primo: «ruota PRIMA di scalare cosi' la cornice combacia».
// · `crop` DOPO `setpts`: i keyframe misurano il tempo sul montaggio, e
//   `setpts` e' cio' che riscrive quel tempo. Prima, una clip a 2× vedrebbe il
//   movimento durare il doppio di quanto si vede nell'anteprima.
// · `crop` PRIMA di `scale`+`pad`: dopo, si ritaglierebbe la cornice con le
//   bande nere invece dell'immagine — si vedrebbe il nero entrare nel
//   fotogramma.
// ─────────────────────────────────────────────────────────────────────────────

import { filtroSetpts } from "./clip-speed";
import {
  filtroCrop,
  normalizzaInquadratura,
  type Inquadratura,
} from "./inquadratura";
import {
  espressioneFFmpeg,
  inquadraturaA,
  ordinaKeyframe,
  soloPanoramica,
  type KeyframeInquadratura,
} from "./keyframe";

/** La durata della dissolvenza dal nero, limitata a meta' clip. */
export const FADE_DUR = 0.5;

/** Una clip ridotta a cio' che la catena guarda. */
export interface ClipFiltrabile {
  kind: "video" | "image";
  rotate: number;
  speed?: number;
  filter: string;
  fade: boolean;
  /** Durata sul montaggio, gia' comprensiva della velocita'. */
  durata: number;
  /** Dimensioni del file sorgente, PRIMA della rotazione. */
  sorgente: { larghezza: number; altezza: number };
  inquadratura?: Inquadratura;
  keyframes?: KeyframeInquadratura[];
}

export interface Cornice {
  w: number;
  h: number;
}

/** L'espressione ffmpeg della rotazione (`transpose` e' nel core). */
export const rotFF = (r: number): string =>
  r === 90 ? "transpose=1" : r === 270 ? "transpose=2" : r === 180 ? "transpose=1,transpose=1" : "";

/**
 * Le dimensioni su cui il ritaglio va misurato.
 *
 * ⚠️ Dopo `transpose` larghezza e altezza si scambiano. Calcolando il
 * rettangolo sulle dimensioni originali, un ritaglio «meta' sinistra»
 * diventerebbe «meta' alta» e uscirebbe dal fotogramma.
 */
export const corniceSorgente = (c: ClipFiltrabile): { larghezza: number; altezza: number } => {
  const gira = c.rotate === 90 || c.rotate === 270;
  return gira
    ? { larghezza: c.sorgente.altezza, altezza: c.sorgente.larghezza }
    : { larghezza: c.sorgente.larghezza, altezza: c.sorgente.altezza };
};

const baseScala = (f: Cornice) =>
  `scale=${f.w}:${f.h}:force_original_aspect_ratio=decrease,` +
  `pad=${f.w}:${f.h}:(ow-iw)/2:(oh-ih)/2:color=black`;

const CODA = "fps=30,format=yuv420p";

/** `setpts` solo per i video: un'immagine non ha tempi da riscalare. */
const setptsDi = (c: ClipFiltrabile): string | null =>
  c.kind === "video" ? filtroSetpts(c.speed) : null;

/** Com'e' finito il ritaglio in questa catena: serve a poterlo DIRE. */
export type EsitoRitaglio = "nessuno" | "fermo" | "animato" | "animazione-non-esprimibile";

export interface Ritaglio {
  filtro: string | null;
  esito: EsitoRitaglio;
}

/**
 * Il `crop` da mettere nella catena, e come ci e' finito.
 *
 * ⚠️ I keyframe VINCONO sul ritaglio fermo, e ne esce **uno solo**: due `crop`
 * di fila ritaglierebbero il risultato del primo, cioe' l'inquadratura si
 * restringerebbe due volte.
 */
export const ritaglioDi = (c: ClipFiltrabile): Ritaglio => {
  const { larghezza, altezza } = corniceSorgente(c);
  const kf = c.keyframes?.length ? ordinaKeyframe(c.keyframes) : [];
  if (kf.length) {
    const animato = espressioneFFmpeg(kf, larghezza, altezza);
    if (animato) return { filtro: animato, esito: "animato" };
    // Niente da animare (un keyframe solo, o nessun movimento): il ritaglio e'
    // fermo sul primo valore, ed e' piu' economico del ritaglio animato.
    const fermo = inquadraturaA(kf, kf[0].t);
    const filtro = fermo ? filtroCrop(fermo, larghezza, altezza) : null;
    const esprimibile = soloPanoramica(kf, larghezza, altezza);
    return {
      filtro,
      // ⚠️ La dimensione del ritaglio non si puo' animare: ffmpeg valuta `w` e
      // `h` una volta sola. Se qualcuno ci arrivasse comunque — un progetto
      // scritto a mano — il ripiego e' il ritaglio fermo, e chi chiama lo
      // SCRIVE invece di consegnare un file diverso dall'anteprima.
      esito: esprimibile ? (filtro ? "fermo" : "nessuno") : "animazione-non-esprimibile",
    };
  }
  if (!c.inquadratura) return { filtro: null, esito: "nessuno" };
  const filtro = filtroCrop(normalizzaInquadratura(c.inquadratura), larghezza, altezza);
  return { filtro, esito: filtro ? "fermo" : "nessuno" };
};

/** La catena completa. */
export const catenaVideo = (
  c: ClipFiltrabile,
  frame: Cornice,
  espressioneFiltro: (id: string) => string | null,
): string => {
  const parti: string[] = [];
  const rp = rotFF(c.rotate);
  if (rp) parti.push(rp);
  const sp = setptsDi(c);
  if (sp) parti.push(sp);
  const { filtro } = ritaglioDi(c);
  if (filtro) parti.push(filtro);
  parti.push(baseScala(frame));
  const fx = espressioneFiltro(c.filter);
  if (fx) parti.push(fx);
  if (c.fade) {
    const fd = Math.min(FADE_DUR, c.durata / 2);
    parti.push(`fade=t=in:st=0:d=${fd.toFixed(2)}`);
    parti.push(`fade=t=out:st=${Math.max(0, c.durata - fd).toFixed(2)}:d=${fd.toFixed(2)}`);
  }
  parti.push(CODA);
  return parti.join(",");
};

/**
 * Il ripiego «sicuro»: solo rotazione e velocita'.
 *
 * ⚠️ La velocita' resta anche qui. Toglierla renderebbe il segmento lungo
 * quanto il taglio intero mentre il montaggio lo conta accorciato: da li' ogni
 * clip successiva scivolerebbe, e il ripiego passerebbe per un successo.
 *
 * ⚠️ E il RITAGLIO invece cade — come cadono i filtri colore. E' voluto: se e'
 * il ritaglio a far fallire la riga, riprovarci non serve. Ma chi chiama deve
 * dire che e' caduto: un'inquadratura persa in silenzio e' esattamente il
 * difetto che questa voce sta chiudendo.
 */
export const catenaVideoSemplice = (c: ClipFiltrabile, frame: Cornice): string => {
  const parti: string[] = [];
  const rp = rotFF(c.rotate);
  if (rp) parti.push(rp);
  const sp = setptsDi(c);
  if (sp) parti.push(sp);
  parti.push(baseScala(frame), CODA);
  return parti.join(",");
};
