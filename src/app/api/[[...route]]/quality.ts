// ─────────────────────────────────────────────────────────────────────────────
// IL VERDETTO DEL CONTROLLO QUALITÀ — la rotta (28/7, blocco 1b).
//
// Due rotte piccole: l'editor DEPOSITA il verdetto del disegno che ha aperto,
// la Dashboard LEGGE i verdetti dei propri progetti. Nessun disegno passa di
// qui: solo poche decine di byte per progetto.
//
// Perché non dentro il PATCH del progetto: `qualityJson` è una colonna su una
// tabella esistente e resta fuori dallo schema drizzle (regola del progetto),
// quindi il PATCH generico non la conosce. Una rotta dedicata è anche più
// onesta — il salvataggio del disegno non deve fallire perché un controllo di
// qualità non è andato a buon fine.
// ─────────────────────────────────────────────────────────────────────────────
import { z } from "zod";
import { Hono } from "hono";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { auditProgetti, salvaAuditProgetto } from "@/lib/server/quality-store";

const app = new Hono()
  .get("/", verifyAuth(), async (c) => {
    const auth = c.get("authUser");
    if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
    return c.json({ data: await auditProgetti(auth.token.id) });
  })
  .post(
    "/:id",
    verifyAuth(),
    zValidator("param", z.object({ id: z.string().min(1).max(100) })),
    // 2000 caratteri sono venti volte quello che serve: il verdetto ne occupa
    // meno di duecento. Il limite c'è per impedire che questa rotta diventi un
    // posto dove infilare dati arbitrari.
    zValidator("json", z.object({ audit: z.string().max(2000) })),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
      const { id } = c.req.valid("param");
      const salvato = await salvaAuditProgetto(id, auth.token.id, c.req.valid("json").audit);
      return c.json({ ok: salvato });
    },
  );

export default app;
