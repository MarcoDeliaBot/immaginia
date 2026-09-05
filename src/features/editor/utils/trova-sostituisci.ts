// ─────────────────────────────────────────────────────────────────────────────
// TROVA E SOSTITUISCI IL TESTO IN TUTTO IL DESIGN (incarico 140).
//
// PURO: niente canvas, niente DOM — lavora su {text, styles}, che è la forma
// che Fabric usa SIA sugli oggetti vivi SIA nel JSON delle pagine (PageState).
// Così lo stesso motore serve la pagina corrente (oggetti vivi) e le altre
// pagine (il loro json, mutato attraverso editor.getPages() — che torna il
// riferimento vivo a pagesRef.current, vedi ricevuta 140).
//
// IL PUNTO DIFFICILE è lo scivolamento degli stili per carattere: Fabric
// indica gli stili per (riga, indice). Se la sostituzione cambia la lunghezza,
// gli stili dopo il punto slittano della differenza; i caratteri NUOVI ereditano
// lo stile del carattere vecchio corrispondente (o dell'ultimo del match).
// Le corrispondenze NON attraversano mai il fine riga (si cerca per riga): è
// dichiarato, non un incidente.
// ─────────────────────────────────────────────────────────────────────────────

export interface OpzioniRicerca {
  testo: string;
  maiuscole: boolean;
  parolaIntera: boolean;
}

/** La forma minima che il motore sa toccare: un oggetto testo di Fabric la
 *  soddisfa così com'è (text + styles), e un nodo textbox del JSON anche. */
export interface TestoConStili {
  text: string;
  styles?: unknown;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const patternDi = (da: string, opzioni: OpzioniRicerca): RegExp | null => {
  if (!da) return null;
  const corpo = opzioni.parolaIntera ? `\\b${esc(da)}\\b` : esc(da);
  return new RegExp(corpo, opzioni.maiuscole ? "g" : "gi");
};

export const contaOccorrenze = (testo: string, da: string, opzioni: OpzioniRicerca): number => {
  const re = patternDi(da, opzioni);
  if (!re) return 0;
  return testo.split("\n").reduce(
    (tot, riga) => tot + [...riga.matchAll(re)].length,
    0,
  );
};

type StiliRiga = Record<string, unknown>;

/** Sostituisce TUTTE le occorrenze in un testo, mutando text+styles, e torna
 *  il numero di sostituzioni fatte. La sostituzione non può contenere \n
 *  (sanificato: le corrispondenze non attraversano riga, nemmeno le nuove). */
export const sostituisciNelTesto = (
  t: TestoConStili,
  da: string,
  a: string,
  opzioni: OpzioniRicerca,
): number => {
  const re = patternDi(da, opzioni);
  if (!re) return 0;
  const sostituzione = a.replace(/\n/g, " ");
  const stili = (t.styles ?? {}) as Record<string, Record<string, unknown>>;
  const nuoviStili: typeof stili = {};
  let totale = 0;
  const righeNuove = t.text.split("\n").map((riga, i) => {
    re.lastIndex = 0;
    const matches = [...riga.matchAll(re)];
    if (matches.length === 0) {
      const vecchia = stili[String(i)];
      if (vecchia) nuoviStili[String(i)] = vecchia;
      return riga;
    }
    totale += matches.length;
    const vecchi = stili[String(i)] ?? {};
    const nuovi: StiliRiga = {};
    let posOld = 0;
    let posNew = 0;
    let costruita = "";
    for (const m of matches) {
      const s = m.index;
      const e = s + m[0].length;
      for (let j = posOld; j < s; j++) {
        const st = vecchi[String(j)];
        if (st !== undefined) nuovi[String(posNew + (j - posOld))] = st;
      }
      costruita += riga.slice(posOld, s);
      posNew += s - posOld;
      for (let j = 0; j < sostituzione.length; j++) {
        const st = vecchi[String(s + Math.min(j, e - s - 1))];
        if (st !== undefined) nuovi[String(posNew + j)] = st;
      }
      costruita += sostituzione;
      posNew += sostituzione.length;
      posOld = e;
    }
    for (let j = posOld; j < riga.length; j++) {
      const st = vecchi[String(j)];
      if (st !== undefined) nuovi[String(posNew + (j - posOld))] = st;
    }
    costruita += riga.slice(posOld);
    if (Object.keys(nuovi).length > 0 || Object.keys(vecchi).length > 0) {
      nuoviStili[String(i)] = nuovi;
    }
    return costruita;
  });
  t.text = righeNuove.join("\n");
  t.styles = Object.keys(nuoviStili).length > 0 ? nuoviStili : undefined;
  return totale;
};

/** Il primo oggetto del canvas che contiene una corrispondenza (per «Trova»). */
export const primoConCorrispondenza = (
  oggetti: { text?: string; type?: string }[],
  opzioni: OpzioniRicerca,
): { oggetto: { text: string; styles?: unknown }; occorrenze: number } | null => {
  for (const o of oggetti) {
    if (typeof o.text !== "string") continue;
    const n = contaOccorrenze(o.text, opzioni.testo, opzioni);
    if (n > 0) return { oggetto: o as { text: string; styles?: unknown }, occorrenze: n };
  }
  return null;
};

/** I nodi textbox/i-text dentro il json di una pagina (canvas.toJSON). Torna
 *  i RIFERIMENTI dentro il documento parsezato: mutarli cambia il doc. */
export const testiDalJson = (json: string): { nodi: TestoConStili[]; documento: unknown } | null => {
  try {
    const doc = JSON.parse(json) as {
      objects?: { type?: string; text?: string; styles?: unknown }[];
    };
    if (!Array.isArray(doc.objects)) return null;
    const nodi = doc.objects.filter(
      (o) => (o.type === "textbox" || o.type === "i-text" || o.type === "IText") && typeof o.text === "string",
    ) as TestoConStili[];
    return { nodi, documento: doc };
  } catch {
    return null;
  }
};
