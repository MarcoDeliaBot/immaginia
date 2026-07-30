// ─────────────────────────────────────────────────────────────────────────────
// CODICI INVITO E PREMI (30/7 — «porta un amico» + beta tester).
//
// Due programmi, una sola meccanica: qualcuno fa una cosa che vale, e riceve
// **mesi di Pro**. Tenerli separati avrebbe voluto dire due contatori, due
// tabelle e due posti dove sbagliarsi su quanto deve a chi.
//
// ── PERCHÉ MESI E NON SOLDI ──
// Un premio in denaro va dichiarato, tassato e pagato con un bonifico: è
// contabilità vera per pochi euro. Un mese di abbonamento costa a noi ~2,20 € di
// AI e ne vale 7,90 per chi lo riceve — il premio più generoso al costo più
// basso. È la decisione di Marco del 30/7.
//
// ── IL PREMIO SCATTA AL PAGAMENTO, NON ALL'ISCRIZIONE ──
// Premiare le iscrizioni è un invito a creare account finti; premiare gli
// abbonamenti no, perché un abbonamento finto costa più del premio. Questa
// riga è l'intera differenza fra un programma che funziona e una frode.
//
// ── IL TETTO NON È PRUDENZA GENERICA ──
// Senza, un solo canale grosso azzera l'incasso di un anno intero. Dodici mesi
// è generoso e resta un costo che si conosce in anticipo.
// ─────────────────────────────────────────────────────────────────────────────

/** Da dove viene un premio. Serve a spiegarlo a chi lo riceve. */
export type OriginePremio = "invito" | "beta";

export const MESI_PER_INVITO = 1;
export const TETTO_MESI_INVITI = 12;

/**
 * La scala dei beta tester, decisa da Marco il 30/7:
 * 2 segnalazioni accettate → 3 mesi · 5 → 12 mesi.
 *
 * È una scala a **scalini**, non cumulativa: chi arriva a cinque ha dodici
 * mesi in tutto, non quindici. Sommare i due premi renderebbe il secondo
 * scalino un di più invece di un traguardo, e il conto non tornerebbe con
 * quello che è stato promesso.
 */
export const SCALA_BETA: { segnalazioni: number; mesi: number }[] = [
  { segnalazioni: 2, mesi: 3 },
  { segnalazioni: 5, mesi: 12 },
];

/** Quanti mesi spettano per N segnalazioni accettate. */
export const mesiBeta = (accettate: number): number => {
  let mesi = 0;
  for (const s of SCALA_BETA) if (accettate >= s.segnalazioni) mesi = s.mesi;
  return mesi;
};

/** Quante ne mancano al prossimo scalino, e quanto vale. `null` = è al massimo. */
export const prossimoScalino = (
  accettate: number,
): { mancano: number; mesi: number } | null => {
  for (const s of SCALA_BETA) {
    if (accettate < s.segnalazioni) {
      return { mancano: s.segnalazioni - accettate, mesi: s.mesi };
    }
  }
  return null;
};

/**
 * I mesi maturati con gli inviti, col tetto applicato.
 *
 * Si contano gli inviti **che hanno pagato**, non quelli mandati.
 */
export const mesiInviti = (invitiPaganti: number): number =>
  Math.min(TETTO_MESI_INVITI, Math.max(0, Math.floor(invitiPaganti)) * MESI_PER_INVITO);

/** Il totale dovuto a una persona. I due programmi si sommano fra loro. */
export const mesiTotali = (invitiPaganti: number, segnalazioniAccettate: number): number =>
  mesiInviti(invitiPaganti) + mesiBeta(segnalazioniAccettate);

// ═══ IL CODICE ════════════════════════════════════════════════════════════

/**
 * L'alfabeto del codice.
 *
 * Niente `O`, `0`, `I`, `1`, `L`: un codice si detta al telefono e si scrive a
 * mano, e quelle cinque si confondono fra loro. Un codice che non si riesce a
 * ridigitare è un invito che non arriva.
 */
const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const LUNGHEZZA_CODICE = 7;

/**
 * Un codice da una sorgente casuale passata da fuori.
 *
 * `Math.random()` non entra qui: la casualità arriva come byte, così la
 * funzione si può misurare e chi chiama può usare `crypto`.
 */
export const codiceDaByte = (byte: Uint8Array | number[]): string => {
  let out = "";
  for (let i = 0; i < LUNGHEZZA_CODICE; i++) {
    out += ALFABETO[(byte[i] ?? 0) % ALFABETO.length];
  }
  return out;
};

/** Ripulisce un codice scritto a mano: maiuscole, niente spazi né trattini. */
export const normalizzaCodice = (v: unknown): string =>
  typeof v === "string"
    ? v.trim().toUpperCase().replace(/[\s-]/g, "").slice(0, LUNGHEZZA_CODICE)
    : "";

/** `true` se il codice ha la forma giusta. Non dice se esiste. */
export const codiceValido = (v: unknown): boolean => {
  const c = normalizzaCodice(v);
  return c.length === LUNGHEZZA_CODICE && [...c].every((x) => ALFABETO.includes(x));
};

// ═══ CHI PUÒ USARE UN CODICE ══════════════════════════════════════════════

export type EsitoInvito =
  | "ok"
  | "codice-non-valido"
  | "codice-tuo"
  | "gia-usato"
  | "non-nuovo";

/**
 * Si può usare questo codice?
 *
 * Tre rifiuti, e ognuno chiude una porta diversa:
 * · **il tuo**: senza, ci si invita da soli e il programma è una stampante di
 *   mesi gratis;
 * · **già usato**: un codice per persona, o si accumula all'infinito;
 * · **non nuovo**: chi ha già un abbonamento non è un invito, è un cliente che
 *   ci costa un mese.
 */
export const puoUsareCodice = (opts: {
  codice: unknown;
  proprietarioCodice: string | null;
  chiLoUsa: string;
  haGiaUsatoUnCodice: boolean;
  eNuovo: boolean;
}): EsitoInvito => {
  if (!codiceValido(opts.codice) || !opts.proprietarioCodice) return "codice-non-valido";
  if (opts.proprietarioCodice === opts.chiLoUsa) return "codice-tuo";
  if (opts.haGiaUsatoUnCodice) return "gia-usato";
  if (!opts.eNuovo) return "non-nuovo";
  return "ok";
};

/** Il motivo, in italiano, per l'interfaccia. */
export const MOTIVO_INVITO: Record<EsitoInvito, string> = {
  ok: "",
  "codice-non-valido": "Questo codice non esiste. Controlla di averlo scritto bene.",
  "codice-tuo": "Questo è il tuo codice: serve a invitare qualcun altro.",
  "gia-usato": "Hai già usato un codice invito.",
  "non-nuovo": "I codici invito valgono per chi non ha ancora un abbonamento.",
};
