import { Hono } from "hono";
import { sql } from "drizzle-orm";
import { verifyAuth } from "@hono/auth-js";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";
import { rigaAStile } from "@/lib/server/stili-testo";
import {
  composizioneDaRiga,
  type Composizione,
} from "@/features/editor/utils/composizioni";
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
      // Le composizioni (voce 277) stanno nella stessa tabella ma NON sono
      // preset: se restassero nella stessa SELECT, il loro json ({ righe })
      // finirebbe nel catalogo dei preset come spazzatura tipizzata.
      const righePreset = rowsOf(
        await db.execute(sql`SELECT "json" FROM "text_style" WHERE "tipo" <> 'composizione' ORDER BY "nome" ASC`),
      ) as Array<{ json: string }>;
      const righeComposizioni = rowsOf(
        await db.execute(sql`SELECT "id", "nome", "json" FROM "text_style" WHERE "tipo" = 'composizione' ORDER BY "nome" ASC`),
      ) as Array<{ id: string; nome: string; json: string }>;
      const righeCoppie = rowsOf(
        await db.execute(sql`SELECT "json" FROM "font_pairing_db" ORDER BY "nome" ASC`),
      ) as Array<{ json: string }>;
      const presets = righePreset
        .map((r) => rigaAStile<TextPreset>(r))
        .filter((p): p is TextPreset => p !== null);
      const coppie = righeCoppie
        .map((r) => rigaAStile<FontPairing>(r))
        .filter((p): p is FontPairing => p !== null);
      // Una riga con il json rotto si salta e basta: la composizione rotta
      // non arriva mai sul pannello (binari 192/264: ripiego dichiarato).
      const composizioni = righeComposizioni
        .map(composizioneDaRiga)
        .filter((comp): comp is Composizione => comp !== null);
      return c.json({ ok: true, presets, coppie, composizioni });
    } catch {
      // Tabelle ancora non migrate o database inqui: il ripiego è del client.
      return c.json({ ok: true, presets: [], coppie: [], composizioni: [] });
    }
  });

export default textStyles;
