import { Hono } from "hono";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";
import {
  allowAdminRead as allow,
  type AdminVariables,
} from "@/lib/server/admin-auth";
import {
  idStileNuovo,
  nomeDuplicato,
  validaJsonStile,
} from "@/lib/server/stili-testo";

// ─────────────────────────────────────────────────────────────────────────────
// GLI STILI DI TESTO, SCRITTI DALL'ADMIN (voce 245) — sotto /admin come
// manage-templates: qui resta il permesso (allow: chiave di setup, admin o
// superuser), la logica sta in `lib/server/stili-testo`.
//
// Due tabelle, una per tipo: "text_style" (preset di effetto) e
// "font_pairing_db" (coppie tipografiche). L'id cerca in ENTRAMBE: dal
// pannello l'Admin non deve sapere in quale tabella abita la riga.
// ─────────────────────────────────────────────────────────────────────────────

const adminTextStyles = new Hono<{ Variables: AdminVariables }>()
  .get("/", async (c) => {
    if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
    try {
      const presets = rowsOf(
        await db.execute(sql`SELECT * FROM "text_style" ORDER BY "nome" ASC`),
      );
      const coppie = rowsOf(
        await db.execute(sql`SELECT * FROM "font_pairing_db" ORDER BY "nome" ASC`),
      );
      return c.json({ ok: true, presets, coppie });
    } catch (e) {
      return c.json({ ok: false, error: String(e).slice(0, 200), presets: [], coppie: [] });
    }
  })
  .post(
    "/",
    zValidator(
      "json",
      z.object({
        tipo: z.enum(["preset", "coppia", "composizione"]),
        nome: z.string().min(1).max(120),
        json: z.string().min(2).max(20_000),
      }),
    ),
    async (c) => {
      if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
      const { tipo, nome, json } = c.req.valid("json");
      const jsonBuono = validaJsonStile(json);
      if (!jsonBuono) return c.json({ ok: false, error: "json non valido" }, 400);
      const id = idStileNuovo();
      const tabella = tipo === "coppia" ? "font_pairing_db" : "text_style";
      try {
        await db.execute(
          sql`INSERT INTO ${sql.raw(`"${tabella}"`)} ("id", "tipo", "nome", "json", "origine")
              VALUES (${id}, ${tipo}, ${nome}, ${jsonBuono}, 'admin')`,
        );
        return c.json({ ok: true, id });
      } catch (e) {
        return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
      }
    },
  )
  .patch(
    "/:id",
    zValidator("param", z.object({ id: z.string().min(1).max(100) })),
    zValidator(
      "json",
      z.object({ nome: z.string().min(1).max(120).optional(), json: z.string().optional() }),
    ),
    async (c) => {
      if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
      const { id } = c.req.valid("param");
      const { nome, json } = c.req.valid("json");
      const jsonBuono = json === undefined ? null : validaJsonStile(json);
      if (json !== undefined && !jsonBuono) {
        return c.json({ ok: false, error: "json non valido" }, 400);
      }
      try {
        // Si cerca in entrambe le tabelle: l'Admin non deve sapere dov'è la riga.
        const inPresets = rowsOf(
          await db.execute(sql`SELECT id FROM "text_style" WHERE id = ${id}`),
        );
        const tabella = inPresets.length > 0 ? "text_style" : "font_pairing_db";
        if (nome !== undefined && jsonBuono !== null) {
          await db.execute(
            sql`UPDATE ${sql.raw(`"${tabella}"`)} SET "nome" = ${nome}, "json" = ${jsonBuono}, "modificato" = true, "updatedAt" = now() WHERE "id" = ${id}`,
          );
        } else if (nome !== undefined) {
          await db.execute(
            sql`UPDATE ${sql.raw(`"${tabella}"`)} SET "nome" = ${nome}, "modificato" = true, "updatedAt" = now() WHERE "id" = ${id}`,
          );
        } else if (jsonBuono !== null) {
          await db.execute(
            sql`UPDATE ${sql.raw(`"${tabella}"`)} SET "json" = ${jsonBuono}, "modificato" = true, "updatedAt" = now() WHERE "id" = ${id}`,
          );
        } else {
          return c.json({ ok: false, error: "niente da aggiornare" }, 400);
        }
        return c.json({ ok: true });
      } catch (e) {
        return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
      }
    },
  )
  .delete(
    "/:id",
    zValidator("param", z.object({ id: z.string().min(1).max(100) })),
    async (c) => {
      if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
      const { id } = c.req.valid("param");
      try {
        await db.execute(sql`DELETE FROM "text_style" WHERE "id" = ${id}`);
        await db.execute(sql`DELETE FROM "font_pairing_db" WHERE "id" = ${id}`);
        return c.json({ ok: true });
      } catch (e) {
        return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
      }
    },
  )
  .post(
    "/duplica/:id",
    zValidator("param", z.object({ id: z.string().min(1).max(100) })),
    async (c) => {
      if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
      const { id } = c.req.valid("param");
      try {
        const trovati = rowsOf(
          await db.execute(
            sql`SELECT "nome", "json", "tipo" FROM "text_style" WHERE "id" = ${id}
                UNION ALL
                SELECT "nome", "json", 'coppia' AS "tipo" FROM "font_pairing_db" WHERE "id" = ${id}
                LIMIT 1`,
          ),
        ) as Array<{ nome: string; json: string; tipo: string }>;
        if (trovati.length === 0) return c.json({ ok: false, error: "non trovato" }, 404);
        const riga = trovati[0];
        const nuovoId = idStileNuovo();
        const tabella = riga.tipo === "preset" ? "text_style" : "font_pairing_db";
        await db.execute(
          sql`INSERT INTO ${sql.raw(`"${tabella}"`)} ("id", "tipo", "nome", "json", "origine", "modificato")
              VALUES (${nuovoId}, ${riga.tipo}, ${nomeDuplicato(riga.nome)}, ${riga.json}, 'admin', true)`,
        );
        return c.json({ ok: true, id: nuovoId });
      } catch (e) {
        return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
      }
    },
  );

export default adminTextStyles;
