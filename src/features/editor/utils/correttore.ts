// ─────────────────────────────────────────────────────────────────────────────
// IL CORRETTORE ORTOGRAFICO ITALIANO (144-E, chiesta da Marco il 29/8)
//
// Il dizionario esiste già (`public/dict/it.txt`, una parola per riga, 126 mila
// voci — la tranche 1 della voce 145 l'ha fatto crescere): qui c'è la LOGICA
// che lo consuma, tutta PURA e senza browser, così le prove la girano in node
// con un dizionario di tre parole invece di scaricare il file.
//
// ⚠️ IL DIZIONARIO SI CARICA UNA VOLTA: `caricaDizionario` memoizza la Promise,
// non il risultato — due pannelli aperti in fretta non scaricano due volte il
// file, e un fallimento non resta in cache (riprovare riprova davvero).
//
// ⚠️ LE PAROLE PERSONALI stanno in `localStorage` («Aggiungi al dizionario»
// della voce 144): `public/` non è scrivibile in produzione, quindi la parola
// aggiunta vive nel browser di chi l'ha aggiunta. È una scelta, non un limite
// dimenticato — il file in `public/` resta la fonte condivisa.
// ─────────────────────────────────────────────────────────────────────────────

export type EsecutoreFetch = (url: string) => Promise<string>;

/** Il punto in cui una parola vive dentro il testo: comodo da sostituire. */
export interface TokenParola {
  parola: string;
  inizio: number;
  fine: number;
}

/** Un file dizionario: una parola minuscola per riga, righe vuote ignorate. */
export const parseDizionario = (testo: string): Set<string> => {
  const set = new Set<string>();
  for (const riga of testo.split(/\r?\n/)) {
    const parola = riga.trim().toLowerCase();
    if (parola) set.add(parola);
  }
  return set;
};

let cache: Promise<Set<string>> | null = null;

/** Scarica e ricorda il dizionario italiano. Il percorso è same-origine. */
export const caricaDizionario = (
  fetchTesto: EsecutoreFetch = (url) =>
    fetch(url).then((r) => {
      if (!r.ok) throw new Error(`dizionario ${r.status}`);
      return r.text();
    }),
): Promise<Set<string>> => {
  if (!cache) {
    cache = fetchTesto("/dict/it.txt")
      .then(parseDizionario)
      .catch((errore) => {
        cache = null;
        throw errore;
      });
  }
  return cache;
};

/** Le parole del testo: sequenze di lettere (accenti compresi), con posizione.
 *  L'apostrofo SPEZZA («l'amico» → «l» + «amico»): è il dizionario che deve
 *  contenere «amico», non il composto. */
export const spezza = (testo: string): TokenParola[] => {
  const pezzi: TokenParola[] = [];
  const re = /\p{L}+/gu;
  for (const m of testo.matchAll(re)) {
    pezzi.push({ parola: m[0], inizio: m.index ?? 0, fine: (m.index ?? 0) + m[0].length });
  }
  return pezzi;
};

/** Le parole che il dizionario non conosce, nell'ordine in cui compaiono e
 *  senza doppioni (la stessa svista due volte è una riga sola nel pannello).
 *  Le parole di una lettera sono nominate dal dizionario, non da qui. */
export const paroleSconosciute = (
  testo: string,
  dizionario: ReadonlySet<string>,
  personali: ReadonlySet<string> = new Set(),
): TokenParola[] => {
  const viste = new Set<string>();
  const sbagliate: TokenParola[] = [];
  for (const t of spezza(testo)) {
    if (t.parola.length < 2) continue;
    const chiave = t.parola.toLowerCase();
    if (dizionario.has(chiave) || personali.has(chiave)) continue;
    if (viste.has(chiave)) continue;
    viste.add(chiave);
    sbagliate.push(t);
  }
  return sbagliate;
};

// ── I SUGGERIMENTI ──
// Distanza di edit limitata, con due filtri che evitano di confrontare la
// parola con 126 mila voci: la lunghezza vicina (±2) e il bando di Levenshtein
// con tetto 2 — oltre si molla la riga prima di finirla.
export interface IndiceDizionario {
  perLunghezza: Map<number, string[]>;
}

export const costruisciIndice = (dizionario: ReadonlySet<string>): IndiceDizionario => {
  const perLunghezza = new Map<number, string[]>();
  for (const parola of dizionario) {
    const sacca = perLunghezza.get(parola.length);
    if (sacca) sacca.push(parola);
    else perLunghezza.set(parola.length, [parola]);
  }
  return { perLunghezza };
};

const distanza = (a: string, b: string, tetto: number): number => {
  // Banda di Levenshtein: se le lunghezze divergono più del tetto, inutile.
  if (Math.abs(a.length - b.length) > tetto) return tetto + 1;
  let precedente = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const riga = [i];
    let minimo = i;
    for (let j = 1; j <= b.length; j += 1) {
      const costo = a[i - 1] === b[j - 1] ? 0 : 1;
      const valore = Math.min(
        precedente[j] + 1,
        riga[j - 1] + 1,
        precedente[j - 1] + costo,
      );
      riga.push(valore);
      if (valore < minimo) minimo = valore;
    }
    // La riga è già tutta oltre il tetto: niente suggerimento da qui.
    if (minimo > tetto) return tetto + 1;
    precedente = riga;
  }
  return precedente[b.length];
};

/** I suggerimenti di una parola: i più vicini nel dizionario, al massimo `max`.
 *  Il tetto di distanza si stringe sulle parole corte (1 errore in 3 lettere
 *  è già un'altra parola). */
export const suggerimenti = (
  parola: string,
  indice: IndiceDizionario,
  max = 5,
): string[] => {
  const p = parola.toLowerCase();
  const tetto = p.length <= 4 ? 1 : 2;
  const candidate: { parola: string; d: number }[] = [];
  for (const lung of [p.length - 1, p.length, p.length + 1, p.length - 2, p.length + 2]) {
    const sacca = indice.perLunghezza.get(lung);
    if (!sacca) continue;
    for (const candidata of sacca) {
      if (candidata === p) continue;
      const d = distanza(p, candidata, tetto);
      if (d <= tetto) candidate.push({ parola: candidata, d });
    }
  }
  candidate.sort((x, y) => x.d - y.d || (x.parola < y.parola ? -1 : 1));
  return candidate.slice(0, max).map((c) => c.parola);
};

/** Sostituisce un token alla sua posizione: è l'unico modo in cui il pannello
 *  tocca il testo, e un pannello che tocca per posizione non sbaglia copia. */
export const sostituisci = (
  testo: string,
  token: TokenParola,
  nuova: string,
): string => testo.slice(0, token.inizio) + nuova + testo.slice(token.fine);

// ── LE PAROLE PERSONALI (localStorage, per browser) ──────────────────────────

export const CHIAVE_PERSONALI = "immaginia.dizionario.personale";

export const leggiParolePersonali = (
  deposito: Pick<Storage, "getItem"> = window.localStorage,
): Set<string> => {
  try {
    const grezzo = deposito.getItem(CHIAVE_PERSONALI) ?? "";
    return new Set(grezzo.split("\n").map((p) => p.trim().toLowerCase()).filter(Boolean));
  } catch {
    // localStorage può rifiutare (anonimo con cookie bloccati): zero personali
    // e il correttore continua con il dizionario comune.
    return new Set();
  }
};

export const aggiungiParolaPersonale = (
  parola: string,
  deposito: Pick<Storage, "getItem" | "setItem"> = window.localStorage,
): void => {
  try {
    const attuali = leggiParolePersonali(deposito);
    attuali.add(parola.trim().toLowerCase());
    deposito.setItem(CHIAVE_PERSONALI, [...attuali].sort().join("\n"));
  } catch {
    // stesso accordo di sopra: senza deposito la parola vale solo per questa
    // sessione del pannello.
  }
};
