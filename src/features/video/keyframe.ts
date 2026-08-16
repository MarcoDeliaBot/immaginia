// ─────────────────────────────────────────────────────────────────────────────
// I KEYFRAME DELL'INQUADRATURA (15/8, voce 6).
//
// ── SU COSA, E PERCHE' NON SU «UNA PROPRIETA' QUALSIASI» ──
// Qui si anima l'INQUADRATURA, non un numero generico. Cosi' ritaglio e
// keyframe sono una funzione sola — la panoramica dentro il fotogramma —
// invece di due mezze funzioni con due superfici. Un motore che anima
// «qualunque proprieta'» si scrive quando esistera' la seconda proprieta' da
// animare: sceglierne l'astrazione oggi, con un caso d'uso solo sotto,
// significa indovinare.
//
// ── ⚠️ IL LIMITE DI `crop`, MISURATO E NON SUPPOSTO ──
// Il 15/8 il core self-hostato ha confermato che dentro `crop` si possono usare
// `t`, `if`, `lt`, `min`, `max` e `pow`: il movimento si cuoce in UNA passata,
// senza segmentare il tempo come fa `overlay-segments.ts` per i testi.
// Ma ffmpeg valuta `x` e `y` a ogni fotogramma e `w`/`h` **una volta sola**, in
// configurazione: la dimensione del ritaglio NON si puo' animare con `crop`.
// Quindi qui si anima DOVE si guarda, non QUANTO: `espressioneFFmpeg` torna
// `null` se qualcuno costruisse keyframe con larghezze diverse, e chi chiama
// deve dirlo invece di consegnare un file che non corrisponde all'anteprima.
// Lo zoom animato e' un lavoro a se': vuole `zoompan`, che non e' provato.
//
// Il MODELLO invece interpola tutti e quattro i valori: l'anteprima su canvas
// non ha quel limite, e un modello che mente sui propri dati per assomigliare
// al proprio esportatore e' peggio di un esportatore che dichiara il suo
// limite.
// ─────────────────────────────────────────────────────────────────────────────

import {
  normalizzaInquadratura,
  rettangoloSorgente,
  type Inquadratura,
} from "./inquadratura";

/**
 * Le curve. Sono QUATTRO, per la stessa ragione per cui le transizioni sono
 * quattro e non le cinquanta di `xfade`: un elenco lungo rende difficile
 * trovare le poche che servono.
 */
export const EASING = ["lineare", "morbido", "entra", "esce"] as const;
export type Easing = (typeof EASING)[number];

/** Un istante, un valore, e come ci si arriva. */
export interface KeyframeInquadratura {
  /** Secondi, sul tempo LOCALE della clip (0 = suo inizio sul montaggio). */
  t: number;
  v: Inquadratura;
  easing: Easing;
}

const dentro01 = (p: number): number => (p < 0 ? 0 : p > 1 ? 1 : p);

/**
 * La curva, da 0 a 1.
 *
 * ⚠️ Tutte partono da 0 e arrivano a 1, e nessuna torna indietro. Una curva che
 * oltrepassa e rientra («elastico») porterebbe una coordinata fuori dal
 * fotogramma a meta' strada: si vedrebbe il nero entrare nell'immagine.
 */
export const curva = (e: Easing, p: number): number => {
  const q = dentro01(p);
  switch (e) {
    case "morbido":
      return 3 * q * q - 2 * q * q * q;
    case "entra":
      return q * q;
    case "esce":
      return 1 - (1 - q) * (1 - q);
    default:
      return q;
  }
};

/** La stessa curva, scritta come la vuole ffmpeg. `P` e' il progresso 0..1. */
const curvaFF = (e: Easing, P: string): string => {
  switch (e) {
    case "morbido":
      return `(3*pow(${P},2)-2*pow(${P},3))`;
    case "entra":
      return `pow(${P},2)`;
    case "esce":
      return `(1-pow(1-${P},2))`;
    default:
      return P;
  }
};

/**
 * In ordine di tempo, senza doppioni.
 *
 * ⚠️ Non modifica l'array che riceve: il modello e' la fonte della verita' per
 * anteprima, timeline ed esportazione, e una funzione che riordina sul posto
 * trasformerebbe un disegno in una modifica del documento — con la cronologia
 * che registra un passo che l'utente non ha fatto.
 *
 * Sullo stesso istante vince l'ULTIMO. Succede davvero, trascinando un
 * keyframe sopra un altro: se la scelta non fosse scritta dipenderebbe
 * dall'implementazione di `sort`, e anteprima ed export potrebbero sceglierne
 * una ciascuna.
 */
export const ordinaKeyframe = (ks: KeyframeInquadratura[]): KeyframeInquadratura[] => {
  const ordinati = [...ks].sort((a, b) => a.t - b.t);
  const out: KeyframeInquadratura[] = [];
  for (const k of ordinati) {
    if (out.length && Math.abs(out[out.length - 1].t - k.t) < 1e-9) out[out.length - 1] = k;
    else out.push(k);
  }
  return out;
};

/**
 * L'inquadratura a un certo istante, o `null` se la proprieta' non e' animata.
 *
 * ⚠️ `null` e non «il fotogramma intero»: chi chiama deve poter distinguere
 * «non animata, usa il ritaglio fisso» da «animata, e adesso vale tutto».
 * Confonderli cancellerebbe il ritaglio fermo.
 *
 * Prima del primo e dopo l'ultimo si TIENE il valore, non si estrapola:
 * estrapolando, una rampa continuerebbe fino a una larghezza negativa e la
 * riga di ffmpeg fallirebbe — col ripiego che consegna la clip intera.
 */
export const inquadraturaA = (
  ks: KeyframeInquadratura[],
  t: number,
): Inquadratura | null => {
  const k = ordinaKeyframe(ks);
  if (!k.length) return null;
  if (t <= k[0].t) return normalizzaInquadratura(k[0].v);
  const ultimo = k[k.length - 1];
  if (t >= ultimo.t) return normalizzaInquadratura(ultimo.v);

  let i = 0;
  while (i < k.length - 1 && t >= k[i + 1].t) i++;
  const a = k[i];
  const b = k[i + 1];
  const durata = b.t - a.t;
  // ⚠️ L'easing e' quello del keyframe verso cui si VA. Le due convenzioni
  // sono entrambe difendibili e danno curve diverse: se anteprima ed export ne
  // scegliessero una ciascuna, il movimento nel file sarebbe leggermente
  // diverso da quello visto — il difetto che si nota solo affiancandoli.
  const c = durata > 0 ? curva(b.easing, (t - a.t) / durata) : 1;
  const va = normalizzaInquadratura(a.v);
  const vb = normalizzaInquadratura(b.v);
  const fra = (p: number, q: number) => p + (q - p) * c;
  // Si rinormalizza: interpolare posizione e dimensione separatamente puo'
  // uscire dal fotogramma anche partendo da due rettangoli validi.
  return normalizzaInquadratura({
    x: fra(va.x, vb.x),
    y: fra(va.y, vb.y),
    w: fra(va.w, vb.w),
    h: fra(va.h, vb.h),
  });
};

/** Un numero come lo vuole ffmpeg: intero se lo e', altrimenti sei decimali. */
const num = (v: number): string =>
  Number.isInteger(v) ? String(v) : String(Number(v.toFixed(6)));

/** Costruisce l'espressione `if(lt(t,…), …, …)` per una coordinata. */
const espressioneCoordinata = (
  k: KeyframeInquadratura[],
  valore: (i: number) => number,
): string => {
  let out = num(valore(k.length - 1));
  for (let i = k.length - 2; i >= 0; i--) {
    const a = valore(i);
    const b = valore(i + 1);
    const durata = k[i + 1].t - k[i].t;
    const P = `min(1,max(0,(t-${num(k[i].t)})/${num(durata)}))`;
    const segmento =
      a === b ? num(a) : `(${num(a)}+(${num(b - a)})*${curvaFF(k[i + 1].easing, P)})`;
    out = `if(lt(t,${num(k[i + 1].t)}),${segmento},${out})`;
  }
  return out;
};

/**
 * Il `crop` animato, o `null` se non c'e' movimento da esprimere.
 *
 * ⚠️ Torna `null` anche quando la DIMENSIONE cambia fra un keyframe e l'altro:
 * ffmpeg valuta `w`/`h` una volta sola, quindi non si puo' fare — e fingere di
 * farlo consegnerebbe un file diverso dall'anteprima. Chi chiama ripiega sul
 * ritaglio fermo e lo DICE.
 *
 * Le virgolette singole attorno alle espressioni servono: dentro c'e' la
 * virgola di `if(...)`, e senza sarebbe letta come separatore di filtri.
 * Provato il 15/8 sul core self-hostato.
 */
export const espressioneFFmpeg = (
  ks: KeyframeInquadratura[],
  larghezza: number,
  altezza: number,
): string | null => {
  const k = ordinaKeyframe(ks);
  if (k.length < 2) return null;
  const rett = k.map((x) => rettangoloSorgente(normalizzaInquadratura(x.v), larghezza, altezza));
  const uguali = (f: (r: (typeof rett)[number]) => number) =>
    rett.every((r) => f(r) === f(rett[0]));
  if (!uguali((r) => r.sw) || !uguali((r) => r.sh)) return null;
  if (uguali((r) => r.sx) && uguali((r) => r.sy)) return null;
  const x = espressioneCoordinata(k, (i) => rett[i].sx);
  const y = espressioneCoordinata(k, (i) => rett[i].sy);
  return `crop=w=${rett[0].sw}:h=${rett[0].sh}:x='${x}':y='${y}'`;
};

/**
 * Il valore che l'ESPORTAZIONE consegnera' davvero a quell'istante.
 *
 * ⚠️ Non e' `inquadraturaA`, ed e' voluto. Il modello interpola tutti e quattro
 * i valori perche' un modello non deve mentire sui propri dati. Ma l'anteprima
 * non deve promettere quello che il file non conterra': se i keyframe cambiano
 * MISURA — cosa che `crop` non sa fare, perche' valuta `w` e `h` una volta
 * sola — allora cio' che si vedra' nel file e' il ritaglio fermo, e allora e'
 * quello che va disegnato anche a schermo.
 *
 * Un progetto scritto a mano puo' contenerli; il pannello no, perche'
 * `spostaKeyframe` blocca la misura.
 */
export const inquadraturaResaA = (
  ks: KeyframeInquadratura[],
  t: number,
  larghezza: number,
  altezza: number,
): Inquadratura | null => {
  const k = ordinaKeyframe(ks);
  if (!k.length) return null;
  if (soloPanoramica(k, larghezza, altezza)) return inquadraturaA(k, t);
  return normalizzaInquadratura(k[0].v);
};

/**
 * L'UNICO modo di scrivere un'inquadratura su un insieme di keyframe.
 *
 * ⚠️ LA MISURA NON SI TOCCA. ffmpeg valuta `x` e `y` a ogni fotogramma ma
 * `w` e `h` una volta sola, in configurazione: lo zoom animato dentro `crop`
 * non esiste. Finche' il pannello lasciava ridimensionare, si poteva costruire
 * un movimento che l'anteprima mostrava e il file non conteneva — l'esatto
 * difetto che questa voce e' nata per chiudere. Qui i keyframe animano DOVE si
 * guarda, non QUANTO: la larghezza e l'altezza restano quelle del primo, e
 * spostandosi contro il bordo il rettangolo si ferma invece di stringersi (una
 * stretta al bordo sarebbe un ridimensionamento mascherato).
 *
 * La misura di riferimento e' quella del PRIMO keyframe e non del piu' vicino:
 * altrimenti due scritture di fila potrebbero farla scivolare di poco ogni
 * volta, e dopo venti gesti il ritaglio sarebbe un altro senza che nessuno
 * sappia dire quando e' cambiato.
 *
 * Senza keyframe non inventa niente: accendere l'animazione e' un gesto
 * esplicito, non l'effetto collaterale di un trascinamento.
 */
export const spostaKeyframe = (
  ks: KeyframeInquadratura[],
  t: number,
  valore: Inquadratura,
): KeyframeInquadratura[] => {
  const k = ordinaKeyframe(ks);
  if (!k.length) return [];
  const misura = normalizzaInquadratura(k[0].v);
  const chiesto = normalizzaInquadratura(valore);
  const dentro = (v: number, max: number) => (v < 0 ? 0 : v > max ? max : v);
  const posato: Inquadratura = {
    x: dentro(chiesto.x, 1 - misura.w),
    y: dentro(chiesto.y, 1 - misura.h),
    w: misura.w,
    h: misura.h,
  };
  const precedente = k.find((x) => Math.abs(x.t - t) < 1e-3);
  const senza = k.filter((x) => Math.abs(x.t - t) >= 1e-3);
  return ordinaKeyframe([
    ...senza,
    { t, v: posato, easing: precedente?.easing ?? "lineare" },
  ]);
};

/** I keyframe animano solo la posizione? E' la condizione per esportarli. */
export const soloPanoramica = (
  ks: KeyframeInquadratura[],
  larghezza: number,
  altezza: number,
): boolean => {
  const k = ordinaKeyframe(ks);
  if (k.length < 2) return true;
  const rett = k.map((x) => rettangoloSorgente(normalizzaInquadratura(x.v), larghezza, altezza));
  return rett.every((r) => r.sw === rett[0].sw && r.sh === rett[0].sh);
};
