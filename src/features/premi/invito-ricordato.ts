// ─────────────────────────────────────────────────────────────────────────────
// IL CODICE INVITO SI RICORDA (30/7 — punto 3).
//
// ── IL PROBLEMA CHE RISOLVE ──
// Chi arriva da `/sign-up?invito=ABCDEFG` **non ha ancora un account**: non
// c'è nessuno a cui attribuire il codice. Fra il clic sul link e il momento in
// cui esiste un utente passano un'iscrizione, magari un giro su Google, e una
// conferma via email. Senza un posto dove tenerlo, il codice si perde per
// strada — e il programma «porta un amico» funziona solo per chi si iscrive
// nello stesso istante, cioè quasi nessuno.
//
// ── PERCHÉ `localStorage` E NON UN COOKIE ──
// Un cookie viaggia con **ogni** richiesta al server, comprese quelle di
// un'immagine: sono byte pagati per un dato che serve una volta sola. E un
// cookie mandato al server è un dato che entra nei log; questo resta sul
// computer di chi l'ha ricevuto finché non serve.
//
// ── LA SCADENZA ──
// Un codice trovato in un browser sei mesi dopo non è un invito: è un residuo.
// Attribuire un premio per un clic dimenticato mezzo anno prima è esattamente
// il tipo di regalo che nessuno ha deciso di fare.
// ─────────────────────────────────────────────────────────────────────────────
import { codiceValido, normalizzaCodice } from "./premi";

export const CHIAVE_INVITO = "immaginia.invito";
/** Trenta giorni: oltre, un clic non è più un invito. */
export const VALIDITA_INVITO_MS = 30 * 24 * 60 * 60 * 1000;

export interface InvitoRicordato {
  codice: string;
  quando: number;
}

/**
 * Il codice da ricordare, letto da una query string.
 *
 * Torna `null` se non c'è o se non ha la forma giusta: scrivere spazzatura
 * nello `storage` vorrebbe dire riprovarla a ogni caricamento della pagina.
 */
export const invitoDaQuery = (query: string): string | null => {
  const params = new URLSearchParams(query.startsWith("?") ? query.slice(1) : query);
  const grezzo = params.get("invito") ?? params.get("ref");
  const codice = normalizzaCodice(grezzo);
  return codiceValido(codice) ? codice : null;
};

/** Quello che va scritto nello storage. `adesso` arriva da fuori (#418). */
export const daRicordare = (codice: string, adesso: number): string =>
  JSON.stringify({ codice, quando: adesso } satisfies InvitoRicordato);

/**
 * Il codice ancora valido, o `null`.
 *
 * Tutto ciò che non si riconosce torna `null` senza lanciare: qui dentro
 * arriva una stringa scritta da una versione precedente, o modificata a mano,
 * e un'eccezione romperebbe la pagina che la sta leggendo.
 */
export const invitoValido = (grezzo: unknown, adesso: number): string | null => {
  if (typeof grezzo !== "string" || !grezzo) return null;
  try {
    const letto = JSON.parse(grezzo) as Partial<InvitoRicordato>;
    if (!codiceValido(letto?.codice)) return null;
    const quando = Number(letto?.quando);
    if (!Number.isFinite(quando)) return null;
    if (adesso - quando > VALIDITA_INVITO_MS) return null;
    // Il futuro non è un errore da rifiutare: un orologio spostato all'indietro
    // renderebbe il codice eternamente valido, ma rifiutarlo punirebbe chi ha
    // solo il fuso sbagliato. Si accetta, la scadenza vale comunque da lì.
    return normalizzaCodice(letto.codice);
  } catch {
    return null;
  }
};
