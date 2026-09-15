// ─────────────────────────────────────────────────────────────────────────────
// LE CORSIE VIDEO (voce 91, tranche 1).
//
// ── CHE COSA È UNA CORSIA, E CHE COSA NON È ──
// Una corsia è una RIGA della timeline dove le clip stanno in sequenza come
// sempre. Le corsie NON si sovrappongono nel filmato: il montaggio è la
// CONCATENAZIONE delle corsie nell'ordine dei loro numeri — la corsia 0 prima,
// poi la 1, poi la 2. È l'unico significato che non richiede né un effetto
// nuovo né una transizione nuova, ed è per questo che la tranche 1 lo sceglie:
// la sovrapposizione vera (chi copre chi sul fotogramma) è una decisione di
// prodotto che viene dopo, e quando arriva troverà il modello già in piedi.
//
// ── L'INVARIANTE, CHE TENGONO TUTTI GLI HELPER ──
// Ogni clip viva porta `corsia` (0 = principale, assente = 0). Il piatto —
// l'elenco piatto che anteprima, esportazione, durata e documento leggono
// GIÀ oggi — è valido se e solo se i numeri di corsia lungo l'elenco sono
// non decrescenti, partono da 0 e salgono di uno alla volta. Vale a dire: le
// corsie sono SEGMENTI contigui in fila, mai intrecciati. È questo che
// permette al documento di continuare a scrivere `clips` come piatto (quindi
// di non far cambiare un fotogramma a nessun progetto esistente) e di
// affiancare la struttura `videoTracks` solo quando le corsie sono più di una.
//
// Tutto qui è puro: stringhe e numeri, provabile senza browser.
// Prova: tests/corsie-video-91.test.ts.
// ─────────────────────────────────────────────────────────────────────────────

import type { VideoTrack } from "./types";

/** Il minimo che un helper deve leggere dalla clip viva. */
export interface ConCorsia {
  /** 0 = corsia principale. Assente vale 0: le clip di sempre non ce l'hanno. */
  corsia?: number;
}

/** La corsia di una clip, con l'assente che vale 0. */
export const corsiaDi = (c: ConCorsia): number =>
  typeof c.corsia === "number" && Number.isInteger(c.corsia) && c.corsia > 0
    ? c.corsia
    : 0;

/** Quante corsie stanno usando le clip: almeno una, che è quella di sempre. */
export const nCorsie = <T extends ConCorsia>(clips: readonly T[]): number =>
  clips.reduce((n, c) => Math.max(n, corsiaDi(c) + 1), 1);

/** La corsia più in basso: è lì che atterrano le clip appena aggiunte. */
export const ultimaCorsia = <T extends ConCorsia>(clips: readonly T[]): number =>
  nCorsie(clips) - 1;

/**
 * L'invariante del piatto: numeri non decrescenti, da 0, a scalini di uno.
 * Un piatto non valido non si ripara qui: gli helper che lo producono sono
 * tenuti a non produrlo, e la prova lo pretende uno a uno.
 */
export const ePiattoValido = <T extends ConCorsia>(
  clips: readonly T[],
): boolean => {
  let attesa = 0;
  for (const c of clips) {
    const k = corsiaDi(c);
    if (k < attesa || k > attesa + 1) return false;
    attesa = k;
  }
  return true;
};

/**
 * Le corsie come elenco di segmenti, nell'ordine. Presuppone il piatto valido:
 * spezzare dove il numero sale è tutto quello che serve.
 */
export const raggruppa = <T extends ConCorsia>(clips: readonly T[]): T[][] => {
  const corsie: T[][] = [];
  for (const c of clips) {
    const k = corsiaDi(c);
    if (!corsie[k]) corsie[k] = [];
    corsie[k].push(c);
  }
  return corsie.length ? corsie : [[]];
};

/** L'inverso di `raggruppa`: la concatenazione, cioè il piatto. */
export const ripiana = <T>(corsie: readonly (readonly T[])[]): T[] =>
  corsie.flat();

/**
 * Le clip raggruppate come corsie per il documento. Gli id sono posizionali e
 * deterministici (`traccia-0`, `traccia-1`, …): rigenerarli a ogni salvataggio
 * renderebbe ogni documento diverso dal precedente, e la cronologia — che
 * confronta i documenti come stringhe — si riempirebbe di passi che non hanno
 * toccato niente. Le clip restano quelle del chiamante (anche vive): è
 * `documentoDa` che le riduce a clip salvabili.
 */
export const tracceDa = <T extends ConCorsia>(
  clips: readonly T[],
): { id: string; name: string; clips: T[] }[] =>
  raggruppa(clips).map((clipDiCorsia, i) => ({
    id: `traccia-${i}`,
    name: "",
    clips: clipDiCorsia,
  }));

/**
 * Riapplica le corsie del documento alle clip vive: il documento porta il
 * piatto (che non basta a ricostruire chi stava dove) accanto alla struttura
 * `videoTracks`, e qui i numeri tornano sulle clip per id. Chi non è citato
 * dalla struttura torna in corsia principale — un documento vecchio non la
 * cita e nessuno si muove di posto.
 */
export const assegnaCorsie = <T extends ConCorsia & { id: string }>(
  clips: readonly T[],
  tracce: readonly { clips: readonly { id: string }[] }[] | undefined,
): T[] => {
  if (!tracce?.length) return clips.map((c) => (corsiaDi(c) === 0 ? c : { ...c, corsia: 0 }));
  const posto = new Map<string, number>();
  tracce.forEach((t, i) => {
    for (const c of t.clips) if (!posto.has(c.id)) posto.set(c.id, i);
  });
  return clips.map((c) => {
    const k = posto.get(c.id) ?? 0;
    return k === corsiaDi(c) ? c : { ...c, corsia: k };
  });
};

/** Copia la clip col numero di corsia scritto, se cambia davvero. */
const conCorsia = <T extends ConCorsia>(c: T, corsia: number): T =>
  corsia === corsiaDi(c) ? c : { ...c, corsia };

/** Rimette i numeri di corsia a crescere senza buchi, togliendo le corsie
 *  vuote (mai la principale). Se non c'è niente da limare, torna lo stesso
 *  elenco — il chiamante può confrontare per riferimento. */
export const compatta = <T extends ConCorsia>(clips: readonly T[]): T[] => {
  // old → new: le corsie vive in ordine di apparizione, la principale resta 0.
  const rinumera = new Map<number, number>();
  for (const c of clips) {
    const k = corsiaDi(c);
    if (!rinumera.has(k)) rinumera.set(k, rinumera.size);
  }
  // Numeri già a scala senza buchi: non c'è niente da limare, e tornare
  // l'elenco stesso lascia al chiamante il confronto per riferimento.
  const giaBuoni = [...rinumera.entries()].every(([vecchia, nuova]) => vecchia === nuova);
  if (giaBuoni) return clips.slice();
  return clips.map((c) => conCorsia(c, rinumera.get(corsiaDi(c)) ?? 0));
};

/**
 * Sposta una clip di una posizione DENTRO la sua corsia. Attraversare il bordo
 * di corsia non è un movimento: le corsie sono righe, non una coda unica —
 * `null` dice «nessun cambiamento» e il chiamante non tocca niente.
 */
export const spostaInCorsia = <T extends ConCorsia & { id: string }>(
  clips: readonly T[],
  id: string,
  dir: -1 | 1,
): T[] | null => {
  const corsie = raggruppa(clips);
  const k = corsiaDi(clips.find((c) => c.id === id) ?? {});
  const riga = corsie[k];
  if (!riga) return null;
  const i = riga.findIndex((c) => c.id === id);
  const j = i + dir;
  if (i === -1 || j < 0 || j >= riga.length) return null;
  const prossima = [...riga];
  const [m] = prossima.splice(i, 1);
  prossima.splice(j, 0, m);
  return ripiana(corsie.map((r, ik) => (ik === k ? prossima : r)));
};

/**
 * Sposta una clip in una corsia NUOVA, in fondo. Se la corsia di partenza
 * resta vuota, `compatta` la togglie e i numeri scivolano giù. Già sola
 * nell'ultima corsia non c'è niente da fare: `null`.
 */
export const aNuovaCorsia = <T extends ConCorsia & { id: string }>(
  clips: readonly T[],
  id: string,
): T[] | null => {
  const bersaglio = clips.find((c) => c.id === id);
  if (!bersaglio) return null;
  const k = corsiaDi(bersaglio);
  if (k === nCorsie(clips) - 1 && clips.filter((c) => corsiaDi(c) === k).length === 1) {
    return null;
  }
  const senza = clips.filter((c) => c.id !== id);
  const nuova = nCorsie(senza);
  return compatta([...senza.map((c) => conCorsia(c, corsiaDi(c))), conCorsia(bersaglio, nuova)]);
};

/**
 * Sposta una clip in coda alla corsia PRECEDENTE (il camino di ritorno: ogni
 * corsia che si apre deve poter riachiudersi senza buttare via niente).
 * In corsia principale non c'è una precedente: `null`.
 */
export const aCorsiaPrecedente = <T extends ConCorsia & { id: string }>(
  clips: readonly T[],
  id: string,
): T[] | null => {
  const bersaglio = clips.find((c) => c.id === id);
  if (!bersaglio) return null;
  const k = corsiaDi(bersaglio);
  if (k === 0) return null;
  const senza = clips.filter((c) => c.id !== id);
  // Il punto d'inserzione: la FINE del segmento della corsia k-1, cioè dove
  // quella corsia finisce nel piatto senza di lei.
  let posto = 0;
  for (let i = 0; i < senza.length; i++) {
    if (corsiaDi(senza[i]) >= k) break;
    posto = i + 1;
  }
  const con = [...senza];
  con.splice(posto, 0, conCorsia(bersaglio, k - 1));
  return compatta(con);
};

/**
 * Il riordino per trascinamento, a corsie: la clip va alla posizione `indice`
 * del piatto E ADOPTA la corsia della clip che le sta accanto. È la regola che
 * tiene l'invariante vero per qualunque bersaglio: posarsi accanto a una barra
 * significa entrare nella sua riga.
 */
export const riordinaNelPiatto = <T extends ConCorsia & { id: string }>(
  clips: readonly T[],
  id: string,
  indice: number,
): T[] | null => {
  const ids = clips.map((c) => c.id);
  if (!ids.includes(id)) return null;
  if (indice < 0 || indice > ids.length) return null;
  const senza = clips.filter((c) => c.id !== id);
  if (senza.length === clips.length) return null;
  const bersaglio = senza[Math.min(indice, senza.length - 1)];
  if (!bersaglio) {
    // Piatto che resta senza clip: l'unica clip si sposta a piacere, corsia 0.
    const sola = clips.find((c) => c.id === id)!;
    return [conCorsia(sola, 0)];
  }
  const k = corsiaDi(bersaglio);
  const mossa = conCorsia(clips.find((c) => c.id === id)!, k);
  const posto = Math.min(indice, senza.length);
  const con = [...senza];
  con.splice(posto, 0, mossa);
  return compatta(con);
};
