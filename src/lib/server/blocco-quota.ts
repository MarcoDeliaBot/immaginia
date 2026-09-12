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
import { prossimoSbloccoGiorno, prossimoSbloccoMese } from "@/features/ai/quota";
import type { OperazioneAi } from "@/features/ai/quota";

/** Il risultato del blocco: `null` = passa, altrimenti la risposta 429/503. */
export type EsitoBloccoQuota = Response | null;

/** Le dipendenze, tutte iniettabili per le prove (rito della 125). */
export interface DipendenzeBloccoQuota {
  /** Legge piano, usate, usate oggi e l'override per una persona. */
  lettura: (userId: string) => Promise<{
    piano: Piano;
    usate: number;
    usateOggi: number;
    override?: number;
  }>;
  /** Il conto puro (mese): stesso `statoQuota` di sempre. */
  conto: (usate: number, piano: Piano, override?: number) => { esaurita: boolean; usate: number; quota: number; restanti: number };
  /** Il conto puro (giorno): `statoQuotaGiorno`. */
  contoGiorno: (usate: number, piano: Piano) => { esaurita: boolean; usate: number; quota: number; restanti: number };
  /** L'interruttore AI: acceso/spento. */
  interruttore: () => Promise<{ acceso: boolean; motivo?: string }>;
  /** Chi chiama (per estrarre l'userId dal context). */
  userOf: (c: Context) => string | null;
}

/** Il blocco: interruttore → mese → giorno. `null` = passa. */
export const bloccoQuota = async (
  c: Context,
  operazione: OperazioneAi,
  deps: DipendenzeBloccoQuota,
): Promise<EsitoBloccoQuota> => {
  // ── PRIMA L'INTERRUTTORE ──
  try {
    const stato = await deps.interruttore();
    if (!stato.acceso) {
      return c.json({ data: null, error: "ai-spenta", motivo: stato.motivo }, 503);
    }
  } catch {
    /* se non si riesce a leggere l'interruttore, l'AI resta accesa */
  }

  const userId = deps.userOf(c);
  if (!userId) return null;

  try {
    const { piano, usate, usateOggi, override } = await deps.lettura(userId);

    // ── IL TETTO DEL MESE ──
    const esitoMese = deps.conto(usate, piano, override);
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
    const esitoGiorno = deps.contoGiorno(usateOggi, piano);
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

    return null;
  } catch {
    // Quota non leggibile: si passa, com'era (il verso è scritto in ai.ts)
    return null;
  }
};

