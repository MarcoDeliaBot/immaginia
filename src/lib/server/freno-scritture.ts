// ─────────────────────────────────────────────────────────────────────────────
// IL FRENO SULLE SCRITTURE, TRANCHE 0 (voce 10, incarico 153).
//
// Le rotte di scrittura quotidiana (progetti, cartelle, brand kit, team,
// collezioni, messaggi, note, portfolio) non avevano NESSUN muro: un utente
// autenticato che scrive in ciclo non trovava resistenza. Questo è il muro
// PER UTENTE — la chiave è `<rotta>-write:<userId>`, non l'IP: qui l'utente
// c'è sempre (verifyAuth davanti) e l'IP punirebbe chi sta dietro lo stesso
// router.
//
// La 429 è nella forma di `social.ts` (il corpo porta `error` e `retryAfter`,
// niente intestazione): una sola forma per «hai scritto troppo».
//
// Con RATE_LIMIT_STORE assente il freno condiviso è la memoria di sempre
// (tranche 0 del 127): comportamento invariato.
// ─────────────────────────────────────────────────────────────────────────────
import { consumeRateLimitCondiviso } from "@/lib/rate-limit-condiviso";

type GetDbCondiviso = Parameters<typeof consumeRateLimitCondiviso>[3];

export type Frenato = { error: "rate-limit"; retryAfter: number };

/** `null` = passa; altrimenti la 429 nella forma di `social.ts`. Finestra fissa: 1 minuto. */
export const frenoScrittura = async (
  rotta: string,
  userId: string,
  n: number,
  getDb: GetDbCondiviso,
): Promise<Frenato | null> => {
  const decisione = await consumeRateLimitCondiviso(
    `${rotta}-write:${userId}`,
    n,
    60_000,
    getDb,
  );
  return decisione.allowed
    ? null
    : { error: "rate-limit", retryAfter: decisione.retryAfter };
};
