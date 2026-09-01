// ─────────────────────────────────────────────────────────────────────────────
// ANGOLI ARROTONDATI CHE NON SI DEFORMANO (incarico 11, 31/8).
//
// IL FATTO: un rettangolo con rx/ry, stirato in larghezza, mostra angoli
// stirati. Fabric tiene intatte le misure dell'oggetto e porta la
// deformazione in scaleX/scaleY: il raggio visivo diventa rx·scaleX da un
// lato e ry·scaleY dall'altro — due raggi diversi, cioè l'angolo «a goccia».
// Chi disegna non l'ha chiesto: l'angolo doveva restare tondo.
//
// ── LA CURA ──
// A fine gesto (object:modified, in use-canvas-events.ts) si riscrivono rx e
// ry perché i raggi VISUALI tornino uguali, con obiettivo la media geometrica
// dei due raggi visivi:
//     rx' = √(rx·sx · ry·sy) / sx      ry' = √(rx·sx · ry·sy) / sy
//
// Perché proprio la media geometrica, e non il minimo o la media aritmetica:
// (1) lascia invariata l'area visiva dell'angolo — la cura non ingrassa né
// dimagrissa la forma, la riarmonizza; (2) è indifferente all'ordine degli
// assi; (3) rende la cura IDEMPOTENTE — riapplicarla su un angolo già a posto
// non muove niente, perché i due raggi visivi sono già uguali e √(r·r) = r.
// Serve: object:modified arriva anche per gesti che non sono uno stiramento,
// e la cura non deve farsi sentire due volte.
//
// Con scala uniforme (sx === sy) l'angolo visivo è già circolare: si torna
// `null` e il chiamante non tocca l'oggetto. Lo stesso per gli angoli
// squadrati (rx = 0) e per i numeri insensati: niente crash, niente cura.
// ─────────────────────────────────────────────────────────────────────────────

/** Quanti pixel di oggetto servono per un raggio visivo dato a scala `scala`. */
export const raggioCompensato = (
  raggioVisuale: number,
  scala: number,
): number => {
  if (!Number.isFinite(raggioVisuale) || !Number.isFinite(scala) || scala <= 0)
    return 0;
  return raggioVisuale / scala;
};

/** La cura: raggi di parte e d'altra così che i raggi VISUALI tornino uguali.
 * `null` significa «niente da guarire» — scala uniforme, angolo squadrato o
 * numeri insensati — e il chiamante non deve toccare l'oggetto. */
export const compensaAngoli = (
  rx: number,
  ry: number,
  scaleX: number,
  scaleY: number,
): { rx: number; ry: number } | null => {
  if (!Number.isFinite(rx) || !Number.isFinite(ry) || rx <= 0) return null;
  const sx = Number.isFinite(scaleX) && scaleX > 0 ? scaleX : 1;
  const sy = Number.isFinite(scaleY) && scaleY > 0 ? scaleY : 1;
  if (sx === sy) return null;
  const rxVis = rx * sx;
  const ryVis = ry * sy;
  const target = Math.sqrt(rxVis * ryVis);
  return {
    rx: raggioCompensato(target, sx),
    ry: raggioCompensato(target, sy),
  };
};
