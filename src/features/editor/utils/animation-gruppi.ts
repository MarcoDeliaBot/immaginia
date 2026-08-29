// ─────────────────────────────────────────────────────────────────────────────
// ANIMAZIONI DEI GRUPPI — la passeggiata nell'albero (voce 239, 29/8).
//
// ── IL DELTA DELLA VOCE ──
// Un gruppo ha da tempo la sua identità e la sua `anim` (A1 del 27/7): il
// pannello lo anima come un oggetto qualunque, e nell'anteprima si muove
// tutto insieme. Ciò che mancava è la COMPOSIZIONE promessa dalla voce: i
// figli di un gruppo con un'animazione propria devono continuare a muoversi
// DENTRO il movimento del gruppo — il gruppo trasporta, il figlio danza.
//
// ── PERCHÉ È UN FILE A PARTE E SENZA FABRIC ──
// Decidere CHI si anima è la regola che si prova: qui entra una lista di
// nodi qualsiasi (basta `objectId`, `anim` e un modo per leggere i figli) ed
// esce la lista piatta dei bersagli, con la regola scritta per esteso:
//
//   · un oggetto di cima si anima se ha un'identità (com'era prima);
//   · un figlio si anima SOLO se ha identità E un'animazione vera: i figli
//     fermi restano fermi — non ereditano per sbaglio il moto del gruppo,
//     che lo hanno già di natura, essendo trasportati da lui;
//   · la passeggiata è ricorsiva: gruppi dentro gruppi.
//
// Così la regola si verifica per intero senza canvas, e il player la usa
// senza conoscere Fabric più del necessario.
// ─────────────────────────────────────────────────────────────────────────────

import type { ObjectAnimation } from "@/features/editor/utils/animation";

/** Un nodo in grado di essere animato: la forma minima che il player e le
 *  prove condividono. Fabric la soddisfa senza adattamenti. */
export interface NodoAnimabile {
  objectId?: unknown;
  anim?: ObjectAnimation;
  name?: unknown;
  getObjects?: () => unknown[];
  children?: unknown[];
}

export interface BersaglioAnimabile<T = NodoAnimabile> {
  oggetto: T;
  objectId: string;
  /** true se è un figlio DENTRO un gruppo: la sua animazione si compone
   *  sotto quella del genitore, non al suo posto. */
  figlio: boolean;
}

/** L'id stringa oppure null: i valori sporchi non sono identità. */
export const idDi = (nodo: NodoAnimabile): string | null => {
  const value = nodo.objectId;
  return typeof value === "string" && value.trim() ? value : null;
};

/** Un'animazione VERA ha almeno un moto: entrata, uscita o ciclo. */
export const haAnimazioneVera = (a?: ObjectAnimation): boolean =>
  Boolean(a) && (a!.entry !== "nessuna" || a!.exit !== "nessuna" || a!.loop !== "nessuno");

const figliDi = (nodo: NodoAnimabile): NodoAnimabile[] => {
  if (typeof nodo.getObjects === "function") {
    try {
      return nodo.getObjects() as NodoAnimabile[];
    } catch {
      return [];
    }
  }
  if (Array.isArray(nodo.children)) return nodo.children as NodoAnimabile[];
  return [];
};

/**
 * La lista piatta dei bersagli della riproduzione.
 *
 * `escludi` filtra gli oggetti di cima per nome (il player esclude le clip
 * del video, com'era prima della voce): il filtro NON scende nei gruppi —
 * un figlio animato dentro un gruppo va animato comunque.
 */
export const raccogliBersagli = (
  oggetti: NodoAnimabile[],
  opzioni: { escludi?: (nodo: NodoAnimabile) => boolean } = {},
): BersaglioAnimabile[] => {
  const bersagli: BersaglioAnimabile[] = [];

  const scendi = (nodo: NodoAnimabile, figlio: boolean): void => {
    const id = idDi(nodo);
    if (id) {
      const ammesso = figlio
        ? haAnimazioneVera(nodo.anim)
        : !(opzioni.escludi?.(nodo) ?? false);
      if (ammesso) bersagli.push({ oggetto: nodo, objectId: id, figlio });
    }
    for (const f of figliDi(nodo)) scendi(f, true);
  };

  for (const o of oggetti) scendi(o, false);
  return bersagli;
};
