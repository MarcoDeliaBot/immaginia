// ─────────────────────────────────────────────────────────────────────────────
// I PERMESSI DELL'HUB — IL PRIMO NUCLEO CONDIVISO (voce 269, tranche 1).
//
// ── LA LEGGE, DETTA UNA VOLTA ──
// Nessuna risorsa dell'Hub nasce condivisibile. I permessi sono CHIUSI alla
// nascita e si accendono SOLO con un gesto esplicito dell'autore — mai da un
// default, mai dal silenzio. Finora l'invariante era scritto tre volte con
// tre grammatiche (i permessi dello stile, la condivisione nulla delle
// raccolte, il ruolo del libro) e zero volte come contratto: questo modulo è
// il contratto.
//
// ── CHE COSA NON È ──
// NON è il motore di collaborazione (quel kernel non si tocca: la sua
// grammatica di ruoli è un'altra cosa e la sua estrazione non è decisa). NON
// cambia il comportamento di chi già adotta il contratto: le costanti sono le
// stesse, il tipo è la stessa forma.
//
// Prova: tests/permessi-hub-269.test.ts.
// ─────────────────────────────────────────────────────────────────────────────

/** I permessi di diffusione di una risorsa dell'Hub. */
export interface PermessiHub {
  /** Altri possono applicare la risorsa sul loro lavoro. */
  condivisibile: boolean;
  /** Altri possono modificarla e ripubblicarla come derivata. */
  remixabile: boolean;
}

/**
 * Lo stato di NASCITA di ogni risorsa dell'Hub: tutto chiuso.
 *
 * ⚠️ Non è un valore comodo: è l'invariante. Chi crea una risorsa dell'Hub
 * parte da qui e accende i permessi con un gesto esplicito — la funzione qui
 * sotto esiste perché il GESTO abbia un nome, non per nascondere il default.
 */
export const PERMESSI_HUB_CHIUSI: PermessiHub = {
  condivisibile: false,
  remixabile: false,
};

/** Il gesto esplicito che accende i permessi: l'autore sceglie, campo per campo. */
export const accendiPermessiHub = (
  patch: Partial<PermessiHub>,
): PermessiHub => ({
  ...PERMESSI_HUB_CHIUSI,
  ...patch,
});
