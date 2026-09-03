// ─────────────────────────────────────────────────────────────────────────────
// L'OSPITE CHE MODIFICA (voce 248, tranche 1 e 2) — le regole pure.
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

/**
 * Il nome della versione automatica di sicurezza (tranche 2): nasce alla PRIMA
 * scrittura di ogni sessione ospite, con `userId` = l'identità dell'ospite.
 * Nessun nome di persona: nel registro permanente resta solo l'id tecnico.
 */
export const NOME_VERSIONE_OSPITE = "Modifica tramite link condiviso";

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

// ── L'INGRESSO: UNA DECISIONE SOLA, PER TUTTE LE PORTE ──────────────────────
// La rotta delle operazioni, quella del progetto e quella del caricamento
// decidono tutte QUI, con gli stessi ingredienti e nello stesso ordine:
// gettone vivo → ruolo `editor` → interruttore della finestra → piano del
// proprietario. Due porte con due regole sarebbero la storia di `haPro()`.

export const ERRORE_LINK_EDITOR_SPENTO = "editor-links-off";
export const ERRORE_PIANO_RICHIESTO = "plan-required";
export const ERRORE_PIANO_NON_LEGGIBILE = "plan-unavailable";

export type IngredientiIngresso = {
  /** Il link risolto e vivo (revoca, scadenza, demo già controllate), o `null`. */
  link: { role: string } | null;
  /** L'interruttore della finestra. */
  accesa: boolean;
  /** Il piano PAGANTE del proprietario: `null` = non leggibile (NON è gratis). */
  piano: "gratis" | "pro" | "ultra" | null;
};

export type EsitoIngresso =
  | { ok: true }
  | { ok: false; stato: 403 | 404 | 503; errore: string };

export const decidiIngressoOspite = ({ link, accesa, piano }: IngredientiIngresso): EsitoIngresso => {
  if (!link) return { ok: false, stato: 404, errore: "expired" };
  if (link.role !== "editor") return { ok: false, stato: 403, errore: "forbidden" };
  if (!accesa) return { ok: false, stato: 403, errore: ERRORE_LINK_EDITOR_SPENTO };
  if (piano === null) return { ok: false, stato: 503, errore: ERRORE_PIANO_NON_LEGGIBILE };
  if (piano === "gratis") return { ok: false, stato: 403, errore: ERRORE_PIANO_RICHIESTO };
  return { ok: true };
};

// ── I CARICAMENTI DELL'OSPITE: SOLO IMMAGINI, E LO DICONO I BYTE ────────────
// Decisione di Marco (abroga l'A5 del disegno): l'ospite carica, nello spazio
// del proprietario, con il tetto per file. QUALI file: solo immagini, lista
// bianca, e il tipo lo dicono i PRIMI BYTE — mai l'estensione del nome né il
// `Content-Type` del client, che li sceglie chi carica.

export type TipoImmagineOspite = "image/png" | "image/jpeg" | "image/webp" | "image/gif";

export const tipoImmagineDaiByte = (b: Uint8Array): TipoImmagineOspite | null => {
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return "image/png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 6 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38 && (b[4] === 0x37 || b[4] === 0x39) && b[5] === 0x61) return "image/gif";
  if (b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
  return null;
};

export const ESTENSIONE_IMMAGINE: Record<TipoImmagineOspite, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};
