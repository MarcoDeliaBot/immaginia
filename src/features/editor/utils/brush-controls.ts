// ─────────────────────────────────────────────────────────────────────────────
// I COMANDI DEL PENNELLO — misura, gomma, pressione (27/7, rifiniture timbro).
//
// Tre cose che chi ritocca fa in continuazione, e che finora costavano un giro
// dal pannello ogni volta.
//
// ── PERCHÉ IL PASSO NON È FISSO ──
// Un passo di due pixel su un pennello da 6 è un terzo della sua misura: enorme.
// Lo stesso passo su un pennello da 120 è impercettibile, e per raddoppiarlo
// servirebbero sessanta pressioni. Il passo cresce con la misura — è come si
// comporta ogni programma di disegno serio, e chi arriva da lì lo dà per
// scontato senza saperlo spiegare.
//
// ── PERCHÉ LA GOMMA STA SULLO STESSO PENNELLO ──
// Non è un attrezzo nuovo: è lo stesso timbro che invece di aggiungere toglie,
// e toglie **solo dal livello di ritocco**. La foto sotto resta intatta — è la
// promessa di tutto il ritocco non distruttivo, e una gomma che la violasse
// sarebbe la contraddizione peggiore possibile.
//
// ── LA PRESSIONE, E IL CASO CHE ROVINA TUTTO ──
// Con una penna grafica la pressione varia il tratto, ed è quello che rende un
// ritocco naturale. Ma **il mouse riporta pressione 0,5 fissa** e certi browser
// riportano 0 quando non c'è una penna: presa alla lettera, un mouse
// dipingerebbe sempre a metà intensità, o a zero — cioè non dipingerebbe. Chi
// non ha una penna non deve accorgersi che questa funzione esiste.
// ─────────────────────────────────────────────────────────────────────────────

export const RAGGIO_MIN = 2;
export const RAGGIO_MAX = 200;

/**
 * La misura dopo una pressione di `[` o `]`.
 *
 * Il passo è circa un ottavo della misura corrente, con un minimo di uno: sotto
 * i sedici pixel si va di uno per volta, sopra si sale in fretta. Così bastano
 * poche pressioni per andare da un ritocco fine a una campitura larga, senza
 * perdere il controllo fine dove serve.
 */
export const nextBrushRadius = (attuale: number, verso: 1 | -1): number => {
  const base = Number.isFinite(attuale) ? attuale : RAGGIO_MIN;
  const passo = Math.max(1, Math.round(base / 8));
  const nuovo = Math.round(base + passo * verso);
  return Math.max(RAGGIO_MIN, Math.min(RAGGIO_MAX, nuovo));
};

/**
 * `[` rimpicciolisce, `]` ingrandisce. Torna `null` per ogni altro tasto.
 *
 * Le parentesi quadre sono la scorciatoia di Photoshop, GIMP, Krita e Procreate:
 * chi ritocca le ha nelle dita. Inventarne altre due significherebbe chiedere a
 * quelle persone di disimparare qualcosa.
 */
export const brushKeyDirection = (key: string): 1 | -1 | null => {
  if (key === "[") return -1;
  if (key === "]") return 1;
  return null;
};

/**
 * L'intensità del colpo a partire dalla pressione della penna.
 *
 * `supportata` distingue una penna vera da un mouse. Senza quella distinzione:
 * il mouse riporta 0,5 fisso — metà intensità per sempre — e alcuni browser
 * riportano 0, che vuol dire non dipingere affatto. Il difetto sarebbe «il
 * timbro è diventato debole» oppure «non funziona più», senza nessun indizio.
 *
 * Con una penna vera si tiene un minimo: sfiorando appena, un tratto a intensità
 * zero non lascerebbe traccia e sembrerebbe che la penna non venga letta.
 */
export const pressureToFlow = (
  pressione: number,
  flowBase: number,
  supportata: boolean,
): number => {
  const base = Math.max(0, Math.min(1, Number.isFinite(flowBase) ? flowBase : 1));
  if (!supportata) return base;
  const p = Number.isFinite(pressione) ? Math.max(0, Math.min(1, pressione)) : 1;
  // Da un quinto a uno: sotto quella soglia il tratto sparisce e la penna
  // sembra non funzionare.
  return base * (0.2 + 0.8 * p);
};

/**
 * Questo evento viene da una penna che riporta una pressione vera?
 *
 * Il mouse dichiara `pointerType: "mouse"` e pressione 0,5 costante. Il tocco
 * di un dito spesso riporta 0 oppure 1. Solo `pen` con una pressione diversa da
 * quei valori fissi è una penna che sta davvero misurando.
 */
export const hasRealPressure = (
  pointerType: string | undefined,
  pressure: number | undefined,
): boolean => {
  if (pointerType !== "pen") return false;
  if (typeof pressure !== "number" || !Number.isFinite(pressure)) return false;
  return pressure > 0 && pressure < 1;
};

export type StampMode = "timbra" | "cancella";

/**
 * L'operazione di composizione del canvas per ciascun modo.
 *
 * `destination-out` toglie invece di aggiungere, e applicato al SOLO livello di
 * ritocco lascia intatta la foto sotto. È la riga che tiene in piedi la
 * promessa del ritocco non distruttivo.
 */
export const compositeFor = (modo: StampMode): GlobalCompositeOperation =>
  modo === "cancella" ? "destination-out" : "source-over";
