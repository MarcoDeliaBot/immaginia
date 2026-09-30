// ─────────────────────────────────────────────────────────────────────────────
// I LIMITI DEI PIANI DAL PANNELLO (voce 133, 16/8): lettura, scrittura, ripristino.
// Il perché e le regole di validazione stanno in `lib/server/limiti-piani.ts`:
// la rotta è solo il cancello d'accesso, come vuole il pattern di questo file.
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";

import {
  adminAuthUserId,
  allowAdminSuper,
  getAdminAuth,
  type AdminVariables,
} from "@/lib/server/admin-auth";
import { azzeraLimiti, leggiLimiti, salvaLimiti } from "@/lib/server/limiti-piani";

const corpo = z.object({
  sovrascritture: z.record(
    z.enum(["gratis", "pro", "ultra"]),
    z.object({
      spazioMB: z.number().int().positive().optional(),
      brandKit: z.number().int().positive().optional(),
      canzoniMese: z.number().int().positive().optional(),
      canzoniBonus: z.number().int().positive().optional(),
      aiMese: z.number().int().positive().optional(),
      aiGiorno: z.number().int().positive().optional(),
    }),
  ),
  // LETTERA 422: il budget di prodotto del mese, in euro. Assente = si
  // conserva quello che c'era (o il predefinito di 100 €).
  budgetMensileEuro: z.number().positive().optional(),
});

const app = new Hono<{ Variables: AdminVariables }>()
  .use("*", async (c, next) => {
    c.header("Cache-Control", "no-store");
    await next();
  })
  .get("/", async (c) => {
    if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
    return c.json({ ok: true, ...(await leggiLimiti()) });
  })
  .put("/", zValidator("json", corpo), async (c) => {
    if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
    const aggiornatoDa = adminAuthUserId(await getAdminAuth(c)) ?? null;
    const esito = await salvaLimiti(
      c.req.valid("json").sovrascritture,
      aggiornatoDa,
      c.req.valid("json").budgetMensileEuro,
    );
    return esito.ok
      ? c.json({ ok: true, versione: esito.versione })
      : c.json({ ok: false, error: esito.errore }, 422);
  })
  .delete("/", async (c) => {
    if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
    const aggiornatoDa = adminAuthUserId(await getAdminAuth(c)) ?? null;
    const ok = await azzeraLimiti(aggiornatoDa);
    return ok ? c.json({ ok: true }) : c.json({ ok: false, error: "Il ripristino non è riuscito." }, 500);
  });

export default app;
