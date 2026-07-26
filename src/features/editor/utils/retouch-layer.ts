// ─────────────────────────────────────────────────────────────────────────────
// LIVELLO DI RITOCCO — le regole (26/7, su segnalazione di Marco).
//
// «Sarebbe opportuno che creassi un livello sovrapposto per le modifiche, non
// che modificassi l'immagine sorgente.»
//
// Aveva ragione, e il difetto era di impostazione. La prima versione del timbro
// finiva con `setSrc`: l'immagine originale veniva **riscritta**. Da fuori
// sembrava funzionare — c'era pure l'annulla — ma la foto di partenza era persa
// per sempre appena il progetto veniva salvato e riaperto. Un ritocco che non si
// può togliere non è un ritocco, è un danno.
//
// Adesso le pennellate vanno su un livello **suo**, trasparente, appoggiato
// esattamente sopra la foto. Si può nascondere, schiarire, cancellare, e sotto
// la foto è rimasta quella. È la stessa idea delle maschere: non distruggere
// mai quello che si può coprire.
//
// ── PERCHÉ LA GEOMETRIA VA COPIATA CAMPO PER CAMPO ──
// Il livello di ritocco deve stare **incollato** alla foto: se la foto è
// ruotata di sette gradi, ritagliata e specchiata, il ritocco deve esserlo
// altrettanto, o le pennellate finiscono a fianco del punto in cui sono state
// fatte. Non basta copiare posizione e scala: servono anche rotazione,
// specchiature, inclinazioni e il ritaglio. Dimenticarne uno solo non dà errore,
// dà un ritocco che scivola — ed è il genere di cosa che si nota dopo, sul
// lavoro finito.
//
// Per questo l'elenco dei campi sta qui, in un posto solo, con un test che lo
// confronta: se un giorno se ne aggiunge uno a Fabric e ce ne dimentichiamo, il
// test lo dice prima dell'utente.
// ─────────────────────────────────────────────────────────────────────────────

/** I campi che rendono due oggetti sovrapposti esattamente. */
export const GEOMETRY_FIELDS = [
  "left",
  "top",
  "scaleX",
  "scaleY",
  "angle",
  "flipX",
  "flipY",
  "skewX",
  "skewY",
  "originX",
  "originY",
  "width",
  "height",
  "cropX",
  "cropY",
] as const;

export type GeometryField = (typeof GEOMETRY_FIELDS)[number];
export type Geometry = Partial<Record<GeometryField, unknown>>;

/**
 * Estrae la geometria di un oggetto: i soli campi che contano per sovrapporlo.
 *
 * Generica sul tipo di partenza, così quello che esce è ancora tipizzato e si
 * può passare direttamente a `set()` di Fabric senza un `as any` — che qui
 * sarebbe proprio nel punto in cui un campo sbagliato non darebbe errore.
 */
export const readGeometry = <T extends object>(
  source: T,
): Partial<Pick<T, Extract<keyof T, GeometryField>>> => {
  const out: Record<string, unknown> = {};
  for (const field of GEOMETRY_FIELDS) {
    if (field in source) out[field] = (source as Record<string, unknown>)[field];
  }
  return out as Partial<Pick<T, Extract<keyof T, GeometryField>>>;
};

/**
 * I due oggetti sono ancora incollati?
 *
 * Serve a un test e a un controllo a runtime: dopo uno spostamento il ritocco
 * deve trovarsi ancora esattamente sopra, e «esattamente» qui vuol dire su
 * tutti e quindici i campi, non solo su posizione e scala.
 */
export const isAligned = (a: Geometry, b: Geometry): boolean =>
  GEOMETRY_FIELDS.every((field) => a[field] === b[field]);

/**
 * Il nome del livello, come lo si legge nel pannello Livelli.
 *
 * Porta il nome della foto a cui appartiene: con tre ritocchi su tre foto
 * diverse, tre righe chiamate tutte «Ritocco» non direbbero niente.
 */
export const retouchLabel = (sourceLabel: string | undefined, fallback: string): string => {
  const nome = (sourceLabel ?? "").trim();
  return nome ? `${fallback} · ${nome}` : fallback;
};

/**
 * Il livello di ritocco che appartiene a questa foto, se c'è.
 *
 * Il legame è sull'identificatore stabile dell'oggetto, non sulla posizione
 * nell'elenco: riordinando i livelli la posizione cambia, e un ritocco che si
 * stacca al primo riordino sarebbe peggio che non averlo.
 */
export const findRetouch = <T extends { retouchOf?: string }>(
  objects: readonly T[],
  sourceId: string | undefined,
): T | null => {
  if (!sourceId) return null;
  return objects.find((object) => object.retouchOf === sourceId) ?? null;
};

/**
 * Dove va inserito: **subito sopra** la foto a cui appartiene.
 *
 * Non in cima a tutto: sopra la foto ma sotto quello che ci sta davanti — un
 * testo, un logo, una cornice — che devono restare davanti anche dopo il
 * ritocco.
 */
export const retouchIndex = (sourceIndex: number): number =>
  sourceIndex < 0 ? 0 : sourceIndex + 1;
