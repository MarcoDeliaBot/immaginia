// ─────────────────────────────────────────────────────────────────────────────
// I LIMITI DEI PIANI, GOVERNATI DALL'ADMIN (voce 133, 16/8 — prima tranche).
//
// ── IL PROBLEMA CHE QUESTO FILE APRE ────────────────────────────────────────
// I limiti vivono tutti in `QUOTE` dentro il listino: veri, unici, derivati
// ovunque — ma **cambiare un limite costa un deploy**. Il giorno in cui un
// piano regala troppo o troppo poco, la persona che se ne accorge è Marco, e
// la risposta giusta è un pannello, non una release.
//
// ── LA REGOLA, E IL VERSO IN CUI SBAGLIA ───────────────────────────────────
// Il listino resta la **base**: ciò che la pagina dei prezzi promette e che il
// codice derivano. Qui sopra ci sono le **sovrascritture**: valori per campo,
// per piano, salvati nel registro delle impostazioni con versione, autore e
// istante. Tutto quello che non è un campo noto, o non è un intero positivo,
// **rifiuta il salvataggio per intero** — mai una mezza configurazione.
// Se il registro non si può leggere, si torna al listino: un pannello rotto
// non deve trasformarsi in un limite inventato.
// ─────────────────────────────────────────────────────────────────────────────

import { QUOTE, type Piano } from "@/features/prezzi/listino";
import { readSettings, writeSettings } from "@/lib/server/app-settings";
import { QUOTA_GIORNALIERA } from "@/features/ai/quota";

export const CHIAVE_LIMITI = "limiti.piani.v1";

/**
 * IL BUDGET DI PRODOTTO (lettera 422, decisione di Marco del 18/9): 100 € al
 * mese. Quando il costo stimato del mese raggiunge questa cifra, i NON
 * paganti prendono il ripiego sul motore gratuito; i paganti proseguono
 * sempre. Il numero vive nel documento dei limiti (`CHIAVE_LIMITI`): Marco lo
 * cambia dalla rotta Admin senza deploy, e la memoria breve di `tetto-ai.ts`
 * lo rilegge alla scansione dopo.
 */
export const DEFAULT_BUDGET_MENSILE_EURO = 100;

export interface QuotePiano {
  spazioMB: number;
  brandKit: number;
  canzoniMese: number;
  canzoniBonus: number;
  aiMese: number;
  aiGiorno: number | null;
}

export type SovrascritturaPiano = Partial<QuotePiano>;

export interface LimitiSalvati {
  versione: number;
  aggiornatoIl: string;
  aggiornatoDa: string | null;
  sovrascritture: Partial<Record<Piano, SovrascritturaPiano>>;
  /** Il budget di prodotto del mese, in euro. Assente = il predefinito. */
  budgetMensileEuro?: number;
}

export interface LimitiEffettivi {
  base: Record<Piano, QuotePiano>;
  sovrascritture: Partial<Record<Piano, SovrascritturaPiano>>;
  effettivi: Record<Piano, QuotePiano>;
  versione: number;
  aggiornatoIl: string | null;
  aggiornatoDa: string | null;
  budgetMensileEuro: number;
}

const CAMPI: (keyof QuotePiano)[] = [
  "spazioMB",
  "brandKit",
  "canzoniMese",
  "canzoniBonus",
  "aiMese",
  "aiGiorno",
];
const PIANI: Piano[] = ["gratis", "pro", "ultra"];

const interoPositivo = (n: unknown): n is number =>
  typeof n === "number" && Number.isInteger(n) && n > 0;

/**
 * Valida una sovrascrittura: campi noti e interi positivi, niente di più.
 * Un campo sconosciuto o un valore storto rifiuta **tutta** la richiesta:
 * una configurazione a metà è peggio di nessuna, perché chi l'ha scritta
 * crede di averla scritta tutta.
 */
export const validaSovrascrittura = (
  grezzo: unknown,
): { ok: true; valore: SovrascritturaPiano } | { ok: false; motivo: string } => {
  if (!grezzo || typeof grezzo !== "object" || Array.isArray(grezzo)) {
    return { ok: false, motivo: "la sovrascrittura deve essere un oggetto" };
  }
  const ingresso = grezzo as Record<string, unknown>;
  const uscite: Record<string, number> = {};
  for (const [campo, valore] of Object.entries(ingresso)) {
    if (!(CAMPI as string[]).includes(campo)) {
      return { ok: false, motivo: `campo sconosciuto: ${campo}` };
    }
    if (valore === undefined || valore === null) continue; // campo tolto
    if (!interoPositivo(valore)) {
      return { ok: false, motivo: `${campo} deve essere un intero positivo` };
    }
    uscite[campo] = valore;
  }
  return { ok: true, valore: uscite as SovrascritturaPiano };
};

/** Valida l'intera mappa piano → sovrascrittura. Stessa regola: tutto o niente. */
export const validaSovrascritture = (
  grezzo: unknown,
): { ok: true; valore: LimitiSalvati["sovrascritture"] } | { ok: false; motivo: string } => {
  if (!grezzo || typeof grezzo !== "object" || Array.isArray(grezzo)) {
    return { ok: false, motivo: "le sovrascritture devono essere un oggetto per piano" };
  }
  const uscite: Partial<Record<Piano, SovrascritturaPiano>> = {};
  for (const [piano, valori] of Object.entries(grezzo as Record<string, unknown>)) {
    if (!(PIANI as string[]).includes(piano)) {
      return { ok: false, motivo: `piano sconosciuto: ${piano}` };
    }
    if (valori === undefined || valori === null) continue;
    const esito = validaSovrascrittura(valori);
    if (!esito.ok) return esito;
    if (Object.keys(esito.valore).length > 0) {
      uscite[piano as Piano] = esito.valore;
    }
  }
  return { ok: true, valore: uscite };
};

/** La base del listino, copiata: non si restituisce mai l'originale per riferimento. */
export const baseDelListino = (): Record<Piano, QuotePiano> => ({
  gratis: { ...QUOTE.gratis, aiGiorno: QUOTA_GIORNALIERA.gratis ?? null },
  pro: { ...QUOTE.pro, aiGiorno: QUOTA_GIORNALIERA.pro ?? null },
  ultra: { ...QUOTE.ultra, aiGiorno: QUOTA_GIORNALIERA.ultra ?? null },
});

/** I limiti che contano adesso: il listino sotto, le sovrascritture sopra. */
/**
 * I limiti EFFETTIVI di un piano, come chi li consuma li deve leggere (voce
 * 133, tranche due): listino più l'eventuale sovrascrittura del pannello.
 * Mai lancia: se il registro non si legge, vale il listino — un guasto del
 * pannello non diventa quote azzerate. Un piano sconosciuto ricade sul
 * gratis, mai sul massimo: la stessa regola di `spazioDelPiano`.
 */
export const limitiEffettiviDi = async (piano: string): Promise<QuotePiano> => {
  const salvati = await leggiLimiti().catch(() => null);
  if (!salvati) return baseDelListino()[piano as Piano] ?? baseDelListino().gratis;
  return limitiEffettivi(salvati.sovrascritture)[piano as Piano] ?? baseDelListino().gratis;
};

export const limitiEffettivi = (
  sovrascritture: LimitiSalvati["sovrascritture"],
): Record<Piano, QuotePiano> => {
  const base = baseDelListino();
  for (const piano of PIANI) {
    const sopra = sovrascritture[piano];
    if (sopra) Object.assign(base[piano], sopra);
  }
  return base;
};

const daImpostazioni = (raw: string | undefined): LimitiSalvati | null => {
  if (!raw) return null;
  try {
    const valore = JSON.parse(raw) as Partial<LimitiSalvati>;
    if (
      typeof valore.versione !== "number" ||
      !Number.isInteger(valore.versione) ||
      valore.versione < 1 ||
      typeof valore.aggiornatoIl !== "string" ||
      typeof valore.sovrascritture !== "object" ||
      valore.sovrascritture === null
    ) {
      return null;
    }
    // Quello che sta nel registro è già passato dalla validazione in
    // scrittura; rileggere qui serve solo a non credere a un JSON rotto.
    const riesame = validaSovrascritture(valore.sovrascritture);
    if (!riesame.ok) return null;
    // Il budget malformato non butta via il documento: ricade sul predefinito.
    const budget =
      typeof valore.budgetMensileEuro === "number" &&
      Number.isFinite(valore.budgetMensileEuro) &&
      valore.budgetMensileEuro > 0
        ? valore.budgetMensileEuro
        : undefined;
    return {
      versione: valore.versione,
      aggiornatoIl: valore.aggiornatoIl,
      aggiornatoDa: typeof valore.aggiornatoDa === "string" ? valore.aggiornatoDa : null,
      sovrascritture: riesame.valore,
      budgetMensileEuro: budget,
    };
  } catch {
    return null;
  }
};

/** Lo stato completo per il pannello: base, sovrascritture ed effettivi. */
export const leggiLimiti = async (): Promise<LimitiEffettivi> => {
  const lettura = await readSettings([CHIAVE_LIMITI]);
  const salvati =
    lettura.stato === "ok" ? daImpostazioni(lettura.values[CHIAVE_LIMITI]) : null;
  const sovrascritture = salvati?.sovrascritture ?? {};
  return {
    base: baseDelListino(),
    sovrascritture,
    effettivi: limitiEffettivi(sovrascritture),
    versione: salvati?.versione ?? 0,
    aggiornatoIl: salvati?.aggiornatoIl ?? null,
    aggiornatoDa: salvati?.aggiornatoDa ?? null,
    budgetMensileEuro: salvati?.budgetMensileEuro ?? DEFAULT_BUDGET_MENSILE_EURO,
  };
};

/** Il limite di UN campo per UN piano, come lo applica il server. */
export const limiteDi = async <K extends keyof QuotePiano>(
  piano: Piano,
  campo: K,
): Promise<QuotePiano[K]> => {
  try {
    const stato = await leggiLimiti();
    return stato.effettivi[piano][campo];
  } catch {
    // Il registro illeggibile non inventa limiti: vale il listino.
    return baseDelListino()[piano][campo];
  }
};

export const salvaLimiti = async (
  sovrascritture: unknown,
  aggiornatoDa: string | null,
  budgetMensileEuro?: number,
): Promise<{ ok: true; versione: number } | { ok: false; errore: string }> => {
  const esitoSovra = validaSovrascritture(sovrascritture);
  if (!esitoSovra.ok) return { ok: false, errore: esitoSovra.motivo };
  // Il budget: se arriva, deve essere un numero finito e positivo (un euro di
  // budget non esiste: o è serio o non si tocca). Assente = si conserva quello
  // che c'era; il documento vive anche senza (vale il predefinito).
  let budget = budgetMensileEuro;
  if (budget !== undefined && (!Number.isFinite(budget) || budget <= 0)) {
    return { ok: false, errore: "budgetMensileEuro deve essere un numero positivo" };
  }
  const lettura = await readSettings([CHIAVE_LIMITI]);
  const precedenti =
    lettura.stato === "ok" ? daImpostazioni(lettura.values[CHIAVE_LIMITI]) : null;
  const budgetFinale =
    budget ?? precedenti?.budgetMensileEuro ?? DEFAULT_BUDGET_MENSILE_EURO;
  const salvati: LimitiSalvati = {
    versione: (precedenti?.versione ?? 0) + 1,
    aggiornatoIl: new Date().toISOString(),
    aggiornatoDa,
    sovrascritture: esitoSovra.valore,
    budgetMensileEuro: budgetFinale,
  };
  const scritto = await writeSettings(
    { [CHIAVE_LIMITI]: JSON.stringify(salvati) },
    aggiornatoDa,
  );
  return scritto ? { ok: true, versione: salvati.versione } : { ok: false, errore: "Il salvataggio non è riuscito." };
};

/** Ripristino: si torna al listino, con una riga d'audit. */
export const azzeraLimiti = async (
  aggiornatoDa: string | null,
): Promise<boolean> => writeSettings({ [CHIAVE_LIMITI]: "" }, aggiornatoDa);
