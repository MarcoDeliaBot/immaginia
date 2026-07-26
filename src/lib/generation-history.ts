// ─────────────────────────────────────────────────────────────────────────────
// CRONOLOGIA DELLE GENERAZIONI (26/7, punto 1 della coda).
//
// La pagina del generatore diceva chiaramente che le immagini non vengono
// salvate da nessuna parte, e resta vero. Ma **la ricetta** — il testo, lo
// stile, le proporzioni — si può conservare, ed è quasi sempre quello che
// serve: si riprova la stessa idea cambiando una parola, o si rigenera perché
// il primo risultato era sfortunato.
//
// Due scelte da spiegare:
//
// · **Non si salvano le immagini.** Un data URL di un'immagine 1024×1024 pesa
//   più di un megabyte: due generazioni riempirebbero lo spazio che il browser
//   concede, e la terza fallirebbe in silenzio portandosi via anche le prime.
//   Si salva la ricetta, che pesa duecento byte e vale di più.
//
// · **Sta nel browser, non nel database.** Nessuno deve poter ricostruire che
//   cosa una persona ha chiesto a un generatore di immagini. Se cancella i dati
//   del sito, la cronologia sparisce — ed è il comportamento giusto.
//
// Modulo puro: entra un elenco, esce un elenco. La lettura e la scrittura del
// browser le fa chi lo usa, così tutto questo si verifica senza un browser.
// ─────────────────────────────────────────────────────────────────────────────

export interface GenerationEntry {
  /** Il testo scritto dalla persona, non quello arricchito con lo stile. */
  prompt: string;
  style: string;
  ratio: string;
  /** Millisecondi. Passato da fuori: così i test non dipendono dall'orologio. */
  at: number;
}

/** La chiave in `localStorage`. Ha un prefisso nostro: lo spazio è condiviso. */
export const HISTORY_KEY = "immaginia.genera.storico";

/**
 * Quante ricette conservare. Dieci è la profondità oltre la quale una
 * cronologia smette di essere un aiuto e diventa un archivio da sfogliare —
 * e per archiviare c'è l'editor, non questa lista.
 */
export const HISTORY_MAX = 10;

/**
 * Aggiunge una ricetta in testa.
 *
 * Se la stessa ricetta esatta c'è già, **non si duplica**: si risale in cima
 * aggiornando l'istante. Chi rigenera tre volte lo stesso testo vuole una lista
 * di idee, non tre righe identiche.
 */
export const addGeneration = (
  history: GenerationEntry[],
  entry: GenerationEntry,
): GenerationEntry[] => {
  const same = (a: GenerationEntry, b: GenerationEntry) =>
    a.prompt.trim() === b.prompt.trim() && a.style === b.style && a.ratio === b.ratio;

  return [entry, ...history.filter((old) => !same(old, entry))].slice(0, HISTORY_MAX);
};

/**
 * Legge ciò che il browser ha conservato, senza fidarsi.
 *
 * Il contenuto di `localStorage` è modificabile a mano da chiunque apra gli
 * strumenti di sviluppo, e sopravvive ai cambi di formato del nostro codice:
 * ogni voce viene ricostruita campo per campo, e quelle che non tornano si
 * scartano invece di far cadere la pagina.
 */
export const parseHistory = (raw: string | null): GenerationEntry[] => {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .flatMap((row) => {
        if (!row || typeof row !== "object") return [];
        const entry = row as Partial<GenerationEntry>;
        const prompt = typeof entry.prompt === "string" ? entry.prompt.trim() : "";
        if (!prompt) return [];
        return [
          {
            prompt: prompt.slice(0, 2_000),
            style: typeof entry.style === "string" ? entry.style : "nessuno",
            ratio: typeof entry.ratio === "string" ? entry.ratio : "quadrato",
            at: Number.isFinite(entry.at) ? Number(entry.at) : 0,
          },
        ];
      })
      .slice(0, HISTORY_MAX);
  } catch {
    return [];
  }
};

/** Da quanto tempo, a parole. Una data completa in una lista è rumore. */
export const timeAgo = (at: number, now: number): string => {
  const minuti = Math.floor(Math.max(0, now - at) / 60_000);
  if (minuti < 1) return "adesso";
  if (minuti < 60) return `${minuti} min`;
  const ore = Math.floor(minuti / 60);
  if (ore < 24) return `${ore} h`;
  const giorni = Math.floor(ore / 24);
  return giorni === 1 ? "ieri" : `${giorni} giorni`;
};
