// ─────────────────────────────────────────────────────────────────────────────
// MASCHERE SUI LIVELLI — le regole (26/7, blocco B1 dell'analisi).
//
// Una maschera nasconde una parte di un livello **senza cancellarla**. È la
// differenza fra ritagliare una foto e coprirla con un cartoncino: nel secondo
// caso il cartoncino si sposta, si allarga, si toglie, e sotto la foto è
// rimasta intera.
//
// È il mattone sotto molte altre cose — ritagli non distruttivi, livelli di
// regolazione, e la penna Bézier che verrà — e per questo va fatto bene una
// volta sola.
//
// ── COME FUNZIONA DAVVERO ──
// Fabric ha già il pezzo: `clipPath`. Un oggetto qualsiasi può fare da sagoma a
// un altro. Con `absolutePositioned: true` la sagoma vive nelle coordinate del
// foglio, quindi **è letteralmente la forma che l'utente ha disegnato**: la si
// toglie dal foglio e la si appoggia sul livello, e per modificarla si fa il
// contrario. Il giro di andata e ritorno è pulito, e non c'è nessuna
// conversione di coordinate da sbagliare.
//
// Quello che resta da decidere — e che sta qui, con i suoi test — sono le
// regole: che cosa può fare da maschera, che cosa può riceverla, quanto è
// grande quella che nasce da sola, e che cosa significa «rovesciata».
//
// ── LA SCELTA CHE SEMBRA UN DETTAGLIO ──
// Una maschera creata dal nulla potrebbe coprire esattamente il livello: non
// nasconderebbe niente e sarebbe formalmente corretta. Sarebbe anche il modo
// più veloce di far pensare che la funzione non abbia fatto nulla. Nasce
// all'80%, centrata: l'effetto si vede subito, e allargarla è un gesto.
// ─────────────────────────────────────────────────────────────────────────────

export interface Bounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** In che stato è un livello rispetto alla sua maschera. */
export type MaskState = "senza" | "mascherato" | "in-modifica";

/** Quanto della superficie copre una maschera appena creata. */
export const MASK_DEFAULT_RATIO = 0.8;

/**
 * La maschera che nasce da sola su un livello: centrata, un po' più piccola.
 *
 * Più piccola di proposito — vedi sopra. Il rapporto è sul lato, non
 * sull'area: all'80% di lato la superficie coperta è il 64%, che a occhio è
 * «un buon margine» e non «quasi tutto».
 */
export const defaultMaskBounds = (
  bounds: Bounds,
  ratio: number = MASK_DEFAULT_RATIO,
): Bounds => {
  // `Math.max`/`Math.min` lasciano passare NaN indisturbato: un rapporto non
  // numerico arriverebbe fino in fondo e produrrebbe una maschera di larghezza
  // NaN, che Fabric disegna come niente — livello sparito, e nessun modo di
  // riafferrare la maschera per riaprirla. Il controllo esplicito viene prima.
  const safe = Number.isFinite(ratio) ? Math.max(0.05, Math.min(1, ratio)) : MASK_DEFAULT_RATIO;
  const width = Math.max(1, bounds.width * safe);
  const height = Math.max(1, bounds.height * safe);
  return {
    left: bounds.left + (bounds.width - width) / 2,
    top: bounds.top + (bounds.height - height) / 2,
    width,
    height,
  };
};

/** Tipi che non hanno senso come sagoma di ritaglio. */
const NON_SAGOME = new Set(["image", "textbox", "i-text", "text", "activeSelection"]);

/**
 * Questa forma può fare da maschera?
 *
 * Un'immagine no: come sagoma userebbe il suo rettangolo, cioè non
 * ritaglierebbe niente e sembrerebbe rotta. Il testo nemmeno — le lettere come
 * ritaglio sono un effetto diverso, che abbiamo già altrove e che qui
 * confonderebbe. Restano forme, tracciati e gruppi di forme.
 */
export const canBeMask = (
  shape: { type?: string; isFrame?: boolean } | null | undefined,
): boolean => {
  if (!shape?.type) return false;
  // Una cornice porta-foto è già un contenitore con una sua logica: usarla
  // anche come maschera sovrapporrebbe due ritagli sullo stesso oggetto.
  if (shape.isFrame) return false;
  return !NON_SAGOME.has(shape.type);
};

/**
 * Questo livello può ricevere una maschera?
 *
 * Uno bloccato no: il blocco è una decisione dell'utente, e mascherare cambia
 * quello che si vede tanto quanto spostarlo. Una selezione multipla nemmeno:
 * la maschera sta su UN livello, e applicarla a cinque «forse intendeva» è il
 * genere di scorciatoia che poi non si sa più annullare.
 */
export const canReceiveMask = (
  target: { type?: string; locked?: boolean } | null | undefined,
): boolean => {
  if (!target?.type) return false;
  if (target.locked) return false;
  return target.type !== "activeSelection";
};

/**
 * Che cosa succede se si usa la forma A come maschera del livello B.
 *
 * Torna il motivo del rifiuto invece di un semplice `false`: un attrezzo che
 * non fa niente e non dice perché è peggio di uno che manca.
 */
export type MaskRefusal =
  | "niente-selezione"
  | "serve-una-forma"
  | "livello-non-adatto"
  | "e-se-stesso";

export const checkMask = (
  shape: { type?: string; isFrame?: boolean; id?: string } | null | undefined,
  target: { type?: string; locked?: boolean; id?: string } | null | undefined,
): { ok: true } | { ok: false; motivo: MaskRefusal } => {
  if (!shape || !target) return { ok: false, motivo: "niente-selezione" };
  // Stesso oggetto: si ritaglierebbe con se stesso, cioè non cambierebbe
  // niente, e resterebbe una maschera invisibile impossibile da togliere.
  if (shape.id && shape.id === target.id) return { ok: false, motivo: "e-se-stesso" };
  if (!canBeMask(shape)) return { ok: false, motivo: "serve-una-forma" };
  if (!canReceiveMask(target)) return { ok: false, motivo: "livello-non-adatto" };
  return { ok: true };
};

/**
 * Lo stato di un livello, letto da quello che ha addosso.
 *
 * «In modifica» significa che la sagoma è tornata sul foglio per essere
 * cambiata: in quel momento il livello si vede intero, e va detto — altrimenti
 * sembra che la maschera sia sparita.
 */
export const maskStateOf = (
  target:
    | { clipPath?: unknown; maskEditing?: boolean }
    | null
    | undefined,
): MaskState => {
  if (!target) return "senza";
  if (target.maskEditing) return "in-modifica";
  return target.clipPath ? "mascherato" : "senza";
};
