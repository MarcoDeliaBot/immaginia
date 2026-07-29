// ─────────────────────────────────────────────────────────────────────────────
// L'AVATAR NON È PIÙ UN DATA URL (30/7 — voce D4 della coda autonoma).
//
// ── IL PROBLEMA, MISURATO ──
// L'immagine del profilo viene ritagliata a 256×256 dal browser e salvata come
// **data URL JPEG dentro la colonna `user.image`**. Un data URL base64 pesa un
// terzo in più dei byte che rappresenta: quel ritaglio sta fra i 15 e i 25 kB,
// e viene **letto a ogni accesso** — la sessione lo porta, il profilo pubblico
// lo porta, la galleria lo porta per ogni autore mostrato.
//
// L'audit del traffico database (`scripts/db-egress-audit.mjs`) lo segna da
// giorni, e la roadmap lo tiene in coda come **D4** con la nota «oggi vivono nel
// database e vengono letti a ogni accesso».
//
// ── IL 22 LUGLIO QUESTO HA GIÀ ROTTO IL SITO ──
// Vale la pena ricordarlo, perché spiega perché non basta «è pesante»:
// l'incidente 494 (`auth.ts`) è nato proprio da qui. L'avatar data URL finiva
// nel token JWT, il token viaggia nei **cookie a ogni richiesta**, e il cookie
// sfondava il limite degli header di Vercel: **tutto il sito** rispondeva
// `494 REQUEST_HEADER_TOO_LARGE` per quell'utente, a ogni login. La toppa fu
// togliere l'immagine dal token. La causa — un'immagine intera dentro un campo
// di testo — è rimasta fino a oggi.
//
// ── LA REGOLA ──
// Da adesso `image` accetta **soltanto un indirizzo**. Il browser carica il
// ritaglio da `/api/upload` (che dal 29/7 rifiuta gli SVG, controlla il peso e
// pretende una sessione) e salva l'indirizzo che quello restituisce.
//
// ── PERCHÉ IL RIFIUTO È UN RIFIUTO, E NON UN RIPIEGO SILENZIOSO ──
// La tentazione era: «se il caricamento non riesce, salva il data URL come
// prima». Sarebbe la scelta peggiore possibile — la funzione sembrerebbe
// funzionare sempre, e il problema tornerebbe **solo** nei casi in cui lo
// storage ha un problema, cioè quando nessuno sta guardando. Meglio un errore
// che si vede.
//
// ── E LE RIGHE CHE CI SONO GIÀ ──
// Continuano a funzionare: chi ha un data URL nel database lo vede ancora, e
// non si cancella niente. Il rifiuto vale in **scrittura**. Le vecchie si
// convertono da sé la prima volta che qualcuno cambia la propria immagine, e
// finché non lo fa nessuno perde niente. Nessuna migrazione di dati: è la
// ragione per cui questa voce si può chiudere in un pomeriggio.
// ─────────────────────────────────────────────────────────────────────────────

/** Perché un valore di `image` è stato rifiutato. Ogni motivo ha la sua frase. */
export type MotivoAvatar = "data-url" | "troppo-lungo" | "schema-non-ammesso";

/**
 * Quanto può essere lungo l'indirizzo di un avatar.
 *
 * Le chiavi che genera `/api/upload` stanno sotto i 90 caratteri; 512 lascia
 * spazio agli avatar di Google e GitHub, che arrivano dall'accesso OAuth e sono
 * URL lunghi ma non enormi. Un limite serve comunque: senza, un campo di testo
 * senza tetto è la porta da cui il problema rientra.
 */
export const MAX_LUNGHEZZA_AVATAR = 512;

/** Gli schemi ammessi: il nostro dominio (relativo) e https. Mai `data:`. */
const SCHEMI_AMMESSI = /^(\/|https:\/\/)/;

export interface EsitoAvatar {
  ok: boolean;
  motivo?: MotivoAvatar;
  /** Quanti caratteri erano: serve a dire «25.000», non «troppo lungo». */
  lunghezza?: number;
}

/**
 * Decide se `valore` può finire in `user.image`.
 *
 * Stringa vuota e `null` sono validi: vogliono dire «togli l'immagine», che è
 * una cosa che si deve poter fare.
 */
export const controllaAvatar = (valore: unknown): EsitoAvatar => {
  if (valore === null || valore === undefined || valore === "") return { ok: true };
  if (typeof valore !== "string") return { ok: false, motivo: "schema-non-ammesso" };
  const testo = valore.trim();
  if (!testo) return { ok: true };

  // Il `data:` si controlla PRIMA della lunghezza: un data URL corto esiste (un
  // GIF trasparente da un pixel) e va rifiutato per quello che è, non per
  // quanto è lungo. Il motivo giusto è quello che dice cosa cambiare.
  if (/^data:/i.test(testo)) {
    return { ok: false, motivo: "data-url", lunghezza: testo.length };
  }
  if (testo.length > MAX_LUNGHEZZA_AVATAR) {
    return { ok: false, motivo: "troppo-lungo", lunghezza: testo.length };
  }
  if (!SCHEMI_AMMESSI.test(testo)) {
    return { ok: false, motivo: "schema-non-ammesso" };
  }
  return { ok: true };
};

/**
 * Il valore da scrivere: `null` per togliere l'immagine, altrimenti l'indirizzo.
 *
 * Separata dal controllo perché sono due domande diverse — «si può?» e «cosa ci
 * metto?» — e la seconda deve normalizzare gli spazi anche quando la prima è
 * già passata.
 */
export const valoreAvatar = (valore: unknown): string | null => {
  if (typeof valore !== "string") return null;
  const testo = valore.trim();
  return testo || null;
};
