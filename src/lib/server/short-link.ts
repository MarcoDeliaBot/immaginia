// ─────────────────────────────────────────────────────────────────────────────
// I LINK CORTI (voce 221, 25/8: «quando condividiamo il link e' enorme e
// brutto» — 64 caratteri, 36 dei quali UUID).
//
// La strada non passa da nessun servizio esterno: una tabella codice →
// percorso, una rotta che reindirizza, e un alfabeto senza caratteri ambigui
// — niente 0/O e niente 1/l, cosi' un codice si detta al telefono.
//
// ⚠️ SOLO INDIRIZZI NOSTRI. Un abbreviatore generico sul nostro dominio, in
// tre settimane, finisce a servire phishing e il dominio nelle liste nere:
// e' lo stesso difetto della release 54 in forma nuova. La rotta reindirizza
// solo verso percorsi che iniziano coi prefissi di sotto, e chi li crea e'
// autenticato.
// ─────────────────────────────────────────────────────────────────────────────

/** I percorsi che un link corto puo' servire. Tutti nostri, tutti interni. */
export const PERCORSO_CORTO = /^\/(?:d|review|gallery|u)\/[A-Za-z0-9_-]{1,64}$/;

/** L'alfabeto senza ambigui: senza 0/O/1/l/I. 56 simboli, 8 caratteri =
    ~46 bit: collisioni improbabili e dettabili al telefono. */
export const ALFABETO_CORTO =
  "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";

export const generaCodiceCorto = (
  n = 8,
  casuale: () => number = Math.random,
): string => {
  let fuori = "";
  for (let i = 0; i < n; i += 1) {
    fuori += ALFABETO_CORTO[Math.floor(casuale() * ALFABETO_CORTO.length)];
  }
  return fuori;
};

/** Il codice personalizzato (voce 247) copre 3–40 caratteri: la rotta di
    redirect valida con lo stesso range (esteso dal 4–12 dei casuali). */
/** Il codice personalizzato ammette anche il TRATTINO (tuo-link): 3–40
    caratteri, senza trattini alle estremità. L'alfabeto dei codici casuali
    non contiene il trattino, quindi la classe è dedicata. */
/** Il codice personalizzato: 3–40 caratteri di lettere, cifre e trattini
    (niente trattini alle estremità). Lo slug lo SCRIVE l'utente, quindi
    l'ambiguità visiva dei codici casuali non si applica. */
export const CODICE_PERSONALIZZATO =
  /^[A-Za-z0-9](?:[A-Za-z0-9-]{1,38}[A-Za-z0-9])?$/;

/** Parole riservate: pagine nostre e percorsi tecnici. Un codice uguale a una
    di queste creerebbe un link corto che gareggia con il sito stesso. */
export const PAROLE_RISERVATE = new Set([
  "login", "signin", "signup", "sign-up", "sign-in", "register", "admin",
  "api", "dashboard", "account", "editor", "demo", "prezzi", "prezzo",
  "roadmap", "gallery", "video", "musica", "music", "integrations",
  "integrazioni", "acquista", "checkout", "paga", "pagamento", "export",
  "esporta", "stampa", "print", "nuovo", "impostazioni", "settings",
  "rm-sfondo", "rimuovi-sfondo", "converti-video-audio", "market",
  "mercato", "help", "aiuto", "support", "supporto", "termini", "privacy",
  "legal", "beta", "creator", "creators", "community", "u", "d", "review",
  "s", "sfondo", "animati", "collage", "planner",
]);

/** Parole volgari it/en: il filtro e' volutamente corto — cattura i casi
    evidenti, non fa da censore. Chi trova un buco lo segnala e si aggiunge. */
export const PAROLE_VOLGARI = [
  "cazzo", "cazza", "minchia", "merda", "stronzo", "stronza", "puttana", "troia",
  "culo", "frocio", "negro", "fuck", "shit", "bitch", "nigger", "cunt",
];

export type EsitoCodicePersonale =
  | { ok: true; codice: string }
  | { ok: false; motivo: "forma" | "riservata" | "volgare" };

/**
 * Valida il codice personalizzato scelto dall'utente Pro (voce 247).
 *
 * Regole: solo l'alfabeto senza ambigui (un codice si detta al telefono),
 * da 3 a 40 caratteri, niente parole riservate, niente volgarità evidenti.
 * Puro: nessun database, nessuna rete — la prova è diretta.
 */
export const validaCodicePersonalizzato = (
  grezzo: string,
): EsitoCodicePersonale => {
  const codice = grezzo.trim();
  if (codice.length < 3 || codice.length > 40) return { ok: false, motivo: "forma" };
  if (!CODICE_PERSONALIZZATO.test(codice)) return { ok: false, motivo: "forma" };
  const minuscolo = codice.toLowerCase();
  if (PAROLE_RISERVATE.has(minuscolo)) return { ok: false, motivo: "riservata" };
  if (PAROLE_VOLGARI.some((v) => minuscolo.includes(v))) {
    return { ok: false, motivo: "volgare" };
  }
  return { ok: true, codice };
};

/** Il codice che arriva dalla rotta: forma giusta prima di toccare il db. */
export const CODICE_CORTO = /^[A-Za-z0-9-]{3,40}$/;

import { revalidateTag } from "next/cache";

/** Invalida la cache delle destinazioni: la creazione di un codice la chiama,
    cosi' un link appena creato non resta mai fermo su un 404 in cache. */
export const invalidaShortLink = () => revalidateTag("short-link");

// ── VOCE 270: IL CSV DELL'ANALISI CON URL ASSOLUTI ──────────────────────────
// Marco scarica questo file nei suoi report: un percorso nudo lì è una riga da
// ricostruire a mano ogni volta. Le due colonne («link» e «destinazione») sono
// URL interi costruiti sull'origine della richiesta. Puro: preso in prova con
// origini finte, senza toccare la rotta.
export interface RigaAnalisi {
  code: string;
  target: string;
  clicks: number;
  uniche: number;
  createdAt: string;
}

export const csvAnalisi = (righe: RigaAnalisi[], origine: string): string =>
  [
    "codice,link,destinazione,clic,visite_uniche,creato",
    ...righe.map(
      (d) =>
        `${d.code},${origine}/s/${d.code},${origine}${d.target},${d.clicks},${d.uniche},${d.createdAt}`,
    ),
  ].join("\n");
