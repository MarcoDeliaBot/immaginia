// ─────────────────────────────────────────────────────────────────────────────
// I RETRY NON CREANO DOPPIONI (voce 81, 7/8) — la decisione, e solo quella.
//
// ── IL PROBLEMA, DETTO COME SUCCEDE ──
// Un assistente chiama `immaginia_create_project`. Il progetto viene creato, ma
// la risposta si perde: rete lenta, timeout della libreria, processo riavviato.
// Il client **rifa' la chiamata** — e' quello che fanno tutte le librerie HTTP,
// non e' un caso limite. Senza memoria di cio' che e' gia' stato servito, nasce
// un secondo progetto identico. Chi guarda la dashboard vede tre copie dello
// stesso lavoro e non sa perche'.
//
// ── PERCHE' LA DECISIONE STA QUI, SEPARATA ──
// Il pezzo che puo' sbagliare non e' la query: e' **cosa fare** quando una
// chiave e' gia' stata vista. Tre casi, e sbagliarne uno costa caro:
//   · mai vista            → si procede, e si prenota
//   · vista, con risultato → si RIPETE la risposta di prima, senza rifare niente
//   · vista, SENZA risultato → qualcuno la sta servendo ADESSO: non si procede
//
// ⚠️ Il terzo caso e' quello che si dimentica, ed e' l'unico che riapre il
// difetto: due chiamate identiche partite nello stesso istante. Se la seconda
// «procedesse perche' non c'e' ancora un risultato», si tornerebbe esattamente
// al punto di partenza — due progetti. Risponde invece «in corso», e il client
// riprova fra un attimo trovando il risultato.
// ─────────────────────────────────────────────────────────────────────────────

/** Che cosa fare con una richiesta che porta una chiave di idempotenza. */
export type DecisioneIdempotenza = "procedi" | "ripeti" | "in-corso";

/** Lo stato di una prenotazione, letto dal database. */
export interface Prenotazione {
  /** `null` = la chiave non e' mai stata vista. */
  esiste: boolean;
  /** La risposta gia' servita, se il lavoro e' finito. */
  risultato?: string | null;
}

/**
 * ⚠️ NON e' `esiste ? "ripeti" : "procedi"`. Vedi il terzo caso in cima.
 */
export const decidi = (p: Prenotazione): DecisioneIdempotenza => {
  if (!p.esiste) return "procedi";
  return p.risultato ? "ripeti" : "in-corso";
};

/** Lunghezza massima accettata per una chiave: sta nella colonna e nei log. */
export const MAX_CHIAVE = 200;

/**
 * Ripulisce la chiave che arriva da fuori, o `null` se non e' utilizzabile.
 *
 * ⚠️ UNA CHIAVE VUOTA NON E' UNA CHIAVE, e trattarla come tale sarebbe il
 * difetto peggiore possibile: due richieste **diverse** che mandano `""`
 * verrebbero prese per la stessa, e la seconda riceverebbe il progetto della
 * prima senza che nessuno abbia creato niente. Meglio nessuna idempotenza che
 * un'idempotenza che confonde due richieste.
 */
export const normalizzaChiave = (grezza: unknown): string | null => {
  if (typeof grezza !== "string") return null;
  const pulita = grezza.trim();
  if (!pulita || pulita.length > MAX_CHIAVE) return null;
  return pulita;
};
