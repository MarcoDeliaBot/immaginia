// ─────────────────────────────────────────────────────────────────────────────
// LA VELOCITÀ DELLE CLIP — rallentatore e accelerazione (30/7).
//
// ── PERCHÉ IL CALCOLO STA QUI E NON NELLA PAGINA ──
// Cambiare velocità tocca **quattro** cose che devono restare d'accordo fra
// loro: quanto dura la clip sul montaggio, dove va la testina dentro il file
// sorgente, come si muove l'anteprima, e cosa si scrive nella riga di ffmpeg
// per l'esportazione. Se una sola sbaglia, il difetto non è un errore: è un
// audio che scivola di mezzo secondo rispetto all'immagine — la cosa che si
// nota per ultima e che rovina l'intero filmato.
//
// Dentro `page.tsx` (2000 righe, con `<video>` veri e ffmpeg) questa aritmetica
// non è verificabile. Qui è pura, quindi si può provare che a 2× una clip di
// dieci secondi ne dura cinque, e che il secondo tre del montaggio corrisponde
// al secondo sei della sorgente. Stesso motivo di `timeline-model.ts`.
//
// ── LA TRAPPOLA DI `atempo` ──
// Il filtro audio di ffmpeg accetta un fattore **fra 0.5 e 2.0**. A 4× o a
// 0.25× non dà errore in modo pulito: la riga fallisce, il segmento non nasce,
// e l'esportazione si ferma su «conversione fallita» senza dire perché. Si
// **incatenano** più `atempo`: 4× = `atempo=2,atempo=2`. È il motivo per cui
// `filtriAtempo` esiste invece di una semplice interpolazione di stringa.
// ─────────────────────────────────────────────────────────────────────────────

/** I valori offerti dall'interfaccia. `1` è la velocità naturale. */
export const VELOCITA = [0.25, 0.5, 1, 1.5, 2, 4] as const;

export const VELOCITA_MIN = 0.25;
export const VELOCITA_MAX = 4;

/** Il massimo che un singolo `atempo` di ffmpeg accetta. */
const ATEMPO_MAX = 2;
const ATEMPO_MIN = 0.5;

/**
 * La velocità, resa sicura.
 *
 * Zero e i negativi diventano `1`: una durata divisa per zero è infinita, e
 * una clip di durata infinita blocca la timeline e l'esportazione insieme.
 * Vale anche per i valori che arrivano da un progetto salvato, dove il campo
 * può mancare del tutto (i progetti precedenti al 30/7).
 */
export const normalizzaVelocita = (v: unknown): number => {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n) || n <= 0) return 1;
  return Math.min(VELOCITA_MAX, Math.max(VELOCITA_MIN, n));
};

/** `true` se questa velocità cambia davvero qualcosa. */
export const velocitaAlterata = (v: unknown): boolean => normalizzaVelocita(v) !== 1;

/**
 * Quanto dura sul montaggio un taglio di `taglio` secondi riprodotto a `v`.
 * A 2× dura la metà, a 0.5× il doppio.
 */
export const durataConVelocita = (taglio: number, v: unknown): number =>
  Math.max(0.05, taglio / normalizzaVelocita(v));

/**
 * L'istante nel FILE SORGENTE che corrisponde a un istante nella clip montata.
 *
 * È la conversione che tiene l'anteprima allineata: al secondo 3 di una clip a
 * 2× si deve vedere il secondo 6 del filmato originale. Sbagliarla non dà
 * errori — dà un video che salta.
 */
export const sorgenteDaLocale = (start: number, locale: number, v: unknown): number =>
  start + locale * normalizzaVelocita(v);

/** Il filtro video di ffmpeg. A 2× i tempi di presentazione si dimezzano. */
export const filtroSetpts = (v: unknown): string | null => {
  const n = normalizzaVelocita(v);
  if (n === 1) return null;
  // Sei decimali: `1/3` scritto con due cifre sposterebbe la fine di una clip
  // lunga di quasi un fotogramma, e in coda a dieci clip si sente.
  return `setpts=${(1 / n).toFixed(6)}*PTS`;
};

/**
 * La catena di `atempo` per l'audio, perché ognuno vale al massimo 2×.
 *
 * Torna `[]` a velocità naturale: nessun filtro è meglio di un filtro che non
 * fa niente, perché ogni passaggio ricampiona e un po' di qualità la costa.
 */
export const filtriAtempo = (v: unknown): number[] => {
  let n = normalizzaVelocita(v);
  if (n === 1) return [];
  const out: number[] = [];
  // Si spezza finché il residuo non entra nell'intervallo ammesso. Con
  // `VELOCITA_MAX = 4` bastano due anelli, ma il ciclo regge anche valori
  // arrivati da un progetto salvato a mano.
  while (n > ATEMPO_MAX) {
    out.push(ATEMPO_MAX);
    n /= ATEMPO_MAX;
  }
  while (n < ATEMPO_MIN) {
    out.push(ATEMPO_MIN);
    n /= ATEMPO_MIN;
  }
  // Il residuo si aggiunge solo se sposta qualcosa: `4` è esattamente
  // `2 × 2`, e un `atempo=1` in coda sarebbe un ricampionamento gratuito.
  if (Math.abs(n - 1) > 1e-9) out.push(Number(n.toFixed(6)));
  return out;
};

/** La catena audio pronta per la riga di comando, o `null` se non serve. */
export const espressioneAtempo = (v: unknown): string | null => {
  const catena = filtriAtempo(v);
  return catena.length ? catena.map((f) => `atempo=${f}`).join(",") : null;
};

/** `2×`, `0.5×`. Per l'etichetta sulla barra della clip. */
export const etichettaVelocita = (v: unknown): string => {
  const n = normalizzaVelocita(v);
  return `${Number(n.toFixed(2))}×`;
};
