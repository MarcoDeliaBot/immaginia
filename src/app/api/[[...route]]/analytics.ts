// ─────────────────────────────────────────────────────────────────────────────
// ANALYTICS PER CHI CREA — la rotta (28/7, blocco 1d).
//
// Una sola: leggi i TUOI numeri. `userId` viene dalla sessione e non è mai un
// parametro, quindi non esiste una richiesta che possa leggere le statistiche
// di un'altra persona — stessa regola del Brand Kit e delle note.
//
// Da non confondere con `/api/analytics/events` (telemetria in scrittura) e col
// pannello Admin, che guarda il prodotto intero: qui si guarda **il proprio
// lavoro**, ed è l'unica delle tre superfici che un utente normale vede.
// ─────────────────────────────────────────────────────────────────────────────
import { z } from "zod";
import { Hono } from "hono";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { periodoValido } from "@/features/analytics/creator-analytics";
import { analisiCreatore } from "@/lib/server/creator-analytics";

const app = new Hono().get(
  "/",
  verifyAuth(),
  zValidator("query", z.object({ periodo: z.string().max(4).optional() })),
  async (c) => {
    const auth = c.get("authUser");
    if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
    // `periodoValido` è la sola porta d'ingresso del numero di giorni: ammette
    // 7 o 30 e basta. È anche il motivo per cui l'intervallo può essere
    // interpolato nella query senza aprire un'iniezione.
    const periodo = periodoValido(c.req.valid("query").periodo);
    return c.json({ data: await analisiCreatore(auth.token.id, periodo) });
  },
);

export default app;
