import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";

import {
  adminAuthUserId,
  allowAdminRead as allow,
  getAdminAuth,
  type AdminVariables,
} from "@/lib/server/admin-auth";
import {
  clonaTemplate,
  creaTemplateVuoto,
  idSuperuser,
  SLUG_CATEGORIE,
  type CategoriaTemplate,
} from "@/lib/server/admin-template-avanzata";

// ─────────────────────────────────────────────────────────────────────────────
// GESTIONE TEMPLATE AVANZATA (voce 275) — le due scritture nuove dell'Admin.
//
// Montato in `admin.ts` con `.route("/manage-templates", …)` con lo stesso
// schema delle sezioni vicine (chiave X-Admin-Key o sessione admin/superuser:
// la guardia è qui, il lavoro sui dati sta tutto in
// `lib/server/admin-template-avanzata.ts` — un file nasce così per il tetto
// di `admin.ts`, che si paga estraendo).
//
// ⚠️ Il CONTENUTO di un template NON si scrive qui. «Modifica» apre il
// template nell'editor collegato e l'autosave passa da `PATCH
// /api/projects/:id`, che già rigenera la miniatura e applica la legge della
// voce 193. Una seconda rotta di scrittura del contenuto sarebbe un secondo
// posto dove sbagliare — vedi la decisione chiusa della voce.
// ─────────────────────────────────────────────────────────────────────────────
const app = new Hono<{ Variables: AdminVariables }>()
  // CLONA (decisione 2): nuovo progetto-template figlio, nome con suffisso
  // «(copia)», json byte-per-byte, miniatura copiata SOLO se accettabile
  // (altrimenti niente + motivo: la legge 193 in viaggio). L'originale non
  // viene toccato: la risposta porta anche il motivo per dirlo al pannello.
  .post(
    "/:projectId/clona",
    zValidator("param", z.object({ projectId: z.string().min(1).max(100) })),
    async (c) => {
      if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
      const { projectId } = c.req.valid("param");
      // DECISIONE 1/9: il clone appartiene a CHI LO CLONA → serve la
      // sessione per sapere di chi è. Con la sola chiave admin non c'è
      // proprietario possibile: si rifiuta e si dice.
      const clonerId = adminAuthUserId(await getAdminAuth(c));
      if (!clonerId) {
        return c.json(
          {
            error: "clona-richiede-sessione",
            spiegazione:
              "il clone appartiene a chi lo clona: entra con il tuo account per clonare",
          },
          400,
        );
      }
      try {
        const esito = await clonaTemplate(projectId, clonerId);
        if (!esito.ok) {
          return c.json(
            { error: esito.errore },
            esito.errore === "not-found" ? 404 : 503,
          );
        }
        return c.json({ ok: true, data: esito.data }, 201);
      } catch (e) {
        return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
      }
    },
  )
  // CREA NUOVO (decisione 3): foglio bianco con il formato della categoria
  // scelta (le categorie del catalogo sono dedotte dal formato). Il primo
  // autosave dell'editor porta contenuto e miniatura rigenerata.
  .post(
    "/",
    zValidator(
      "json",
      z.object({
        name: z.string().trim().min(1).max(200),
        categoria: z.enum(SLUG_CATEGORIE as [CategoriaTemplate, ...CategoriaTemplate[]]),
      }),
    ),
    async (c) => {
      if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
      const { name, categoria } = c.req.valid("json");
      try {
        // sessione dell'Admin, oppure — per chi entra solo con la chiave di
        // setup — il superuser, lo stesso padrone dei template seminati.
        const ownerId =
          adminAuthUserId(await getAdminAuth(c)) ?? (await idSuperuser());
        const esito = await creaTemplateVuoto({ name, categoria, ownerId });
        if (!esito.ok) {
          return c.json(
            { error: esito.errore, spiegazione: "nessun proprietario per il template" },
            503,
          );
        }
        return c.json({ ok: true, data: esito.data }, 201);
      } catch (e) {
        return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
      }
    },
  );

export default app;
