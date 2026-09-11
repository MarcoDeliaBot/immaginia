// ─────────────────────────────────────────────────────────────────────────────
// LE QUOTE PER PERSONA, LATO ROTTA (voce 161, lettera 218).
//
// Due poteri, due porte — la riga 161 di Marco (17/8) separa ciò che la 155
// aveva già separato per i limiti di piano:
//
//   · REGALARE (POST /:userId/regalo)  — potere di SPESA: solo il superuser
//     (ruoloCambiaIRuoli). L'admin riceve 401 con reason "not-superuser"
//     (idioma admin.ts:768-775): il rifiuto non sta nel pannello, sta nella
//     rotta — anche senza pannello la porta sa dire no.
//   · FRENARE (freno | sospendi | riabilita) — potere AMMINISTRATIVO: passa
//     `ruoloApreIlPannello` (admin e superuser).
//
// `motivo` è obbligatorio SEMPRE: «un regalo senza motivo scritto è denaro
// che esce senza nome» (Marco, 17/8). Ogni scrittura risponde col tetto del
// mese DOPO la riga: chi la scrive vede l'effetto, non deve andarselo a
// ricalcolare.
//
// ── IL RITO DELLA 125 ──
// `creaRottaQuotaPersona(dip)` prende chi-sono, il registro e il calcolo del
// tetto: le prove chiamano le rotte VERE con dipendenze finte, senza database.
// Il montaggio di produzione legge sessione e ruoli coi lettori veri di
// `admin-auth.ts` e scrive con `registraQuotaPersona`.
// ─────────────────────────────────────────────────────────────────────────────
import { Hono, type Context } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";

import {
  ruoloApreIlPannello,
  ruoloCambiaIRuoli,
  getAdminAuth,
  adminAuthUserId,
  getAdminRole,
} from "@/lib/server/admin-auth";
import {
  registraQuotaPersona,
  tettoAiDi,
  type RigaQuotaPersona,
} from "@/lib/server/quota-persona";
import type { Piano } from "@/features/prezzi/listino";

const MOTIVO_MIN = 3;
const MOTIVO_MAX = 500;

/** Lo stato di una persona, per la GET e per la risposta delle scritture. */
export interface DipendenzeQuotaPersonaRotta {
  chiSono: (c: unknown) => Promise<{ id: string | null; ruolo: string | null }>;
  registra: typeof registraQuotaPersona;
  tettoDi: (userId: string, piano: Piano) => Promise<number>;
  pianoDi: (userId: string) => Promise<Piano>;
  storico: (userId: string) => Promise<RigaQuotaPersona[]>;
}

const MOTIVO = z.string().trim().min(MOTIVO_MIN).max(MOTIVO_MAX);

export const creaRottaQuotaPersona = (dip: DipendenzeQuotaPersonaRotta) => {
  // ⚠️ Il rifiuto porta il MOTIVO (idioma admin.ts:768-775): «non hai
  // sessione» è diverso da «non sei il superuser», e chi costruisce il
  // pannello deve poter distinguere i due senza indovinare.
  const nonAutorizzato = (c: Context, id: string | null) =>
    c.json({ error: "Unauthorized", reason: id ? "not-superuser" : "no-session" }, 401);

  return new Hono()
    // ── IL REGALO: POTERE DI SPESA, SOLO SUPERUSER ──
    .post(
      "/:userId/regalo",
      zValidator(
        "json",
        z.object({
          unita: z.number().int().min(1).max(10_000),
          motivo: MOTIVO,
        }),
      ),
      async (c) => {
        const io = await dip.chiSono(c);
        if (!io.id || !ruoloCambiaIRuoli(io.ruolo)) {
          return nonAutorizzato(c, io.id);
        }
        const userId = c.req.param("userId");
        const { unita, motivo } = c.req.valid("json");
        if (!(await dip.registra({ userId, tipo: "regalo", unita, motivo, attoreId: io.id }))) {
          return c.json({ ok: false, error: "registro non disponibile" }, 503);
        }
        const piano = await dip.pianoDi(userId);
        return c.json({ ok: true, tetto: await dip.tettoDi(userId, piano) });
      },
    )
    // ── IL FRENO: POTERE AMMINISTRATIVO, ANCHE L'ADMIN ──
    .post(
      "/:userId/freno",
      zValidator("json", z.object({ motivo: MOTIVO })),
      async (c) => {
        const io = await dip.chiSono(c);
        if (!io.id || !ruoloApreIlPannello(io.ruolo)) {
          return nonAutorizzato(c, io.id);
        }
        const userId = c.req.param("userId");
        const { motivo } = c.req.valid("json");
        if (!(await dip.registra({ userId, tipo: "freno", motivo, attoreId: io.id }))) {
          return c.json({ ok: false, error: "registro non disponibile" }, 503);
        }
        const piano = await dip.pianoDi(userId);
        return c.json({ ok: true, tetto: await dip.tettoDi(userId, piano) });
      },
    )
    .post(
      "/:userId/sospendi",
      zValidator(
        "json",
        z.object({ motivo: MOTIVO, giorni: z.number().int().min(1).max(365) }),
      ),
      async (c) => {
        const io = await dip.chiSono(c);
        if (!io.id || !ruoloApreIlPannello(io.ruolo)) {
          return nonAutorizzato(c, io.id);
        }
        const userId = c.req.param("userId");
        const { motivo, giorni } = c.req.valid("json");
        const scadeIl = new Date(Date.now() + giorni * 24 * 60 * 60 * 1000);
        if (
          !(await dip.registra({
            userId,
            tipo: "sospendi",
            motivo: `${motivo} (${giorni}g)`,
            attoreId: io.id,
            scadeIl,
          }))
        ) {
          return c.json({ ok: false, error: "registro non disponibile" }, 503);
        }
        const piano = await dip.pianoDi(userId);
        return c.json({ ok: true, tetto: await dip.tettoDi(userId, piano) });
      },
    )
    .post(
      "/:userId/riabilita",
      zValidator("json", z.object({ motivo: MOTIVO })),
      async (c) => {
        const io = await dip.chiSono(c);
        if (!io.id || !ruoloApreIlPannello(io.ruolo)) {
          return nonAutorizzato(c, io.id);
        }
        const userId = c.req.param("userId");
        const { motivo } = c.req.valid("json");
        if (!(await dip.registra({ userId, tipo: "riabilita", motivo, attoreId: io.id }))) {
          return c.json({ ok: false, error: "registro non disponibile" }, 503);
        }
        const piano = await dip.pianoDi(userId);
        return c.json({ ok: true, tetto: await dip.tettoDi(userId, piano) });
      },
    )
    // ── LO STATO: chi, quanto, quando, perché ──
    .get("/:userId", async (c) => {
      const io = await dip.chiSono(c);
      if (!io.id || !ruoloApreIlPannello(io.ruolo)) {
        return nonAutorizzato(c, io.id);
      }
      const userId = c.req.param("userId");
      const piano = await dip.pianoDi(userId);
      return c.json({
        tetto: await dip.tettoDi(userId, piano),
        piano,
        storico: await dip.storico(userId),
      });
    });
};

/** Il montaggio di produzione: sessione e ruoli veri, registro vero. */
export const adminQuotaPersona = creaRottaQuotaPersona({
  chiSono: async (c) => {
    const ctx = c as Parameters<typeof getAdminAuth>[0];
    const auth = await getAdminAuth(ctx);
    const id = adminAuthUserId(auth) ?? null;
    return { id, ruolo: id ? await getAdminRole(ctx) : null };
  },
  registra: registraQuotaPersona,
  tettoDi: (userId, piano) => tettoAiDi(userId, piano),
  pianoDi: async (userId) => {
    const { pianoPerLeQuote } = await import("@/lib/server/abbonamento");
    return pianoPerLeQuote(userId);
  },
  storico: async (userId) => {
    const { rowsOf } = await import("@/lib/server/sql-rows");
    const { db } = await import("@/db/drizzle");
    const { sql } = await import("drizzle-orm");
    const r = await db.execute(
      sql`SELECT "tipo", "unita", "scadeIl", "createdAt" FROM "quota_persona" WHERE "userId" = ${userId} ORDER BY "createdAt" DESC`,
    );
    return rowsOf<RigaQuotaPersona>(r);
  },
});
