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

/** Il totale **maturato** da una persona. I due programmi si sommano fra loro. */
export const mesiTotali = (invitiPaganti: number, segnalazioniAccettate: number): number =>
  mesiInviti(invitiPaganti) + mesiBeta(segnalazioniAccettate);

/**
 * ── ⚠️ QUELLO CHE HAI MATURATO NON E' QUELLO CHE PUOI SPENDERE (9/8) ────────
 * `mesiTotali` conta i **meriti**, e un merito non si consuma: chi ha portato
 * tre amici li ha portati per sempre. Ma i mesi si spendono, e fino al 9/8
 * nessuno lo scriveva da nessuna parte — il conto ripartiva ogni volta dal
 * totale maturato.
 *
 * **Che cosa succedeva.** Tre mesi maturati diventano un buono da tre mesi alla
 * prima cassa. Chi disdice e riapre un abbonamento sei mesi dopo passa di
 * nuovo da qui, `mesiTotali` risponde ancora tre, e Stripe riceve **un secondo
 * buono da tre mesi**. E cosi' a ogni giro: un abbonamento gratis a tempo
 * indeterminato, senza fare niente di irregolare — solo disdire e riabbonarsi.
 * Il tetto di dodici mesi non lo ferma, perche' e' un tetto sul saldo, non sul
 * totale incassato.
 *
 * ⚠️ **`Math.max(0, …)` non e' prudenza generica**: il saldo puo' diventare
 * negativo per davvero. Un rimborso scrive `annullato` sull'invito e **toglie
 * un mese gia' maturato**, ma il mese speso resta speso — il buono e' stato
 * usato. Chi aveva 3 maturati e 3 spesi, dopo un rimborso ha 2 maturati e 3
 * spesi: il saldo giusto e' zero, non meno uno.
 *
 * ⚠️ **E su un numero che non torna si risponde ZERO, non «tutto».** Questa
 * riga e' scritta al contrario di come viene istintivo: altrove in questo file
 * un valore assurdo viene ignorato — `mesiInviti(-5)` fa 0 — perche' li' lo
 * scarto e' a favore di chi legge. Qui no. `mesiSpesi` che arriva `NaN`
 * vorrebbe dire «non so quanto hai gia' incassato», e ignorarlo rimetterebbe in
 * piedi esattamente il difetto che questa funzione chiude: saldo pieno, secondo
 * buono, abbonamento gratis. Non dare il buono **non brucia niente** — il
 * merito resta scritto nel registro e si applica alla cassa dopo; darlo due
 * volte sono soldi che non tornano indietro. Fra i due sbagli si sceglie quello
 * reversibile. (Oggi `contaSpesi` non puo' produrre un numero simile: risponde
 * 0 anche quando la tabella non c'e'. Questa e' la rete sotto, per il giorno in
 * cui qualcuno chiamera' la funzione da un altro posto.)
 */
export const mesiDisponibili = (
  invitiPaganti: number,
  segnalazioniAccettate: number,
  mesiSpesi: number,
): number => {
  if (!Number.isFinite(mesiSpesi) || mesiSpesi < 0) return 0;
  return Math.max(0, mesiTotali(invitiPaganti, segnalazioniAccettate) - Math.floor(mesiSpesi));
};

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
