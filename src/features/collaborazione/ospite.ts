// ─────────────────────────────────────────────────────────────────────────────
// L'OSPITE CHE MODIFICA (voce 248, tranche 1) — la regola pura dell'identità.
//
// Nel registro delle operazioni l'ospite si chiama `ospite:<link>:<sessione>`,
// e la stringa la costruisce SOLO il server (il corpo della richiesta non può
// dichiararla: è il cancello «identità alla fonte» della voce 134).
//  · `<link>` è `project_share_link.id`: stabile, non falsificabile (deriva dal
//    gettone verificato), e dice al proprietario QUALE link revocare;
//  · `<sessione>` è un suffisso casuale emesso dal server alla prima richiesta
//    e tenuto in un cookie httpOnly legato al percorso del link: distingue due
//    ospiti sullo stesso link (la chat di gruppo) e tiene sani gli spareggi
//    del nucleo di fusione (stesso autore + stesso clock sarebbero
//    indistinguibili per il LWW).
//
// ⚠️ Il prefisso non collide con gli id utente perché quelli sono UUID di
// `crypto.randomUUID()` (schema.ts:19-21) — ma la colonna è `text`, non `uuid`:
// la non-collisione la tiene il generatore, non lo schema. Chi controlla se un
// autore è un ospite guarda il PREFISSO, mai la forma.
// ─────────────────────────────────────────────────────────────────────────────

export const PREFISSO_OSPITE = "ospite:";

/** Il cookie della sessione ospite. httpOnly, legato al percorso del link. */
export const NOME_COOKIE_OSPITE = "immaginia_ospite";

/**
 * Il link `editor` NON scade (decisione di Marco del 2/9): vive finché il
 * proprietario non lo spegne. La colonna `expiresAt` è NOT NULL e non si
 * migra: questa è la data «oltre ogni orizzonte», con un nome, in un posto.
 */
export const SENZA_SCADENZA_LINK_EDITOR = new Date("2999-12-31T00:00:00.000Z");

/** Il nome visibile scelto dall'ospite: come `guestName` nella revisione. */
export const NOME_OSPITE_MIN = 2;
export const NOME_OSPITE_MAX = 80;

const ALFABETO = "abcdefghijklmnopqrstuvwxyz0123456789";
const LUNGHEZZA_SESSIONE = 12;

/** Un id di sessione corto e casuale. `crypto.getRandomValues` c'è in Node e nel browser. */
export const nuovaSessioneOspite = (): string => {
  const byte = new Uint8Array(LUNGHEZZA_SESSIONE);
  globalThis.crypto.getRandomValues(byte);
  return Array.from(byte, (b) => ALFABETO[b % ALFABETO.length]).join("");
};

/** Una sessione arrivata dal cookie: si accetta solo la forma che emettiamo noi. */
export const sessioneOspiteValida = (valore: string | undefined | null): valore is string =>
  typeof valore === "string" && new RegExp(`^[a-z0-9]{${LUNGHEZZA_SESSIONE}}$`).test(valore);

/** L'autore che finisce nel registro. */
export const identitaOspite = (linkId: string, sessione: string): string =>
  `${PREFISSO_OSPITE}${linkId}:${sessione}`;

/** È un ospite? Si guarda il prefisso, mai la forma dell'id. */
export const eOspite = (autore: string | null | undefined): boolean =>
  typeof autore === "string" && autore.startsWith(PREFISSO_OSPITE);

/** Scompone `ospite:<link>:<sessione>`; `null` se non è un ospite o la forma è storta. */
export const spaccaIdentitaOspite = (autore: string): { linkId: string; sessione: string } | null => {
  if (!eOspite(autore)) return null;
  const resto = autore.slice(PREFISSO_OSPITE.length);
  const taglio = resto.lastIndexOf(":");
  if (taglio <= 0) return null;
  const linkId = resto.slice(0, taglio);
  const sessione = resto.slice(taglio + 1);
  return linkId && sessioneOspiteValida(sessione) ? { linkId, sessione } : null;
};

/** Il nome scelto, ripulito: `null` se non va bene. */
export const nomeOspite = (valore: unknown): string | null => {
  if (typeof valore !== "string") return null;
  const pulito = valore.trim().replace(/\s+/g, " ");
  return pulito.length >= NOME_OSPITE_MIN && pulito.length <= NOME_OSPITE_MAX ? pulito : null;
};

/** Come lo vede il proprietario nella barra delle presenze. */
export const etichettaPresenzaOspite = (nome: string): string => `${nome} (ospite)`;
