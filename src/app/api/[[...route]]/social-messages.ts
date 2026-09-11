// ─────────────────────────────────────────────────────────────────────────────
// MESSAGGI PRIVATI (S4) — rotte estratte da `api/[[...route]]/social.ts` nel
// quarto split (24/7). Regola invariata: si scrivono soltanto gli AMICI
// (friendship accepted); chi non lo è riceve `friend:false` in lettura o 403 in
// scrittura, e un blocco in un verso qualsiasi chiude comunque la conversazione.
// I percorsi sono identici a prima.
// ─────────────────────────────────────────────────────────────────────────────
import { z } from "zod";
import type { Hono } from "hono";
import { sql } from "drizzle-orm";
import { verifyAuth } from "@hono/auth-js";
import { frenoScrittura } from "@/lib/server/freno-scritture";
import { getDbTx } from "@/db/drizzle-tx";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { ensureSocialSafetyTables } from "@/db/ensure-product-tables";
import { logActivity } from "@/lib/activity";
import { rowsOf } from "@/lib/server/sql-rows";
import { areFriends, isBlocked, userIdByHandle } from "@/lib/server/social-graph";
import { socialMutationLimit } from "@/lib/server/social-api-helpers";
import { registraSegnalazione } from "@/lib/server/social-segnalazioni";
import { possonoScriversi } from "@/lib/contatti";
import { chiudiRichiesteFra, contattoAccettato } from "@/lib/server/contatti-store";

/**
 * Chi puo' scriversi in chat (voce 36, 13/8): gli AMICI come sempre, **oppure**
 * chi ha una richiesta di contatto accettata. Il permesso si allarga, la
 * regola non cambia: senza uno dei due il filo non si apre.
 *
 * ⚠️ Le due letture partono INSIEME. In serie sarebbero due viaggi al database
 * per ogni apertura di conversazione, su una pagina che si ricarica da sola
 * ogni venti secondi.
 */
const puoScrivere = async (a: string, b: string): Promise<boolean> => {
  const [amici, contatto] = await Promise.all([
    areFriends(a, b),
    contattoAccettato(a, b),
  ]);
  return possonoScriversi({ amici, contattoAccettato: contatto });
};

/**
 * Il tipo dell'app social: un Hono generico, così le rotte appese qui vedono
 * le stesse variabili di contesto (authUser) di quelle rimaste in social.ts.
 */
type SocialApp = Hono<any, any, any>;

export const registerSocialMessages = (app: SocialApp) => {
  // ── MESSAGGI PRIVATI (S4): SOLO tra AMICI (friendship accepted). Login
  // obbligatorio; chi non è amico riceve friend:false (GET) o 403 (POST).
  app.get("/messages/threads", verifyAuth(), async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    try {
      const r: any = await db.execute(sql`
        SELECT m."id", m."text", m."read", m."senderId", m."recipientId",
               to_char(m."createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt",
               su."name" AS "senderName", su."handle" AS "senderHandle", su."image" AS "senderImage",
               ru."name" AS "recipName", ru."handle" AS "recipHandle", ru."image" AS "recipImage"
        FROM "message" m
        LEFT JOIN "user" su ON su."id" = m."senderId"
        LEFT JOIN "user" ru ON ru."id" = m."recipientId"
        WHERE m."senderId" = ${me} OR m."recipientId" = ${me}
        ORDER BY m."createdAt" DESC
        LIMIT 500
      `);
      // riduzione in JS: una conversazione per interlocutore, ultimo messaggio
      // in testa + conteggio non letti (destinatario = io)
      const seen = new Map<string, any>();
      const threads: any[] = [];
      for (const m of rowsOf(r)) {
        const mine = m.senderId === me;
        const handle = mine ? m.recipHandle : m.senderHandle;
        if (!handle) continue;
        let t = seen.get(handle);
        if (!t) {
          t = {
            handle,
            name: mine ? m.recipName : m.senderName,
            image: mine ? m.recipImage : m.senderImage,
            lastText: m.text,
            lastAt: m.createdAt,
            unread: 0,
          };
          seen.set(handle, t);
          threads.push(t);
        }
        if (!mine && !m.read) t.unread += 1;
      }
      return c.json({ threads });
    } catch {
      return c.json({ threads: [] });
    }
  });

  app.get("/messages/unread-count", verifyAuth(), async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ unread: 0 });
    try {
      const r: any = await db.execute(sql`
        SELECT COUNT(*)::int AS "n" FROM "message"
        WHERE "recipientId" = ${me} AND "read" = false
      `);
      return c.json({ unread: Number(rowsOf(r)[0]?.n ?? 0) });
    } catch {
      return c.json({ unread: 0 });
    }
  });

  app.get(
    "/messages/:handle",
    verifyAuth(),
    zValidator("param", z.object({ handle: z.string().min(1).max(40) })),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const handle = c.req.valid("param").handle.toLowerCase().trim();
      const target = await userIdByHandle(handle);
      if (!target) return c.json({ error: "not-found" }, 404);
      try {
        if (await isBlocked(me, target)) {
          return c.json({ messages: [], friend: false, other: null, blocked: true });
        }
        const ur: any = await db.execute(sql`
          SELECT "name", "handle", "image" FROM "user" WHERE "id" = ${target} LIMIT 1
        `);
        const other = rowsOf(ur)[0] ?? null;
        const friend = await puoScrivere(me, target);
        if (!friend) return c.json({ messages: [], friend: false, other });
        const r: any = await db.execute(sql`
          SELECT "id", "text", "senderId",
                 to_char("createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt"
          FROM "message"
          WHERE ("senderId" = ${me} AND "recipientId" = ${target})
             OR ("senderId" = ${target} AND "recipientId" = ${me})
          ORDER BY "createdAt" ASC
          LIMIT 200
        `);
        // aprendo la conversazione, i suoi messaggi diventano LETTI
        await db.execute(sql`
          UPDATE "message" SET "read" = true
          WHERE "senderId" = ${target} AND "recipientId" = ${me} AND "read" = false
        `);
        const messages = rowsOf(r).map((m) => ({
          id: m.id,
          text: m.text,
          mine: m.senderId === me,
          createdAt: m.createdAt,
        }));
        return c.json({ messages, friend: true, other });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  );

  app.post(
    "/messages/:handle",
    verifyAuth(),
    zValidator("param", z.object({ handle: z.string().min(1).max(40) })),
    zValidator("json", z.object({ text: z.string().trim().min(1).max(1000) })),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
      const muro = await frenoScrittura("social-messages", me, 60, getDbTx);
      if (muro) return c.json(muro, 429);
      const handle = c.req.valid("param").handle.toLowerCase().trim();
      const target = await userIdByHandle(handle);
      if (!target) return c.json({ error: "not-found" }, 404);
      if (target === me) return c.json({ error: "self" }, 400);
      if (await isBlocked(me, target)) return c.json({ error: "blocked" }, 403);
      if (!(await puoScrivere(me, target))) {
        return c.json({ error: "not-friends" }, 403);
      }
      const text = c.req.valid("json").text.trim();
      try {
        const recent: any = await db.execute(sql`
          SELECT count(*)::int AS n FROM "message"
          WHERE "senderId" = ${me}
            AND "createdAt" > now() - interval '1 minute'
        `);
        if (Number(rowsOf(recent)[0]?.n ?? 0) >= 20) {
          return c.json({ error: "rate-limit", retryAfter: 60 }, 429);
        }
        const id = crypto.randomUUID();
        await db.execute(sql`
          INSERT INTO "message" ("id", "senderId", "recipientId", "text")
          VALUES (${id}, ${me}, ${target}, ${text})
        `);
        logActivity(me, "message.send", target, handle);
        return c.json({
          ok: true,
          message: { id, text, mine: true, createdAt: new Date().toISOString() },
        });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  );

  // Sicurezza personale: blocca o silenzia un profilo. Il blocco interrompe
  // follow/amicizia e impedisce nuove interazioni in entrambe le direzioni.
  app.post(
    "/safety/:handle",
    verifyAuth(),
    zValidator("param", z.object({ handle: z.string().min(1).max(40) })),
    zValidator("json", z.object({ kind: z.enum(["block", "mute"]) })),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
      const muro = await frenoScrittura("social-messages", me, 60, getDbTx);
      if (muro) return c.json(muro, 429);
      const handle = c.req.valid("param").handle.toLowerCase().trim();
      const target = await userIdByHandle(handle);
      if (!target) return c.json({ error: "not-found" }, 404);
      if (target === me) return c.json({ error: "self" }, 400);
      const { kind } = c.req.valid("json");
      try {
        await ensureSocialSafetyTables();
        await db.execute(sql`
          INSERT INTO "user_safety" ("id", "userId", "targetUserId", "kind")
          VALUES (${crypto.randomUUID()}, ${me}, ${target}, ${kind})
          ON CONFLICT ("userId", "targetUserId", "kind") DO NOTHING
        `);
        if (kind === "block") {
          await Promise.all([
            db.execute(sql`DELETE FROM "follow"
              WHERE ("followerId" = ${me} AND "followingId" = ${target})
                 OR ("followerId" = ${target} AND "followingId" = ${me})`),
            db.execute(sql`DELETE FROM "friendship"
              WHERE ("requesterId" = ${me} AND "addresseeId" = ${target})
                 OR ("requesterId" = ${target} AND "addresseeId" = ${me})`),
            // ⚠️ Voce 36: senza questa riga bloccare qualcuno lo toglieva dalla
            // vista e gli lasciava una richiesta di contatto in attesa — cioe'
            // esattamente la cosa da cui uno si stava proteggendo.
            chiudiRichiesteFra(me, target),
          ]);
        }
        logActivity(me, `user.${kind}`, target, handle);
        return c.json({ ok: true, kind, active: true });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  );

  app.delete(
    "/safety/:handle",
    verifyAuth(),
    zValidator("param", z.object({ handle: z.string().min(1).max(40) })),
    zValidator("query", z.object({ kind: z.enum(["block", "mute"]) })),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
      const muro = await frenoScrittura("social-messages", me, 60, getDbTx);
      if (muro) return c.json(muro, 429);
      const target = await userIdByHandle(c.req.valid("param").handle.toLowerCase().trim());
      if (!target) return c.json({ error: "not-found" }, 404);
      try {
        await ensureSocialSafetyTables();
        await db.execute(sql`DELETE FROM "user_safety"
          WHERE "userId" = ${me} AND "targetUserId" = ${target}
            AND "kind" = ${c.req.valid("query").kind}`);
        return c.json({ ok: true, active: false });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  );

  // ── VOCE 298 (lettera 220): SEGNALARE UN MESSAGGIO RICEVUTO ──────────────
  // La richiesta di contatto si segnala dal 16/8 (contatti.ts); qui la metà
  // mancante: il messaggio. Atterra nella STESSA coda (`registraSegnalazione`
  // → ticket «segnalazione» ad alta priorità) col freno CONDIVISO di
  // /social/report: una persona ha UN budget di segnalazioni, non due (D1).
  // ⚠️ D2: segnalare NON blocca il mittente — a differenza della richiesta,
  // dove segnalare = rifiutare. Il blocco è un gesto suo, e ha già la rotta
  // /safety/:handle qui sopra.
  app.post(
    "/messages/:id/segnala",
    verifyAuth(),
    zValidator("param", z.object({ id: z.string().trim().min(1).max(100) })),
    zValidator(
      "json",
      z.object({
        reason: z.enum(["spam", "harassment", "inappropriate", "impersonation", "copyright", "other"]),
        details: z.string().trim().max(1_000).optional(),
      }),
    ),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      // ⚠️ PRIMA di ogni lettura del database: il freno vale anche quando la
      // richiesta è borbotta — non si spende il database per chi sta già
      // esaurendo il suo budget (lo stesso ordine di /social/report).
      const rateLimit = await socialMutationLimit("report", me);
      if (rateLimit) return c.json(rateLimit, 429);
      const { id } = c.req.valid("param");
      const input = c.req.valid("json");
      // Idioma di contatti.ts: solo chi l'ha RICEVUTO può segnalarlo, e chi
      // non l'ha ricevuto non sa nemmeno che esiste — 404, non 403. Il
      // database che tace è 503, non un 404 che direbbe «non esiste» a chi
      // invece l'ha ricevuto: il dubbio non lo costa a lui.
      let ricevuto = false;
      try {
        const riga = rowsOf(
          await db.execute(sql`
            SELECT "recipientId" FROM "message" WHERE "id" = ${id} LIMIT 1
          `),
        )[0];
        ricevuto = !!riga && String(riga.recipientId ?? "") === me;
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
      if (!ricevuto) {
        return c.json({ error: "non-trovato" }, 404);
      }
      if (
        !(await registraSegnalazione(me, {
          targetType: "message",
          targetId: id,
          reason: input.reason,
          details: input.details,
        }))
      ) {
        return c.json({ error: "unavailable" }, 503);
      }
      return c.json({ ok: true, segnalata: true });
    },
  );
};
