// ─────────────────────────────────────────────────────────────────────────────
// MODALITÀ PENNELLO: congelare il foglio e RIMETTERLO COM'ERA (26/7).
//
// Bacchetta e timbro dipingono sul foglio vero, dove per Fabric un
// `mouse:down` su un oggetto significa «comincia a trascinarlo». Finché
// l'attrezzo è aperto quel comportamento va spento, o sotto il dito l'immagine
// scivola via e la pennellata finisce altrove — è il difetto che rendeva il
// timbro inutilizzabile, segnalato da Marco.
//
// La parte difficile non è spegnere: è **riaccendere**. Rimettere tutto a
// «falso» alla chiusura sarebbe più semplice e sbagliato: un oggetto che
// l'utente aveva bloccato apposta tornerebbe libero, e nessun messaggio glielo
// direbbe. Si salva com'era ogni singolo oggetto, e si ripristina quello.
//
// Sta qui, separato da Fabric, perché è esattamente il genere di codice che
// «sembra funzionare» finché qualcuno non chiude il pannello e scopre che le
// sue scelte sono sparite. Con un'interfaccia minima si può provare davvero.
// ─────────────────────────────────────────────────────────────────────────────

/** Le sole proprietà che la modalità pennello tocca. */
export interface Freezable {
  lockMovementX?: boolean;
  lockMovementY?: boolean;
  lockScalingX?: boolean;
  lockScalingY?: boolean;
  lockRotation?: boolean;
  hasControls?: boolean;
  hoverCursor?: string;
}

export interface Frozen<T extends Freezable> {
  object: T;
  before: Freezable;
}

const CHIAVI = [
  "lockMovementX",
  "lockMovementY",
  "lockScalingX",
  "lockScalingY",
  "lockRotation",
  "hasControls",
  "hoverCursor",
] as const;

/**
 * Fotografa gli oggetti e li immobilizza.
 *
 * Le maniglie spariscono insieme al trascinamento: stanno proprio sopra la
 * zona in cui si dipinge, e afferrarne una per sbaglio mentre si mira
 * ridimensionerebbe l'immagine invece di correggerla.
 */
export const freezeForPixelTool = <T extends Freezable>(
  objects: readonly T[],
  apply: (object: T, values: Freezable) => void,
): Frozen<T>[] => {
  const frozen = objects.map((object) => {
    const before: Freezable = {};
    for (const key of CHIAVI) {
      // Assegnazione per chiave, così aggiungerne una in futuro non richiede
      // di ricordarsi di toccare anche il ripristino.
      (before as Record<string, unknown>)[key] = object[key];
    }
    return { object, before };
  });
  for (const { object } of frozen) {
    apply(object, {
      lockMovementX: true,
      lockMovementY: true,
      lockScalingX: true,
      lockScalingY: true,
      lockRotation: true,
      hasControls: false,
      hoverCursor: "crosshair",
    });
  }
  return frozen;
};

/**
 * Rimette ogni oggetto com'era.
 *
 * Non «a falso»: com'era. Un elemento bloccato dall'utente deve restare
 * bloccato quando l'attrezzo si chiude.
 */
export const restoreAfterPixelTool = <T extends Freezable>(
  frozen: readonly Frozen<T>[],
  apply: (object: T, values: Freezable) => void,
): void => {
  for (const { object, before } of frozen) apply(object, before);
};
