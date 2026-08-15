// ─────────────────────────────────────────────────────────────────────────────
// CONTATTO — gli attrezzi del browser (voce 36).
//
// Le rotte di `/api/contatti` sono state aggiunte con statement singoli, quindi
// NON entrano nel tipo RPC del client Hono: si chiamano con `fetch` grezzo. È
// la regola scritta in CLAUDE.md, e vale anche qui.
//
// ⚠️ Ogni funzione **propaga lo stato HTTP** nell'errore. Serve: chi chiama deve
// poter distinguere «non sei entrato» (401 → porta al login) da «questa persona
// non riceve richieste» (403 → messaggio, niente login) da «hai finito i
// tentativi per oggi» (429 → dillo con il tempo d'attesa). Un `catch` che
// perde il numero costringe l'interfaccia a dire una frase sola per tutto.
// ─────────────────────────────────────────────────────────────────────────────
import type {
  MotivoContatto,
  MotivoPubblico,
  StatoContatto,
} from "@/lib/contatti";

/**
 * Da codice del server a chiave di testo.
 *
 * ⚠️ Sta QUI, e non nel modulo delle regole, per due motivi che coincidono. Il
 * primo e' architettonico: che parole si leggano non e' una decisione del
 * server, che deve dire cosa e' successo. Il secondo e' misurato: i nomi delle
 * chiavi dentro un modulo condiviso facevano scattare il cancello dei pezzi di
 * dizionario, e aveva ragione — quel modulo lo importa anche codice che non
 * registra nessun dizionario, quindi quelle chiavi non erano garantite.
 *
 * Il collasso dei tre rifiuti in uno solo e' gia' avvenuto sul server: qui
 * arriva `chiusi` e basta.
 */
const CHIAVI_ERRORE: Record<MotivoPubblico, string> = {
  chiusi: "contatti.errore.chiusi",
  "se-stesso": "contatti.errore.seStesso",
  "gia-in-attesa": "contatti.errore.giaInAttesa",
  "gia-in-contatto": "contatti.errore.giaInContatto",
  rifiutata: "contatti.errore.rifiutata",
  duplicato: "contatti.errore.duplicato",
  limite: "contatti.errore.limite",
  corto: "contatti.errore.corto",
  lungo: "contatti.errore.lungo",
  collegamenti: "contatti.errore.collegamenti",
  motivo: "contatti.errore.motivo",
  // ⚠️ Riusa la frase generica invece di averne una sua, e non è pigrizia: a
  // chi scrive non serve sapere che cosa si è rotto, gli serve sapere che non
  // è partita e che può riprovare. Una chiave nuova avrebbe voluto dire
  // trentasei dizionari toccati per dire quello che «La richiesta non è
  // partita. Riprova.» dice già.
  "non-disponibile": "contatti.errore.generico",
};

/** La chiave di testo per un rifiuto, o quella generica se il codice e' ignoto. */
export const chiaveDiErrore = (codice: string | undefined): string =>
  (codice && CHIAVI_ERRORE[codice as MotivoPubblico]) ||
  "contatti.errore.generico";

export interface RichiestaContatto {
  id: string;
  motivo: string;
  messaggio: string;
  stato: StatoContatto;
  letta: boolean;
  createdAt: string | null;
  verso: "ricevuta" | "inviata";
  persona: { handle: string | null; name: string | null; image: string | null };
}

export interface ErroreContatto extends Error {
  status: number;
  /** La chiave di testo, scelta QUI dal codice che il server ha mandato. */
  testo?: string;
  retryAfter?: number;
}

const errore = (
  status: number,
  corpo: { error?: string; retryAfter?: number } | null,
): ErroreContatto => {
  const e = new Error(`contatti:${status}`) as ErroreContatto;
  e.status = status;
  if (status !== 401) e.testo = chiaveDiErrore(corpo?.error);
  if (corpo?.retryAfter) e.retryAfter = corpo.retryAfter;
  return e;
};

const corpoDi = async (risposta: Response) => {
  try {
    return (await risposta.json()) as { error?: string; retryAfter?: number };
  } catch {
    return null;
  }
};

/** Apre una richiesta verso un @handle. Lancia un `ErroreContatto` se non va. */
export const inviaRichiesta = async (input: {
  handle: string;
  motivo: MotivoContatto;
  messaggio: string;
}): Promise<{ id: string }> => {
  const risposta = await fetch("/api/contatti", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!risposta.ok) throw errore(risposta.status, await corpoDi(risposta));
  const dati = await risposta.json();
  return { id: String(dati?.id ?? "") };
};

/** Le mie richieste. Resiliente: da sloggato o con l'API giù, due elenchi vuoti. */
export const leggiRichieste = async (): Promise<{
  ricevute: RichiestaContatto[];
  inviate: RichiestaContatto[];
  serveAccesso: boolean;
}> => {
  try {
    const risposta = await fetch("/api/contatti");
    if (risposta.status === 401) {
      return { ricevute: [], inviate: [], serveAccesso: true };
    }
    if (!risposta.ok) return { ricevute: [], inviate: [], serveAccesso: false };
    const dati = await risposta.json();
    return {
      ricevute: Array.isArray(dati?.ricevute) ? dati.ricevute : [],
      inviate: Array.isArray(dati?.inviate) ? dati.inviate : [],
      serveAccesso: false,
    };
  } catch {
    return { ricevute: [], inviate: [], serveAccesso: false };
  }
};

/** Accetta, rifiuta o ritira. Torna `false` senza lanciare se non è andata. */
export const agisci = async (
  id: string,
  azione: "accetta" | "rifiuta" | "ritira",
): Promise<boolean> => {
  try {
    const risposta = await fetch(
      `/api/contatti/${encodeURIComponent(id)}/${azione}`,
      { method: "POST" },
    );
    return risposta.ok;
  } catch {
    return false;
  }
};

/** Segnala la richiesta ricevuta (che così viene anche rifiutata). */
export const segnalaRichiesta = async (
  id: string,
  reason: string,
  details?: string,
): Promise<boolean> => {
  try {
    const risposta = await fetch(
      `/api/contatti/${encodeURIComponent(id)}/segnala`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, details }),
      },
    );
    return risposta.ok;
  } catch {
    return false;
  }
};

/** Spegne il pallino delle richieste da guardare. Mai bloccante. */
export const segnaLette = async (): Promise<void> => {
  try {
    await fetch("/api/contatti/lette", { method: "POST" });
  } catch {
    /* il pallino non vale un errore */
  }
};

/** Quante richieste da guardare. Zero per chi non è entrato. */
export const contaDaLeggere = async (): Promise<number> => {
  try {
    const risposta = await fetch("/api/contatti/conteggio");
    if (!risposta.ok) return 0;
    const dati = await risposta.json();
    return Number(dati?.daLeggere ?? 0);
  } catch {
    return 0;
  }
};
