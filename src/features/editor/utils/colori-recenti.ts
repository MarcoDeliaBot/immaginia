// ─────────────────────────────────────────────────────────────────────────────
// I COLORI RECENTI DEL SELETTORE (incarico 139, metà «recenti»).
//
// La metà «colori del documento» NON si costruisce qui: esiste già in casa
// con altri nomi (use-editor.ts `getProjectColors` + riga «color.projectColors»
// nel color-picker, chiavi ×36) — misurato, vedi ricevuta 139.
//
// Questo modulo è puro: una lista su localStorage, massimo 8, la più recente
// per prima, mai duplicati, solo esadecimali normalizzati minuscolo a 6 cifre.
// localStorage può mancare (anteprima, navigazione privata, SSR): ogni accesso
// è in try/catch e la lista vuota è un valore legittimo, non un errore.
// ─────────────────────────────────────────────────────────────────────────────

const CHIAVE = "immaginia.colori.recenti";
export const MASSIMO_RECENTI = 8;

/** Solo #rgb e #rrggbb, in minuscolo a 6 cifre. Null se non è un hex. */
export const normalizzaHex = (colore: string): string | null => {
  const v = colore.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(v)) return v;
  if (/^#[0-9a-f]{3}$/.test(v)) {
    return `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`;
  }
  return null;
};

const risorsa = (): Storage | null => {
  try {
    return window.localStorage;
  } catch {
    return null; // SSR / sandbox: niente storage, niente recenti
  }
};

export const leggiRecenti = (): string[] => {
  const storage = risorsa();
  if (!storage) return [];
  try {
    const lista = JSON.parse(storage.getItem(CHIAVE) ?? "[]") as unknown;
    if (!Array.isArray(lista)) return [];
    const buoni: string[] = [];
    for (const c of lista) {
      if (typeof c !== "string") continue;
      const v = normalizzaHex(c);
      if (v && !buoni.includes(v)) buoni.push(v);
    }
    return buoni.slice(0, MASSIMO_RECENTI);
  } catch {
    return []; // json marcio nel storage: si riparte dalla lista vuota
  }
};

/** Mette il colore in testa (senza duplicati), taglia a 8, riscrive lo storage
 *  e torna la lista nuova — così chi chiama può tenerla nello stato. */
export const aggiungiRecente = (colore: string): string[] => {
  const v = normalizzaHex(colore);
  if (!v) return leggiRecenti();
  const lista = [v, ...leggiRecenti().filter((c) => c !== v)].slice(0, MASSIMO_RECENTI);
  const storage = risorsa();
  if (storage) {
    try {
      storage.setItem(CHIAVE, JSON.stringify(lista));
    } catch {
      /* storage pieno o bloccato: la lista vive solo in memoria, niente crash */
    }
  }
  return lista;
};
