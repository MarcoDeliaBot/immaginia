// ─────────────────────────────────────────────────────────────────────────────
// IL CESTINO SI SVUOTA DA SOLO (voce 79, 7/8) — la regola, e solo la regola.
//
// Chiesta da Marco: «i prodotti che sono nel cestino vengano cancellati dopo 60
// giorni e automatizzi tutto con questa regola».
//
// ── PERCHE' QUESTO FILE ESISTE PRIMA DEL CODICE CHE CANCELLA ──
// Il confine scritto nella voce dice l'ordine, e non e' un cavillo: **prima
// l'avviso, poi il lavoro che cancella**. Cancellare i dati di qualcuno a
// scadenza senza che lui lo sappia non e' pulizia, e' una perdita a sorpresa —
// e si scopre solo quando e' irreversibile.
//
// ── LA COSA MENO OVVIA, E LA PIU' IMPORTANTE ──
// Il conto NON parte da quando il progetto e' stato buttato: parte da quando
// **l'avviso e' online**. Senza questa regola, il giorno in cui si accende la
// cancellazione sparirebbe di colpo tutto cio' che sta in cestino da piu' di
// due mesi — cioe' la punizione piu' dura proprio per chi ha buttato le cose
// prima che la regola esistesse, e senza che nessuno abbia potuto leggere
// niente. `scadenza()` prende quindi il PIU' TARDI fra i due istanti.
//
// Conseguenza pratica, e va detta: pubblicando l'avviso il 7 agosto 2026, la
// prima cancellazione possibile e' il **6 ottobre 2026**. Sessanta giorni di
// margine per costruzione — non per prudenza, ma perche' e' l'unico conto
// onesto.
// ─────────────────────────────────────────────────────────────────────────────

/** Quanto resta un progetto nel cestino. Richiesta di Marco, 7/8/2026. */
export const GIORNI_CESTINO = 60;

/**
 * Il giorno in cui l'avviso e' comparso alle persone.
 *
 * ⚠️ NON si tocca per «ripartire da capo»: spostarlo in avanti regala tempo a
 * tutti (innocuo), spostarlo indietro **anticipa cancellazioni gia' annunciate
 * con un'altra data** — che e' il modo esatto di trasformare un avviso in una
 * bugia. Se un giorno la regola cambia, si cambia il numero di giorni e si
 * riavvisa; questa data resta il momento in cui l'orologio e' partito.
 */
export const AVVISO_CESTINO_DAL = new Date("2026-08-07T00:00:00.000Z");

const GIORNO = 24 * 60 * 60 * 1000;

const istante = (v: Date | string | number | null | undefined): number | null => {
  if (v === null || v === undefined) return null;
  const n = v instanceof Date ? v.getTime() : new Date(v).getTime();
  return Number.isFinite(n) ? n : null;
};

/**
 * Quando sparisce un progetto buttato in `deletedAt`.
 *
 * `null` se non e' nel cestino: un progetto vivo non ha una scadenza, e
 * restituire una data qualunque farebbe comparire un conto alla rovescia su
 * roba che nessuno ha buttato.
 */
export const scadenzaCestino = (
  deletedAt: Date | string | number | null | undefined,
  avvisoDal: Date = AVVISO_CESTINO_DAL,
): Date | null => {
  const buttato = istante(deletedAt);
  if (buttato === null) return null;
  // Il piu' TARDI fra i due: vedi il commento in cima.
  const inizio = Math.max(buttato, avvisoDal.getTime());
  return new Date(inizio + GIORNI_CESTINO * GIORNO);
};

/**
 * Quanti giorni interi mancano. `null` se non e' nel cestino.
 *
 * Arrotonda per ECCESSO: a 0,3 giorni dalla fine si legge «1 giorno», non
 * «0 giorni». Un conto alla rovescia che dice zero mentre la cosa c'e' ancora
 * fa credere a un guasto — e, peggio, uno che dice «1» quando mancano minuti
 * e' comunque piu' onesto di uno che dice «0» e poi non cancella.
 */
export const giorniRimastiCestino = (
  deletedAt: Date | string | number | null | undefined,
  adesso: Date,
  avvisoDal: Date = AVVISO_CESTINO_DAL,
): number | null => {
  const fine = scadenzaCestino(deletedAt, avvisoDal);
  if (!fine) return null;
  return Math.max(0, Math.ceil((fine.getTime() - adesso.getTime()) / GIORNO));
};

/** `true` se il tempo e' finito e il progetto si puo' cancellare davvero. */
export const cestinoScaduto = (
  deletedAt: Date | string | number | null | undefined,
  adesso: Date,
  avvisoDal: Date = AVVISO_CESTINO_DAL,
): boolean => {
  const fine = scadenzaCestino(deletedAt, avvisoDal);
  return fine !== null && adesso.getTime() >= fine.getTime();
};
