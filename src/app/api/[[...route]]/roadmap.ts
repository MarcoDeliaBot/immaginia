// ─────────────────────────────────────────────────────────────────────────────
// IL VOTO SULLA ROADMAP (2/8, voce 8).
//
// Due rotte: leggere l'elenco (pubblico) e votare (serve l'accesso). Le regole
// stanno in `lib/roadmap-voti.ts`, e questa rotta le applica senza riscriverle:
// una seconda copia sarebbe un secondo posto dove sbagliare chi può votare.
//
// ⚠️ `getAuthUser` e non `verifyAuth()` sulla lettura: la pagina è pubblica e
// deve rispondere anche a chi non è entrato — solo, senza il proprio voto
// evidenziato. Metterci `verifyAuth()` avrebbe reso la roadmap un'area
// riservata senza che nessuno l'avesse deciso.
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";
import { z } from "zod";
import { getAuthUser, verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { consumeRateLimitCondiviso } from "@/lib/rate-limit-condiviso";
import { getDbTx } from "@/db/drizzle-tx";
import { perchePuoiNonVotare } from "@/lib/roadmap-voti";
import {
  cambiaVoto,
  richiestaPerAdmin,
  richiestePubbliche,
} from "@/lib/server/roadmap-voti-store";

const idUtente = (auth: unknown): string | null => {
  const token = (auth as { token?: { id?: unknown } } | null)?.token;
  return typeof token?.id === "string" ? token.id : null;
};

const app = new Hono()
  .get("/", async (c) => {
    let me: string | null = null;
    try {
      me = idUtente(await getAuthUser(c));
    } catch {
      me = null;
    }
    return c.json({ data: await richiestePubbliche(me) });
  })
  .post(
    "/:id/voto",
    verifyAuth(),
    zValidator("param", z.object({ id: z.string().min(1).max(100) })),
    zValidator("json", z.object({ voto: z.boolean() })),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "serve-accesso" }, 401);
      const { id } = c.req.valid("param");
      const { voto } = c.req.valid("json");

      // Un tetto per persona: il vincolo di unicità impedisce il voto doppio
      // sulla STESSA richiesta, non a qualcuno di votarne trecento in un minuto
      // con uno script. Sono due difetti diversi e vogliono due difese diverse.
      const limite = await consumeRateLimitCondiviso(`roadmap:voto:${me}`, 60, 3_600_000, getDbTx);
      if (!limite.allowed) {
        c.header("Retry-After", String(limite.retryAfter));
        return c.json({ error: "rate-limited", retryAfter: limite.retryAfter }, 429);
      }

      const richiesta = await richiestaPerAdmin(id);
      if (!richiesta) return c.json({ error: "non-trovata" }, 404);
      const rifiuto = perchePuoiNonVotare({
        autenticato: true,
        inRoadmap: richiesta.inRoadmap,
        stato: richiesta.stato,
      });
      // Il motivo torna com'è: «già fatto» e «non in roadmap» vogliono due
      // messaggi diversi, e un 403 muto non aiuta nessuno a capire.
      if (rifiuto) return c.json({ error: rifiuto }, 403);

      const esito = await cambiaVoto(id, me, voto);
      if (!esito) return c.json({ error: "unavailable" }, 503);
      return c.json({ data: esito });
    },
  );

export default app;
