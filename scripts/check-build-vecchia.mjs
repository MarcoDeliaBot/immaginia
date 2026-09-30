// ─────────────────────────────────────────────────────────────────────────────
// LA GUARDIA DELLA BUILD VECCHIA, COME FUNZIONE PURA (lettera 493).
//
// Due modi per farsi un verde falso, entrambi provabili senza git né build:
//
//  1. il manifest della build è più vecchio dell'ultimo commit che tocca
//     src/ o package.json — i numeri descrivono un prodotto che non esiste più
//     (la guardia nata con la lettera 461);
//  2. un file di src/ o package.json è modificato o nuovo, NON committato, e
//     più recente del manifest — chi modifica il codice e lancia il cancello
//     PRIMA di committare aveva ancora un verde falso (il buco visto dalla
//     lettera 493).
//
// La funzione è PURA: prende i dati già raccolti (mtime, righe di porcelain)
// e torna il verdetto: null = tutto regge, una stringa = il motivo del FAIL.
// Il raccoglitore dei dati (git status, statSync) sta nel cancello.
// ─────────────────────────────────────────────────────────────────────────────

/** I file fuori dal commit, dalle righe `git status --porcelain -- src package.json`.
 * Il formato porcelain è XY + spazio + percorso (i due caratteri di stato, lo
 * spazio, il percorso): il percorso parte al terzo carattere della riga RAW —
 * senza trim, altrimenti le righe " M …" slittano di uno. Per i rename
 * ("vecchio -> nuovo") conta il percorso di arrivo. Un file cancellato (stat
 * che lancia) si scarta: non può essere più recente della build. */
export const fileFuoriCommit = (righe, radice, statSync, join) => {
  const fuori = [];
  for (const riga of righe) {
    if (riga.trim() === "") continue;
    let percorso = riga.slice(3).replace(/^"|"$/g, "").trim();
    const freccia = percorso.indexOf(" -> ");
    if (freccia >= 0) percorso = percorso.slice(freccia + 4);
    const completo = join(radice, percorso);
    try {
      fuori.push({ file: percorso, mtime: statSync(completo).mtime });
    } catch {
      /* cancellato dopo lo status: non conta */
    }
  }
  return fuori;
};

/**
 * Il verdetto della guardia: `null` se la build regge, altrimenti il motivo.
 *
 * @param {{ manifestMtime: Date, ultimoCommitPeso: Date, fuoriCommit: Array<{ file: string, mtime: Date }> }} dati
 * @returns {string | null} il motivo del FAIL «build vecchia», o null.
 */
export const verdettoGuardiaBuild = ({
  manifestMtime,
  ultimoCommitPeso,
  fuoriCommit = [],
}) => {
  // ── 1 · il manifest più vecchio dell'ultimo commit che tocca il peso ──
  if (manifestMtime < ultimoCommitPeso) {
    return `il manifest della build e' piu' vecchio dell'ultimo cambio a src/ o package.json (${ultimoCommitPeso.toISOString()} > ${manifestMtime.toISOString()})`;
  }
  // ── 2 · un file che pesa, modificato o nuovo e NON committato, più recente
  // del manifest: i numeri descrivono un prodotto diverso dal codice scritto.
  const postBuild = fuoriCommit
    .filter((f) => f.mtime > manifestMtime)
    .map((f) => f.file)
    .sort();
  if (postBuild.length > 0) {
    const lista = postBuild.slice(0, 5).join(", ") + (postBuild.length > 5 ? ` e altri ${postBuild.length - 5}` : "");
    return `${postBuild.length} file di src/ o package.json cambiati dopo l'ultima build (${lista})`;
  }
  return null;
};
