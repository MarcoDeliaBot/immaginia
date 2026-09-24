// ─────────────────────────────────────────────────────────────────────────────
// LA CATTURA DELLA PROVENIENZA (voce 89, lettera 443 — ARRESTO: solo cattura).
//
// Chi arriva da un annuncio, un post o un link con utm_* si iscrive e nessuna
// traccia resta. Questo modulo cattura i parametri di campagna alla prima
// visita e li mette in un cookie di prima parte; la REGISTRAZIONE accanto
// all'utente aspetta la colonna (vedi proposta di schema in
// docs/PROPOSTA-443-campagna-schema.md) — l'arresto della lettera.
//
// ── PRIVACY, SCRITTA E NON SOTTINTESA ──
// Il cookie contiene SOLO le quattro valori della campagna, pulite e tagliate.
// Nessun identificativo, nessun timestamp dell'utente, nessun tracciamento fra
// siti: primo partido, stesso sito. Chi lo cancella, perde solo la provincia.
// ─────────────────────────────────────────────────────────────────────────────

export const CHIAVE_COOKIE_CAMPAGNA = "immaginia.campagna";

/** 30 giorni: un ritorno dopo due settimane resta attribuito; un mese no. */
export const GIORNI_COOKIE_CAMPAGNA = 30;

/** Il tetto anti-abuso: 200 caratteri per valore, 800 per il cookie intero. */
export const MASSIMO_VALORE = 200;

const CHIAVI_LETTE = {
  s: "utm_source",
  m: "utm_medium",
  c: "utm_campaign",
  r: "ref",
} as const;

export interface Campagna {
  v: 1;
  s: string | null;
  m: string | null;
  c: string | null;
  r: string | null;
}

/** Pulizia: trim, niente caratteri di controllo, tetto a 200 caratteri. */
export const pulisciValore = (valore: string): string =>
  // Verde vero (lettera 461-bis, punto 3): il filtro sui codici sostituisce la
  // regex dei caratteri di controllo (era la 51ª disattivazione di ESLint, il
  // tetto è 50). Stesso comportamento: tiene il carattere se il suo codice è
  // maggiore di 0x1f e diverso da 0x7f — spazi di controllo e DEL fuori,
  // tutto il resto (compressioni surrogate comprese) passa.
  [...valore]
    .filter((carattere) => {
      const codice = carattere.codePointAt(0) ?? 0;
      return codice > 0x1f && codice !== 0x7f;
    })
    .join("")
    .trim()
    .slice(0, MASSIMO_VALORE);

/**
 * La cattura pura: dai parametri dell'URL ai valori del cookie.
 * Torna `null` se NESSUNO dei quattro parametri è presente — nessun cookie
 * senza campagna, nessun rumore.
 */
export const catturaCampagna = (
  parametri: URLSearchParams,
): Campagna | null => {
  const pulito = (chiave: string): string | null => {
    const valore = pulisciValore(parametri.get(chiave) ?? "");
    return valore ? valore : null;
  };
  const grezzi: Campagna = {
    v: 1,
    s: pulito(CHIAVI_LETTE.s),
    m: pulito(CHIAVI_LETTE.m),
    c: pulito(CHIAVI_LETTE.c),
    r: pulito(CHIAVI_LETTE.r),
  };
  const vuoti = !grezzi.s && !grezzi.m && !grezzi.c && !grezzi.r;
  return vuoti ? null : grezzi;
};

/** Il valore del cookie: JSON stabile (chiavi in ordine fisso), senza bearer. */
export const serializzaCampagna = (campagna: Campagna): string =>
  JSON.stringify(campagna);

/** La rilettura: parse onesto, forma sbagliata → null (mai un tema mezzo letto). */
export const leggiCampagna = (grezzo: string | undefined): Campagna | null => {
  if (!grezzo) return null;
  try {
    const corpo = JSON.parse(grezzo) as Partial<Campagna>;
    if (corpo.v !== 1) return null;
    const s = typeof corpo.s === "string" ? pulisciValore(corpo.s) : null;
    const m = typeof corpo.m === "string" ? pulisciValore(corpo.m) : null;
    const c = typeof corpo.c === "string" ? pulisciValore(corpo.c) : null;
    const r = typeof corpo.r === "string" ? pulisciValore(corpo.r) : null;
    if (!s && !m && !c && !r) return null;
    return { v: 1, s, m, c, r };
  } catch {
    return null;
  }
};

/** Le opzioni del cookie: primo partido, stesso sito, 30 giorni, no identificativi. */
export const opzioniCookieCampagna = () => ({
  path: "/",
  sameSite: "lax" as const,
  maxAge: GIORNI_COOKIE_CAMPAGNA * 24 * 60 * 60,
});

/** L'attributo Set-Cookie completo, pronto per un'intestazione di risposta. */
export const intestazioneCookieCampagna = (campagna: Campagna): string =>
  [
    `${CHIAVE_COOKIE_CAMPAGNA}=${encodeURIComponent(serializzaCampagna(campagna))}`,
    `Path=/`,
    `Max-Age=${GIORNI_COOKIE_CAMPAGNA * 24 * 60 * 60}`,
    `SameSite=Lax`,
  ].join("; ");
