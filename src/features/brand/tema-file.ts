// ─────────────────────────────────────────────────────────────────────────────
// VOCE 126 — IL FILE DEL TEMA (versione 1) E LA RICONCILIAZIONE OFFLINE.
//
// Il formato è deciso dal PROMPT della voce: JSON con la versione in testa,
// così l'import può invecchiare bene. La lettura è ONESTA o rifiuta: file
// illeggibile, versione sconosciuta o tema vuoto tornano un motivo, mai un
// tema mezzo importato.
//
// La riconciliazione offline replica la regola già scritta in
// `src/lib/tema/conto.ts` per la scelta chiaro/scuro: **vince la modifica
// locale** — se sul dispositivo c'è un tema salvato senza rete, torna online
// e si carica sull'account; se l'account dice la stessa cosa, niente
// scritture a vuoto. È UNO slot solo (il kit attivo): la riconciliazione non
// può duplicare perché non crea righe nuove, riscrive il kit attivo.
// ─────────────────────────────────────────────────────────────────────────────
import { kitVuoto, normalizzaKit, type BrandKit } from "./brand-kit";

export const VERSIONE_FILE_TEMA = 1;

export interface FileTema {
  versione: number;
  esportatoIl: string;
  kit: BrandKit;
}

/**
 * Il SOLO ciò che è tema: nome, colori, font. Il kit dell'account porta anche
 * i contatti (email, telefono, sito) e il riferimento al logo caricato — dati
 * di un utente e di un progetto, che nel FILE non viaggiano (voce 126:
 * «nessun dato personale dentro il file esportato»). Restano nel kit
 * dell'account, che non cambia; il file dice `null` e la lettura li
 * ricostituisce vuoti.
 */
const temaDiKit = (kit: BrandKit): BrandKit => {
  const normalizzato = normalizzaKit(kit);
  return { ...normalizzato, logoUrl: null, email: null, telefono: null, sito: null };
};

/** Il tema in file: versione in testa, kit normalizzato, data di export. */
export const serializzaFileTema = (kit: BrandKit, adesso: Date = new Date()): string =>
  JSON.stringify(
    { versione: VERSIONE_FILE_TEMA, esportatoIl: adesso.toISOString(), kit: temaDiKit(kit) },
    null,
    2,
  );

export type EsitoLetturaFileTema =
  | { ok: true; kit: BrandKit; esportatoIl: string | null }
  | { ok: false; motivo: "formato" | "versione" | "vuoto" };

/** La lettura onesta: rifiuta con il motivo, non restituisce mai mezzi kit. */
export const leggiFileTema = (grezzo: unknown): EsitoLetturaFileTema => {
  if (typeof grezzo !== "object" || grezzo === null) return { ok: false, motivo: "formato" };
  const corpo = grezzo as Record<string, unknown>;
  if (corpo.versione !== VERSIONE_FILE_TEMA) return { ok: false, motivo: "versione" };
  if (typeof corpo.kit !== "object" || corpo.kit === null) return { ok: false, motivo: "formato" };
  const kit = normalizzaKit(corpo.kit);
  if (kitVuoto(kit)) return { ok: false, motivo: "vuoto" };
  const esportatoIl = typeof corpo.esportatoIl === "string" ? corpo.esportatoIl : null;
  return { ok: true, kit, esportatoIl };
};

/** La regola di riconciliazione, pura: vince la modifica locale, mai un doppione. */
export type EsitoRiconciliazioneKit =
  | { tipo: "carica"; kit: BrandKit }
  | { tipo: "niente" };

export const kitIdentici = (a: BrandKit, b: BrandKit): boolean =>
  JSON.stringify(normalizzaKit(a)) === JSON.stringify(normalizzaKit(b));

export const riconciliaKitOffline = (
  offline: BrandKit | null,
  account: BrandKit | null,
): EsitoRiconciliazioneKit => {
  if (offline) {
    return account && kitIdentici(offline, account) ? { tipo: "niente" } : { tipo: "carica", kit: offline };
  }
  return { tipo: "niente" };
};

// ── La coda offline: UNO slot (il kit attivo) su questo dispositivo ─────────
const CHIAVE_CODA = "immaginia.brand.offline";

export const mettiInCodaOffline = (kit: BrandKit, finestra: { localStorage?: Storage } = window): void => {
  try {
    finestra.localStorage?.setItem(
      CHIAVE_CODA,
      JSON.stringify({ versione: VERSIONE_FILE_TEMA, kit: normalizzaKit(kit) }),
    );
  } catch {
    /* niente spazio: la coda è un conforto, non una condizione */
  }
};

export const leggiCodaOffline = (finestra: { localStorage?: Storage } = window): BrandKit | null => {
  try {
    const raw = finestra.localStorage?.getItem(CHIAVE_CODA);
    if (!raw) return null;
    const esito = leggiFileTema(JSON.parse(raw));
    return esito.ok ? esito.kit : null;
  } catch {
    return null;
  }
};

export const svuotaCodaOffline = (finestra: { localStorage?: Storage } = window): void => {
  try {
    finestra.localStorage?.removeItem(CHIAVE_CODA);
  } catch {
    /* nulla da svuotare */
  }
};
