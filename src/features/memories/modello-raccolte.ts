// ─────────────────────────────────────────────────────────────────────────────
// VOCE 150 — MEMORIES: RACCOLTE DI RICORDI PRIVATE PER IMPOSTAZIONE.
//
// Il confine: una raccolta nasce PRIVATA, e nessun ricordo la lascia senza
// un sì esplicito. La condivisione è opt-in e REVOCABILE: revocare chiude
// l'accesso, non lo «nasconde». L'analytics misura CONTEGGI, mai contenuti:
// qui non passa un titolo, un nome o un'id che si possa ricondurre a una
// persona. Questo modulo è PURO: niente database, niente rete — il
// contenitore e le sue regole, perché il rendering dei ricordi in un libro
// bello resta della voce 136 (PhotoBook) e qui non si duplica.
// ─────────────────────────────────────────────────────────────────────────────

/** Un ricordo è un RIFERIMENTO a qualcosa che esiste già: un progetto, un'immagine generata. */
export interface Ricordo {
  readonly id: string;
  readonly titolo: string;
  readonly creatoIl: number;
}

export interface Condivisione {
  readonly token: string;
  readonly apertaIl: number;
}

export interface Raccolta {
  readonly id: string;
  readonly proprietario: string;
  readonly titolo: string;
  readonly elementi: readonly Ricordo[];
  /** La condivisione attiva. Null = chiusa: è lo stato in cui la raccolta NASCE. */
  readonly condivisione: Condivisione | null;
}

export type Ordinamento = "recenti" | "alfabetico" | "ricordo-piu-recente";

let contatoreId = 0;
function nuovoId(prefisso: string): string {
  contatoreId += 1;
  return prefisso + "-" + contatoreId.toString(36).padStart(6, "0");
}

/**
 * Una raccolta NUOVA è privata per costruzione: niente token, niente
 * condivisione, e lo dice il tipo — non un flag da scordarsi.
 */
export function nuovaRaccolta(proprietario: string, titolo: string, ora = 0): Raccolta {
  return {
    id: nuovoId("raccolta"),
    proprietario,
    titolo,
    elementi: [],
    condivisione: null,
  };
}

/**
 * Aggiungere un ricordo è del proprietario: nessun altro può riempire la
 * raccolta di un'altra persona. L'ordine di inserimento è quello che resta.
 */
export function aggiungiRicordo(raccolta: Raccolta, ricordo: Ricordo, chi: string): Raccolta {
  richiediProprietario(raccolta, chi, "aggiungere ricordi");
  if (raccolta.elementi.some((r) => r.id === ricordo.id)) return raccolta;
  return { ...raccolta, elementi: [...raccolta.elementi, ricordo] };
}

export function togliRicordo(raccolta: Raccolta, idRicordo: string, chi: string): Raccolta {
  richiediProprietario(raccolta, chi, "togliere ricordi");
  return { ...raccolta, elementi: raccolta.elementi.filter((r) => r.id !== idRicordo) };
}

function richiediProprietario(raccolta: Raccolta, chi: string, gesto: string): void {
  if (chi !== raccolta.proprietario) {
    throw new Error(`Solo il proprietario può ${gesto}.`);
  }
}

// ── Ordinare e cercare ───────────────────────────────────────────────────────

export function ordina(raccolte: readonly Raccolta[], per: Ordinamento): Raccolta[] {
  const copia = [...raccolte];
  switch (per) {
    case "recenti":
      // la più recente per CREAZIONE del ricordo più nuovo: l'attività vince sull'alfabeto
      return copia.sort((a, b) => {
        const na = a.elementi.reduce((m, r) => Math.max(m, r.creatoIl), 0);
        const nb = b.elementi.reduce((m, r) => Math.max(m, r.creatoIl), 0);
        return nb - na !== 0 ? nb - na : a.titolo.localeCompare(b.titolo);
      });
    case "alfabetico":
      return copia.sort((a, b) => a.titolo.localeCompare(b.titolo));
    case "ricordo-piu-recente":
      return copia.sort((a, b) => {
        const na = a.elementi.reduce((m, r) => Math.max(m, r.creatoIl), 0);
        const nb = b.elementi.reduce((m, r) => Math.max(m, r.creatoIl), 0);
        return nb - na;
      });
  }
}

/**
 * La ricerca guarda titoli delle raccolte e titoli dei ricordi, e non
 * restituisce MAI un ricordo da solo: chi cerca vede le raccolte che ha il
 * diritto di vedere, perché l'accesso si decide altrove (accesso()).
 */
export function cerca(raccolte: readonly Raccolta[], query: string): Raccolta[] {
  const q = query.trim().toLowerCase();
  if (q.length === 0) return [...raccolte];
  return raccolte.filter(
    (r) =>
      r.titolo.toLowerCase().includes(q) ||
      r.elementi.some((e) => e.titolo.toLowerCase().includes(q)),
  );
}

// ── La condivisione: opt-in, revocabile, chiusa per default ─────────────────

/**
 * Aprire la condivisione è un GESTO ESPLICITO del proprietario: nasce il
 * token, e da quel momento chi lo ha può guardare. Rivoca chiude.
 */
export function apriCondivisione(raccolta: Raccolta, chi: string, ora = 0): Raccolta {
  richiediProprietario(raccolta, chi, "aprire la condivisione");
  if (raccolta.condivisione) return raccolta;
  return {
    ...raccolta,
    condivisione: { token: "mem-" + nuovoId("condivisa"), apertaIl: ora },
  };
}

/**
 * Revocare è immediato e definitiva per quel token: il token vecchio muore,
 * e riaprire ne crea uno NUOVO — chi aveva il vecchio link non rientra.
 */
export function revocaCondivisione(raccolta: Raccolta, chi: string): Raccolta {
  richiediProprietario(raccolta, chi, "revocare la condivisione");
  return { ...raccolta, condivisione: null };
}

export type EsitoAccesso = "proprietario" | "ospite" | "negato";

export function accesso(raccolta: Raccolta, chi: string, token?: string): EsitoAccesso {
  if (chi === raccolta.proprietario) return "proprietario";
  if (raccolta.condivisione && token === raccolta.condivisione.token) return "ospite";
  return "negato";
}

// ── L'analytics: conteggi, mai contenuti ─────────────────────────────────────

export interface MisuraAnalytics {
  readonly tipo: string;
  readonly volte: number;
}

/**
 * Dai fatti alle MISURE: conta quanto è successo, senza mai portarsi dietro
 * un titolo, un'id di raccolta o un nome. Chi legge i numeri non può
 * ricostruire nemmeno uno dei ricordi che li hanno prodotti.
 */
export function misura(creature: readonly {
  readonly tipo: string;
  readonly quando: number;
}[]): MisuraAnalytics[] {
  const conteggi = new Map<string, number>();
  for (const fatto of creature) {
    conteggi.set(fatto.tipo, (conteggi.get(fatto.tipo) ?? 0) + 1);
  }
  return [...conteggi.entries()]
    .sort((a, b) => (b[1] - a[1]) !== 0 ? b[1] - a[1] : a[0].localeCompare(b[0]))
    .map(([tipo, volte]) => ({ tipo, volte }));
}
