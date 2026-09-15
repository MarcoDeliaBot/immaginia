// ─────────────────────────────────────────────────────────────────────────────
// L'ELENCO DELLE LINGUE, SEPARATO DAL MOTORE CHE LE CARICA (9/8)
//
// ── PERCHE' ESISTE ──
// Perche' dal 9/8 la lingua non serve piu' solo al browser: la scrive il
// checkout dentro il consenso all'ordine, e la rilegge il webhook per mandare
// la conferma d'ordine nella lingua giusta. Tutti e due sono codice di
// **server**, e `index.ts` e' un modulo del browser — ha uno stato React
// dentro, e importarlo da un webhook tira dentro mezza interfaccia.
//
// Qui non c'e' niente: trentadue codici e una guardia. Il tipo si **deriva**
// dall'elenco invece di essere scritto due volte, cosi' non possono divergere.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Le trentadue lingue dell'interfaccia.
 *
 * Sono tutte europee, ed e' voluto: le 24 lingue ufficiali dell'Unione, le due
 * dello Spazio economico europeo (norvegese, islandese) e sei vicine (russo,
 * bielorusso, ucraino, albanese, basco, catalano).
 */
export const CODICI_LINGUA = [
  "en", "it", "es", "fr", "de", "pt", "nl", "pl",
  "ro", "el", "sv", "cs", "sq", "fi", "ru", "be",
  "uk", "hu", "bg", "ca", "eu", "da",
  "hr", "et", "ga", "lv", "lt", "mt", "sk", "sl", "no", "is",
  // 12/8: le quattro fuori dall'Europa, promesse dalle home dal 25/7
  "ar", "zh", "ja", "ko",
] as const;

export type Lang = (typeof CODICI_LINGUA)[number];

/**
 * Una stringa qualsiasi e' una delle nostre lingue?
 *
 * ⚠️ Serve dove il valore arriva da fuori: dal corpo di una richiesta o da una
 * colonna del database. Una lingua non riconosciuta non deve far esplodere un
 * pagamento — chi chiama ripiega, e il ripiego e' scritto dove ripiega.
 */
export const eLingua = (v: unknown): v is Lang =>
  typeof v === "string" && (CODICI_LINGUA as readonly string[]).includes(v);

