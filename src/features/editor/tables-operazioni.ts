// ─────────────────────────────────────────────────────────────────────────────
// VOCE 154 — MODIFICARE LA TABELLA DOPO AVERLA MESSA (terza tranche).
//
// ── COSA MANCAVA ──
// La tabella si inseriva e restava di pietra: aggiungere una riga voleva dire
// cancellarla e rifarla, perdendo posizione, misura e ogni ritocco. È lo stesso
// difetto che i grafici hanno pagato nella loro seconda tranche (#139), e la
// cura è la stessa: il modello è già lì accanto al gruppo (`tabella` in
// JSON_KEYS), mancava il posto dove riscriverlo.
//
// ── LA REGOLA DI QUESTO FILE ──
// Ogni funzione prende una tabella e ne torna una NUOVA: niente muta sul posto.
// Non è purismo, è ciò che rende un solo passo di Annulla possibile — chi
// chiama confronta il prima e il dopo e sa se è cambiato qualcosa.
//
// ── PERCHE' PASSA TUTTO DA `daAncore` ──
// Le posizioni vere delle celle si leggono con `ancoreTabella`, si modificano
// come una griglia piena, e si riscrivono con `daAncore`, che RIEMPIE i buchi.
// Così nessuna operazione può produrre una tabella incoerente: togliere la
// colonna che conteneva metà di un'unione lascia una posizione scoperta, e una
// posizione scoperta si disegna come un rettangolo bianco senza bordo — cioè
// sembra un difetto grafico e nessun errore lo dice.
//
// Il file è PURO: nessun Fabric, nessun DOM. Le prove stanno in
// `tests/tabelle-operazioni.test.ts`.
// ─────────────────────────────────────────────────────────────────────────────

import {
  ancoreTabella,
  daAncore,
  nuovoId,
  MIN_ALTEZZA,
  MIN_LARGHEZZA,
  type AllineamentoCella,
  type AncoraCella,
  type ColonnaTabella,
  type RigaTabella,
  type StileTabella,
  type TabellaV1,
} from "@/features/editor/tables-modello";

/** Il tetto: oltre, una tabella non è più una tabella ma un foglio di calcolo. */
export const MAX_COLONNE = 12;
export const MAX_RIGHE = 40;

const limita = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max);

/** La cella che copre quella posizione della griglia, con la sua ancora. */
export const ancoraIn = (
  t: TabellaV1,
  riga: number,
  colonna: number,
): AncoraCella | undefined =>
  ancoreTabella(t).find(
    (a) =>
      riga >= a.riga &&
      riga < a.riga + a.rowspan &&
      colonna >= a.colonna &&
      colonna < a.colonna + a.colspan,
  );

// ── Righe e colonne ─────────────────────────────────────────────────────────

/**
 * Una riga nuova SOTTO l'indice dato (`-1` la mette in cima).
 *
 * Le unioni che attraversano il punto di inserimento si ALLUNGANO invece di
 * spezzarsi: chi ha unito tre celle di un totale non vuole ritrovarsele
 * separate perché qualcuno ha aggiunto una riga da un'altra parte.
 */
export function aggiungiRiga(t: TabellaV1, dopo: number): TabellaV1 {
  if (t.righe.length >= MAX_RIGHE) return t;
  const posto = limita(dopo, -1, t.righe.length - 1);
  const modello = t.righe[Math.max(posto, 0)]!;
  const righe: RigaTabella[] = [...t.righe];
  righe.splice(posto + 1, 0, {
    id: nuovoId(),
    altezza: modello.intestazione ? 28 : modello.altezza,
    intestazione: false,
  });
  const ancore = ancoreTabella(t).map((a) => {
    if (a.riga > posto) return { ...a, riga: a.riga + 1 };
    if (a.riga <= posto && a.riga + a.rowspan > posto + 1)
      return { ...a, rowspan: a.rowspan + 1 };
    return a;
  });
  return daAncore(t, t.colonne, righe, ancore);
}

/** Toglie la riga. L'ultima non si toglie: una tabella senza righe non esiste. */
export function eliminaRiga(t: TabellaV1, indice: number): TabellaV1 {
  if (t.righe.length <= 1 || indice < 0 || indice >= t.righe.length) return t;
  const righe = t.righe.filter((_, i) => i !== indice);
  const ancore: AncoraCella[] = [];
  for (const a of ancoreTabella(t)) {
    if (a.riga === indice && a.rowspan === 1) continue; // se ne va con la riga
    if (a.riga === indice) ancore.push({ ...a, rowspan: a.rowspan - 1 });
    else if (a.riga < indice && a.riga + a.rowspan > indice)
      ancore.push({ ...a, rowspan: a.rowspan - 1 });
    else if (a.riga > indice) ancore.push({ ...a, riga: a.riga - 1 });
    else ancore.push(a);
  }
  // La prima riga superstite eredita il ruolo di intestazione se era la prima
  // a portarlo: una tabella che perde l'intestazione senza dirlo diventa muta
  // per il lettore di schermo.
  const eraIntestazione = t.righe[0]!.intestazione && indice === 0;
  const righeFinali = eraIntestazione
    ? righe.map((r, i) => (i === 0 ? { ...r, intestazione: true } : r))
    : righe;
  const fatto = daAncore(t, t.colonne, righeFinali, ancore);
  return eraIntestazione ? impostaIntestazioneRiga(fatto, true) : fatto;
}

/** Una colonna nuova A DESTRA dell'indice dato (`-1` la mette in testa). */
export function aggiungiColonna(t: TabellaV1, dopo: number): TabellaV1 {
  if (t.colonne.length >= MAX_COLONNE) return t;
  const posto = limita(dopo, -1, t.colonne.length - 1);
  const modello = t.colonne[Math.max(posto, 0)]!;
  const colonne: ColonnaTabella[] = [...t.colonne];
  colonne.splice(posto + 1, 0, {
    id: nuovoId(),
    larghezza: modello.larghezza,
    intestazione: false,
  });
  const ancore = ancoreTabella(t).map((a) => {
    if (a.colonna > posto) return { ...a, colonna: a.colonna + 1 };
    if (a.colonna <= posto && a.colonna + a.colspan > posto + 1)
      return { ...a, colspan: a.colspan + 1 };
    return a;
  });
  return daAncore(t, colonne, t.righe, ancore);
}

/** Toglie la colonna. L'ultima non si toglie. */
export function eliminaColonna(t: TabellaV1, indice: number): TabellaV1 {
  if (t.colonne.length <= 1 || indice < 0 || indice >= t.colonne.length) return t;
  const colonne = t.colonne.filter((_, i) => i !== indice);
  const ancore: AncoraCella[] = [];
  for (const a of ancoreTabella(t)) {
    if (a.colonna === indice && a.colspan === 1) continue;
    if (a.colonna === indice) ancore.push({ ...a, colspan: a.colspan - 1 });
    else if (a.colonna < indice && a.colonna + a.colspan > indice)
      ancore.push({ ...a, colspan: a.colspan - 1 });
    else if (a.colonna > indice) ancore.push({ ...a, colonna: a.colonna - 1 });
    else ancore.push(a);
  }
  return daAncore(t, colonne, t.righe, ancore);
}

/** La larghezza di una colonna, sotto il minimo leggibile non scende. */
export function larghezzaColonna(t: TabellaV1, indice: number, px: number): TabellaV1 {
  const colonne = t.colonne.map((c, i) =>
    i === indice ? { ...c, larghezza: Math.max(Math.round(px), MIN_LARGHEZZA) } : c,
  );
  return { ...t, colonne };
}

/** L'altezza di una riga, sotto il minimo leggibile non scende. */
export function altezzaRiga(t: TabellaV1, indice: number, px: number): TabellaV1 {
  const righe = t.righe.map((r, i) =>
    i === indice ? { ...r, altezza: Math.max(Math.round(px), MIN_ALTEZZA) } : r,
  );
  return { ...t, righe };
}

// ── Contenuto delle celle ───────────────────────────────────────────────────

const mappaAncore = (
  t: TabellaV1,
  f: (a: AncoraCella) => AncoraCella,
): TabellaV1 => daAncore(t, t.colonne, t.righe, ancoreTabella(t).map(f));

/** Riscrive il testo della cella che copre quella posizione. */
export function impostaTesto(
  t: TabellaV1,
  riga: number,
  colonna: number,
  testo: string,
): TabellaV1 {
  const bersaglio = ancoraIn(t, riga, colonna);
  if (!bersaglio) return t;
  return mappaAncore(t, (a) => (a.id === bersaglio.id ? { ...a, testo } : a));
}

/** L'allineamento di UNA cella. */
export function allineaCella(
  t: TabellaV1,
  riga: number,
  colonna: number,
  allineamento: AllineamentoCella,
): TabellaV1 {
  const bersaglio = ancoraIn(t, riga, colonna);
  if (!bersaglio) return t;
  return mappaAncore(t, (a) => (a.id === bersaglio.id ? { ...a, allineamento } : a));
}

/**
 * L'allineamento di una COLONNA intera — il caso vero: le colonne di numeri
 * si allineano a destra tutte insieme, non cella per cella.
 */
export function allineaColonna(
  t: TabellaV1,
  colonna: number,
  allineamento: AllineamentoCella,
): TabellaV1 {
  return mappaAncore(t, (a) =>
    colonna >= a.colonna && colonna < a.colonna + a.colspan ? { ...a, allineamento } : a,
  );
}

// ── Unioni ──────────────────────────────────────────────────────────────────

/**
 * Unisce la cella con la vicina di DESTRA. Torna la tabella immutata se non
 * c'è una vicina compatibile: due celle di altezza diversa non si uniscono in
 * orizzontale senza sfondare la griglia, e una tabella sfondata è peggio di
 * un'unione mancata.
 *
 * I testi si CONCATENANO. Buttare quello della seconda cella sarebbe perdere
 * un dato senza chiedere — la cosa che questo progetto non fa.
 */
export function unisciDestra(t: TabellaV1, riga: number, colonna: number): TabellaV1 {
  const a = ancoraIn(t, riga, colonna);
  if (!a) return t;
  const vicina = ancoreTabella(t).find(
    (v) => v.riga === a.riga && v.colonna === a.colonna + a.colspan && v.rowspan === a.rowspan,
  );
  if (!vicina) return t;
  const testo = [a.testo, vicina.testo].filter((x) => x.trim().length > 0).join(" ");
  return daAncore(
    t,
    t.colonne,
    t.righe,
    ancoreTabella(t)
      .filter((x) => x.id !== vicina.id)
      .map((x) => (x.id === a.id ? { ...x, colspan: x.colspan + vicina.colspan, testo } : x)),
  );
}

/** Unisce la cella con quella SOTTO, alle stesse condizioni. */
export function unisciSotto(t: TabellaV1, riga: number, colonna: number): TabellaV1 {
  const a = ancoraIn(t, riga, colonna);
  if (!a) return t;
  const vicina = ancoreTabella(t).find(
    (v) => v.colonna === a.colonna && v.riga === a.riga + a.rowspan && v.colspan === a.colspan,
  );
  if (!vicina) return t;
  const testo = [a.testo, vicina.testo].filter((x) => x.trim().length > 0).join(" ");
  return daAncore(
    t,
    t.colonne,
    t.righe,
    ancoreTabella(t)
      .filter((x) => x.id !== vicina.id)
      .map((x) => (x.id === a.id ? { ...x, rowspan: x.rowspan + vicina.rowspan, testo } : x)),
  );
}

/**
 * Scioglie un'unione: la cella torna 1×1 e le posizioni liberate diventano
 * celle vuote (le riempie `daAncore`). Il testo resta dov'era: era uno solo.
 */
export function dividi(t: TabellaV1, riga: number, colonna: number): TabellaV1 {
  const a = ancoraIn(t, riga, colonna);
  if (!a || (a.colspan === 1 && a.rowspan === 1)) return t;
  return mappaAncore(t, (x) => (x.id === a.id ? { ...x, colspan: 1, rowspan: 1 } : x));
}

/** Quante unioni ci sono: serve al pannello per dire «Dividi» solo quando serve. */
export const haUnioni = (t: TabellaV1): boolean =>
  ancoreTabella(t).some((a) => a.colspan > 1 || a.rowspan > 1);

// ── Intestazioni ────────────────────────────────────────────────────────────

/**
 * La prima riga è (o non è) intestazione.
 *
 * ⚠️ Non basta cambiare la riga: la marcatura sta anche sulle CELLE, ed è
 * quella che finisce nel `th` dell'export e nella descrizione letta dal
 * lettore di schermo. Cambiarne una sola vorrebbe dire una tabella che si vede
 * con l'intestazione e si legge senza — cioè accessibile solo a chi guarda.
 */
export function impostaIntestazioneRiga(t: TabellaV1, acceso: boolean): TabellaV1 {
  const righe = t.righe.map((r, i) => (i === 0 ? { ...r, intestazione: acceso } : r));
  const colonne = t.colonne;
  return daAncore(
    t,
    colonne,
    righe,
    ancoreTabella(t).map((a) => ({
      ...a,
      intestazione:
        (a.riga === 0 && acceso) ||
        (colonne[a.colonna]?.intestazione ?? false) ||
        (a.riga !== 0 && a.intestazione && righe[a.riga]!.intestazione),
    })),
  );
}

/** La prima colonna è (o non è) intestazione — le tabelle a due entrate. */
export function impostaIntestazioneColonna(t: TabellaV1, acceso: boolean): TabellaV1 {
  const colonne = t.colonne.map((c, i) => (i === 0 ? { ...c, intestazione: acceso } : c));
  const righe = t.righe;
  return daAncore(
    t,
    colonne,
    righe,
    ancoreTabella(t).map((a) => ({
      ...a,
      intestazione:
        (a.colonna === 0 && acceso) || (righe[a.riga]?.intestazione ?? false),
    })),
  );
}

// ── Stile ───────────────────────────────────────────────────────────────────

export const applicaStile = (t: TabellaV1, stile: StileTabella): TabellaV1 => ({
  ...t,
  stile,
});
