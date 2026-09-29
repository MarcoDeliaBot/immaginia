// ─────────────────────────────────────────────────────────────────────────────
// IL BLOCCO QUOTA UNICO (voce 162 tranche 2, lettera 259).
//
// Fino a oggi il blocco della quota era copiato in 8 rotte. Nessuna copia
// conosceva il tetto del giorno, e il 429 del mese non diceva quando si
// sblocca. Qui c'è una sola funzione che: interruttore → mese → giorno,
// stessi header, stesso 429 — chiamata dalle 9 rotte.
// ─────────────────────────────────────────────────────────────────────────────
import type { Context } from "hono";
import type { Piano } from "@/features/prezzi/listino";
import {
  FRENO_ZERO_CREDITI_GIORNO,
  prossimoSbloccoGiorno,
  prossimoSbloccoMese,
  statoQuota,
  statoQuotaGiorno,
} from "@/features/ai/quota";
import type { OperazioneAi } from "@/features/ai/quota";
import { CREDITI_PER_OPERAZIONE } from "@/features/ai/tetto";

// ⚠️ Il tipo del risultato NON si annota: `Response | null` cancellerebbe i
// tipi letterali del corpo 429 (error, finestra, sbloccaAlle) e, attraverso
// l'inferenza di Hono sulle rotte, il clientRPC del browser leggerebbe
// `response.json()` come unknown. Lasciare inferire la risposta è quello che
// faceva `ai.ts` prima della fusione del blocco.

/** Quello che serve al blocco per decidere: piano, mese, oggi, override. */
export interface LetturaQuota {
  piano: Piano;
  usate: number;
  usateOggi: number;
  override?: number;
  /** Il tetto del giorno dell'admin (269): assente = costante del piano. */
  tettoGiorno?: number | null;
}

/** Una lettura che può non avere il giorno (le rotte fal prima della tranche 2). */
export type LetturaQuotaParziale = (
  userId: string,
) => Promise<{ piano: Piano; usate: number; override?: number; usateOggi?: number }>;

/** Le dipendenze, tutte iniettabili per le prove (rito della 125). */
export interface DipendenzeBloccoQuota {
  /** Legge piano, usate, usate oggi e l'override per una persona. */
  lettura: (userId: string) => Promise<LetturaQuota>;
  /** Il conto puro (mese): stesso `statoQuota` di sempre. */
  conto: (usate: number, piano: Piano, override?: number) => { esaurita: boolean; usate: number; quota: number; restanti: number };
  /** Il conto puro (giorno): `statoQuotaGiorno`. Il terzo argomento è il
   * tetto del giorno dell'admin (voce 161 t2, lettera 269): undefined =
   * costante del piano, null = nessun tetto, numero = quello. */
  contoGiorno: (usate: number, piano: Piano, tettoOverride?: number | null) => { esaurita: boolean; usate: number; quota: number; restanti: number };
  /** L'interruttore AI: acceso/spento. */
  interruttore: () => Promise<{ acceso: boolean; motivo?: string }>;
  /** Chi chiama (per estrarre l'userId dal context). */
  userOf: (c: Context) => string | null;
  /** Quante chiamate di UNA operazione a zero crediti ha fatto oggi (lettera
   * 421: il freno 500/giorno). Conta CHIAMATE, non crediti. */
  conteggioZeroCreditiOggi?: (userId: string, operazione: OperazioneAi) => Promise<number>;
}

// ── LE DIPENDENZE REALI ── le stesse letture di `ai.ts`, importi dinamici per
// non tirare il database dove non serve (le rotte fal girano anche in build).
const interruttoreDiDefault = async (): Promise<{ acceso: boolean; motivo?: string }> => {
  const { statoAiOra } = await import("@/lib/server/interruttore-ai");
  return statoAiOra();
};

const conteggioZeroCreditiDiDefault = async (
  userId: string,
  operazione: OperazioneAi,
): Promise<number> => {
  const { consumoDelGiornoPer } = await import("@/lib/server/consumo-ai");
  return consumoDelGiornoPer(userId, operazione);
};

const userOfDiDefault = (c: Context): string | null => {
  const id = c.get("authUser")?.token?.id;
  return typeof id === "string" ? id : null;
};

export const letturaQuota = async (userId: string): Promise<LetturaQuota> => {
  const { pianoPerLeQuote } = await import("@/lib/server/abbonamento");
  const { consumoDelMese, consumoDelGiorno } = await import("@/lib/server/consumo-ai");
  const [piano, usate] = await Promise.all([
    pianoPerLeQuote(userId),
    consumoDelMese(userId),
  ]);
  // VOCE 161 (lettera 218): il tetto lo legge il LETTORE UNICO — base #133
  // più le righe per persona (regali del superuser, freno dell'admin).
  const { tettoAiDi, tettoAiGiornoDi } = await import("@/lib/server/quota-persona");
  const override = await tettoAiDi(userId, piano);
  const usateOggi = await consumoDelGiorno(userId);
  // Voce 161 t2 (lettera 269): anche il tetto del GIORNO lo decide l'admin
  // (null = nessun tetto, come Ultra). Mai un tetto inventato: il lettore
  // ricade da solo alla costante se il database tace.
  const tettoGiorno = await tettoAiGiornoDi(userId, piano);
  return { piano, usate, usateOggi, override, tettoGiorno };
};

/**
 * Una lettura «parziale» — la forma iniettata nelle rotte fal prima di oggi,
 * senza `usateOggi` — diventa completa. Il giorno si legge qui, con il verso
 * scritto in `ai.ts`: se il conto del giorno non si può fare vale zero, non
 * un blocco.
 */
export const conUsateOggi = (
  lettura: LetturaQuotaParziale,
): ((userId: string) => Promise<LetturaQuota>) => {
  return async (userId: string) => {
    const letta = await lettura(userId);
    if (typeof letta.usateOggi === "number") return letta as LetturaQuota;
    try {
      const { consumoDelGiorno } = await import("@/lib/server/consumo-ai");
      return { ...letta, usateOggi: await consumoDelGiorno(userId) };
    } catch {
      return { ...letta, usateOggi: 0 };
    }
  };
};

/** Il blocco: interruttore → mese → giorno. `null` = passa. */
export const bloccoQuota = async (
  c: Context,
  operazione: OperazioneAi,
  deps: Partial<DipendenzeBloccoQuota> = {},
) => {
  const d = {
    interruttore: deps.interruttore ?? interruttoreDiDefault,
    userOf: deps.userOf ?? userOfDiDefault,
    lettura: deps.lettura ?? letturaQuota,
    conto: deps.conto ?? statoQuota,
    contoGiorno: deps.contoGiorno ?? statoQuotaGiorno,
    conteggioZeroCreditiOggi:
      deps.conteggioZeroCreditiOggi ?? conteggioZeroCreditiDiDefault,
  };
  // La LETTERA 421 fa distinguere le operazioni al blocco: quelle a zero
  // crediti (peso 0) prendono il freno del giorno (500 chiamate), quelle che
  // consumano pesano in crediti nelle letture (mese e giorno).
  // ── PRIMA L'INTERRUTTORE ──
  try {
    const stato = await d.interruttore();
    if (!stato.acceso) {
      return c.json({ data: null, error: "ai-spenta", motivo: stato.motivo }, 503);
    }
  } catch {
    /* se non si riesce a leggere l'interruttore, l'AI resta accesa */
  }

  const userId = d.userOf(c);
  if (!userId) return null;

  try {
    const { piano, usate, usateOggi, override, tettoGiorno } = await d.lettura(userId);

    // ── IL TETTO DEL MESE ──
    const esitoMese = d.conto(usate, piano, override);
    c.header("X-Quota-AI-Restanti", String(esitoMese.restanti));
    if (esitoMese.esaurita) {
      return c.json(
        {
          data: null,
          error: "quota-ai",
          usate: esitoMese.usate,
          quota: esitoMese.quota,
          piano,
          finestra: "mese",
          sbloccaAlle: prossimoSbloccoMese(new Date()).toISOString(),
        },
        429,
      );
    }

    // ── IL TETTO DEL GIORNO (voce 162: 5 gratis, 25 Pro, Ultra senza tetto) ──
    const esitoGiorno = d.contoGiorno(usateOggi, piano, tettoGiorno);
    if (esitoGiorno.esaurita) {
      c.header("X-Quota-AI-Restanti-Oggi", String(esitoGiorno.restanti ?? 0));
      return c.json(
        {
          data: null,
          error: "quota-ai-giorno",
          usate: esitoGiorno.usate,
          quota: esitoGiorno.quota,
          piano,
          finestra: "giorno",
          sbloccaAlle: prossimoSbloccoGiorno(new Date()).toISOString(),
        },
        429,
      );
    }

    // ── IL FRENO DELLE OPERAZIONI A ZERO CREDITI (lettera 421, Marco 18/9) ──
    // trascrivi-audio, traduzione-immagine e canvas-ai valgono 0 crediti ma
    // NON sono illimitate: 500 chiamate al giorno per persona (conteggio
    // piatto, contano uguali proprio perché non pesano). Oltre: lo stesso
    // muro del giorno, stessa chiave `ai.muro.giorno`.
    if ((CREDITI_PER_OPERAZIONE[operazione] ?? 0) === 0) {
      const fatte = await d.conteggioZeroCreditiOggi(userId, operazione);
      if (fatte >= FRENO_ZERO_CREDITI_GIORNO) {
        return c.json(
          {
            data: null,
            error: "quota-ai-giorno",
            usate: fatte,
            quota: FRENO_ZERO_CREDITI_GIORNO,
            piano,
            finestra: "giorno",
            sbloccaAlle: prossimoSbloccoGiorno(new Date()).toISOString(),
          },
          429,
        );
      }
    }

    return null;
  } catch {
    // Quota non leggibile: si passa, com'era (il verso è scritto in ai.ts)
    return null;
  }
};

