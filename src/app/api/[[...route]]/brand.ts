// ─────────────────────────────────────────────────────────────────────────────
// BRAND KIT — l'API (28/7, blocco 1c).
//
// Due sole rotte: leggi il tuo kit, salvalo. Nessun elenco, nessun kit altrui:
// `userId` viene dalla sessione e non è mai un parametro, quindi non esiste una
// richiesta che possa leggere il brand di un'altra persona — è la stessa regola
// delle note di progetto.
//
// ── SE LA TABELLA NON C'È ANCORA ──
// GET torna un kit VUOTO (200), non un errore: chi apre la pagina prima che la
// migrazione sia passata vede il modulo da riempire invece di una schermata di
// guasto. PUT invece risponde 503 con un messaggio leggibile — perché lì la
// differenza conta: dire «salvato» senza aver salvato è la bugia peggiore che
// possa fare un modulo.
// ─────────────────────────────────────────────────────────────────────────────
import { z } from "zod";
import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { brandKit } from "@/db/schema";
import {
  KIT_VUOTO,
  MAX_COLORI,
  daRiga,
  normalizzaKit,
} from "@/features/brand/brand-kit";

// Lo schema è largo di proposito: la pulizia vera la fa `normalizzaKit`, che è
// testata e vale sia per il modulo sia per il database. Qui si controlla solo
// che non arrivino megabyte.
const corpoKit = z.object({
  nome: z.string().max(200).optional(),
  logoUrl: z.string().max(1000).nullable().optional(),
  colori: z.array(z.string().max(60)).max(64).optional(),
  fontTitoli: z.string().max(200).nullable().optional(),
  fontTesto: z.string().max(200).nullable().optional(),
  email: z.string().max(300).nullable().optional(),
  telefono: z.string().max(100).nullable().optional(),
  sito: z.string().max(400).nullable().optional(),
});

const app = new Hono()
  .get("/", verifyAuth(), async (c) => {
    const auth = c.get("authUser");
    if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
    try {
      const [riga] = await db
        .select()
        .from(brandKit)
        .where(eq(brandKit.userId, auth.token.id))
        .limit(1);
      return c.json({ data: daRiga(riga as Record<string, unknown> | undefined) });
    } catch {
      // Tabella non ancora migrata: il modulo vuoto, non un errore.
      return c.json({ data: KIT_VUOTO });
    }
  })
  .put("/", verifyAuth(), zValidator("json", corpoKit), async (c) => {
    const auth = c.get("authUser");
    if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
    const kit = normalizzaKit(c.req.valid("json"));
    const riga = {
      userId: auth.token.id,
      name: kit.nome,
      logoUrl: kit.logoUrl,
      colors: JSON.stringify(kit.colori.slice(0, MAX_COLORI)),
      fontHeading: kit.fontTitoli,
      fontBody: kit.fontTesto,
      contactEmail: kit.email,
      contactPhone: kit.telefono,
      contactSite: kit.sito,
      updatedAt: new Date(),
    };
    try {
      await db
        .insert(brandKit)
        .values(riga)
        .onConflictDoUpdate({ target: brandKit.userId, set: riga });
      // Si restituisce il kit NORMALIZZATO, non quello inviato: se un colore è
      // stato scartato o riscritto, chi ha premuto «salva» lo vede subito
      // invece di scoprirlo alla prossima apertura.
      return c.json({ data: kit });
    } catch {
      return c.json({ error: "brand-kit-non-disponibile" }, 503);
    }
  });

export default app;
