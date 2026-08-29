import { Hono } from "hono";
import { sql } from "drizzle-orm";
import { verifyAuth } from "@hono/auth-js";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";
import { rigaAStile } from "@/lib/server/stili-testo";
import type { FontPairing } from "@/features/editor/utils/font-pairings";
import type { TextPreset } from "@/features/editor/utils/text-presets";

// ─────────────────────────────────────────────────────────────────────────────
// GLI STILI DI TESTO PER L'EDITOR (voce 245) — endpoint PUBBLICO AUTENTICATO:
// chi ha un account vede gli stili che l'Admin ha scritto; chi non ha
// sessione prende 401 e l'editor resta sui cataloghi statici (il ripiego è
// scritto nel pannello, non qui).
// ─────────────────────────────────────────────────────────────────────────────

export const textStyles = new Hono()
  .get("/", verifyAuth(), async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    try {
      const righePreset = rowsOf(
        await db.execute(sql`SELECT "json" FROM "text_style" ORDER BY "nome" ASC`),
      ) as Array<{ json: string }>;
      const righeCoppie = rowsOf(
        await db.execute(sql`SELECT "json" FROM "font_pairing_db" ORDER BY "nome" ASC`),
      ) as Array<{ json: string }>;
      const presets = righePreset
        .map((r) => rigaAStile<TextPreset>(r))
        .filter((p): p is TextPreset => p !== null);
      const coppie = righeCoppie
        .map((r) => rigaAStile<FontPairing>(r))
        .filter((p): p is FontPairing => p !== null);
      return c.json({ ok: true, presets, coppie });
    } catch {
      // Tabelle ancora non migrate o database inqui: il ripiego è del client.
      return c.json({ ok: true, presets: [], coppie: [] });
    }
  });

export default textStyles;
