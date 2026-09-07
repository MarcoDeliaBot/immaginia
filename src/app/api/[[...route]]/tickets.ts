import { z } from "zod";
import { Hono } from "hono";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { ticketMessages, tickets } from "@/db/schema";
import { statoModerazione } from "@/lib/server/moderazione";
import { getClientIp } from "@/lib/rate-limit";
import { consumeRateLimitCondiviso } from "@/lib/rate-limit-condiviso";
import { getDbTx } from "@/db/drizzle-tx";
import { ensureSupportTables } from "@/db/ensure-product-tables";
import { rowsOf } from "@/lib/server/sql-rows";
import { programmaAvviso } from "@/lib/server/ticket-avviso";
import { programmaBozza } from "@/lib/server/assistente-bozza";
import { leggiCicloTicket } from "@/lib/server/ticket-ciclo";

const category = z.enum([
  "bug",
  "suggerimento",
  "segnalazione",
  "account",
  "altro",
]);

const rateBlocked = async (
  headers: Headers,
  userId: string,
  action: string,
  limit: number,
) => {
  const ip = getClientIp(headers);
  const result = await consumeRateLimitCondiviso(
    `ticket:${action}:${userId}:${ip}`,
    limit,
    15 * 60_000,
    getDbTx,
  );
  return result.allowed ? null : result;
};

const app = new Hono()
  .get("/", verifyAuth(), async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    try {
      await ensureSupportTables();
      const data = await db
        .select()
        .from(tickets)
        .where(eq(tickets.userId, me))
        .orderBy(desc(tickets.updatedAt))
        .limit(100);
      return c.json({ data });
    } catch (errore) {
      // ⚠️ QUESTO `catch` ERA NUDO, E IL 6/8 È COSTATO QUATTRO GIORNI DI
      // SUPPORTO SPENTO. La colonna `roadmapTitolo` mancava nel database, ogni
      // lettura moriva con 42703, e qui l'errore veniva **cancellato**: la
      // risposta era 200, il corpo diceva «non disponibile» e nei log di Vercel
      // non c'era niente da leggere. Non un difetto difficile: un difetto
      // *invisibile*, che è peggio. Il messaggio all'utente resta lo stesso —
      // non gli si mostra un errore di Postgres — ma adesso da qualche parte
      // c'è scritto che cosa è successo.
      console.error("[tickets] elenco non leggibile", errore);
      return c.json({ data: [], unavailable: true });
    }
  })
  .post(
    "/",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        subject: z.string().trim().min(3).max(160),
        category,
        message: z.string().trim().min(3).max(8_000),
        refId: z.string().trim().max(200).optional(),
      }),
    ),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const blocked = await rateBlocked(c.req.raw.headers, me, "create", 10);
      if (blocked) {
        c.header("Retry-After", String(blocked.retryAfter));
        return c.json({ error: "rate-limit" }, 429);
      }
      const input = c.req.valid("json");
      const now = new Date();
      const ticketId = crypto.randomUUID();
      const messageId = crypto.randomUUID();
      try {
        await ensureSupportTables();
        // Un'unica istruzione PostgreSQL: ticket e primo messaggio entrano
        // insieme oppure non entra nulla, evitando thread vuoti/duplicati.
        await db.execute(sql`
          WITH new_ticket AS (
            INSERT INTO "ticket"
              ("id", "userId", "subject", "category", "status", "priority",
               "source", "refId", "createdAt", "updatedAt")
            VALUES (${ticketId}, ${me}, ${input.subject}, ${input.category},
                    'aperto', ${input.category === "account" ? "alta" : "media"},
                    'supporto', ${input.refId || null}, ${now}, ${now})
            RETURNING "id"
          )
          INSERT INTO "ticket_message"
            ("id", "ticketId", "authorId", "fromAdmin", "text", "createdAt")
          SELECT ${messageId}, new_ticket."id", ${me}, false,
                 ${input.message}, ${now}
          FROM new_ticket
        `);
        // ── L'AVVISO (voce 59) ──
        // ⚠️ DOPO che il ticket è nel database, e **fuori** dal `catch` che
        // decide la risposta: se la posta è giù, il ticket resta e il cliente
        // vede «inviato», che è la verità. Un ticket rifiutato perché l'SMTP
        // non risponde sarebbe un difetto peggiore di un avviso perso.
        // ⚠️ `programmaAvviso` e NON un `void` (corretto il 6/8, dopo che
        // Marco ha aperto un ticket e la mail non e' arrivata): su Vercel la
        // funzione si congela appena risponde, e una promessa lasciata andare
        // puo' non finire mai. Dentro c'e' `after()`, che manda la risposta
        // subito e tiene viva la funzione finche' la mail non e' partita.
        programmaAvviso({
          id: ticketId,
          oggetto: input.subject,
          categoria: input.category,
          priorita: input.category === "account" ? "alta" : "media",
          daEmail: c.get("authUser").token?.email ?? null,
          messaggio: input.message,
        });
        // ── LA BOZZA (8/8) ──
        // Stesso posto e stesso motivo dell'avviso qui sopra: DOPO che il
        // ticket e' nel database, e con `after()` invece di un `void`. Chi
        // scrive resta prudente per conto suo — su sei degli otto ticket veri
        // la cosa giusta e' non scrivere niente — e in ogni caso quello che
        // esce e' una BOZZA: al cliente non arriva finche' Marco non preme.
        programmaBozza(ticketId);
        return c.json({ data: { id: ticketId } }, 201);
      } catch (errore) {
        console.error("[tickets] creazione non riuscita", errore);
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  // ── L'APPELLO (voce 163, tranche 0 — incarico 130) ──────────────────────
  // Chi è limitato per errore non aveva nessun gesto per dirlo: «appello»
  // compariva in due file e in nessun dizionario. L'appello è un ticket con
  // l'etichetta giusta: il registro È la riga del ticket (chi, quando, motivo,
  // testo) e Marco lo vede nel pannello che già esiste, con la categoria
  // «appello». Nessuna tavola nuova.
  //
  // ⚠️ Il motivo della limitazione NON lo scrive l'utente: lo legge il server
  // da statoModerazione. ⚠️ UN SOLO APPELLO APERTO per utente: controllo
  // esplicito qui, e la coppia (source, refId) è coperta dall'indice unico
  // del 24/7 come sicurezza di corsa.
  .post(
    "/appello",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        messaggio: z.string().trim().min(3).max(1_000),
      }),
    ),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const blocked = await rateBlocked(c.req.raw.headers, me, "appello", 3);
      if (blocked) {
        c.header("Retry-After", String(blocked.retryAfter));
        return c.json({ error: "rate-limit" }, 429);
      }
      // Il motivo lo dice l'ufficio, non l'appellante: se non sei limitato,
      // non c'è niente da appellare.
      const moderazione = await statoModerazione(me);
      if (!moderazione.bloccato) {
        return c.json({ error: "non-limitato" }, 400);
      }
      try {
        await ensureSupportTables();
        const refId = "appello:" + me;
        const aperti = rowsOf(
          await db.execute(sql`
            SELECT "id" FROM "ticket"
            WHERE "source" = 'appello' AND "refId" = ${refId} AND "status" = 'aperto'
            LIMIT 1
          `),
        );
        if (aperti.length > 0) {
          return c.json({ error: "appello-gia-aperto" }, 409);
        }
        const ticketId = crypto.randomUUID();
        const messageId = crypto.randomUUID();
        const adesso = new Date();
        const oggetto = moderazione.motivo
          ? "Appello di moderazione (motivo: " + moderazione.motivo + ")"
          : "Appello di moderazione";
        // Stessa istruzione unica del POST principale: ticket e primo
        // messaggio entrano insieme oppure non entra nulla.
        await db.execute(sql`
          WITH new_ticket AS (
            INSERT INTO "ticket"
              ("id", "userId", "subject", "category", "status", "priority",
               "source", "refId", "createdAt", "updatedAt")
            VALUES (${ticketId}, ${me}, ${oggetto}, 'appello',
                    'aperto', 'alta', 'appello', ${refId}, ${adesso}, ${adesso})
            RETURNING "id"
          )
          INSERT INTO "ticket_message"
            ("id", "ticketId", "authorId", "fromAdmin", "text", "createdAt")
          SELECT ${messageId}, new_ticket."id", ${me}, false,
                 ${c.req.valid("json").messaggio}, ${adesso}
          FROM new_ticket
        `);
        return c.json({ ok: true, id: ticketId, ricevutoIl: adesso.toISOString() }, 201);
      } catch (errore) {
        console.error("[tickets] appello non registrato", errore);
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  .get(
    "/:id",
    verifyAuth(),
    zValidator("param", z.object({ id: z.string().min(1).max(100) })),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const { id } = c.req.valid("param");
      try {
        await ensureSupportTables();
        const data = await db
          .select()
          .from(tickets)
          .where(and(eq(tickets.id, id), eq(tickets.userId, me)))
          .limit(1);
        if (!data[0]) return c.json({ error: "not-found" }, 404);
        // ⚠️ LE BOZZE NON ESCONO DI QUI (31/7, voce 19).
        //
        // Dal 31/7 un assistente puo' PREPARARE una risposta, che resta una
        // bozza finche' Marco non la approva. Questa e' la rotta che legge la
        // persona: se una bozza passasse, l'assistente avrebbe risposto a un
        // cliente **senza che nessuno l'abbia letta** — cioe' esattamente la
        // cosa che la decisione «prepara, io confermo» esiste per impedire.
        //
        // Si filtra QUI, sulla lettura, e non ci si fida di chi scrive: una
        // riga che nasce per sbaglio con `bozza = false` sarebbe gia' partita.
        // E la colonna si legge in SQL grezzo perche' sta fuori dallo schema
        // drizzle, come tutte le colonne aggiunte a tabelle esistenti.
        const [righe, ciclo] = await Promise.all([
          db.execute(sql`
            SELECT "id", "ticketId", "authorId", "fromAdmin", "text", "createdAt"
            FROM "ticket_message"
            WHERE "ticketId" = ${id} AND COALESCE("bozza", false) = false
            ORDER BY "createdAt" ASC
          `),
          leggiCicloTicket(id),
        ]);
        const messages = rowsOf(righe);
        return c.json({ data: { ...data[0], ...ciclo }, messages });
      } catch (errore) {
        console.error("[tickets] thread non leggibile", errore);
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  .post(
    "/:id/messages",
    verifyAuth(),
    zValidator("param", z.object({ id: z.string().min(1).max(100) })),
    zValidator("json", z.object({ text: z.string().trim().min(1).max(8_000) })),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const blocked = await rateBlocked(c.req.raw.headers, me, "reply", 30);
      if (blocked) {
        c.header("Retry-After", String(blocked.retryAfter));
        return c.json({ error: "rate-limit" }, 429);
      }
      const { id } = c.req.valid("param");
      const { text } = c.req.valid("json");
      try {
        await ensureSupportTables();
        const owned = await db
          .select({ id: tickets.id, status: tickets.status })
          .from(tickets)
          .where(and(eq(tickets.id, id), eq(tickets.userId, me)))
          .limit(1);
        if (!owned[0]) return c.json({ error: "not-found" }, 404);
        if (owned[0].status === "chiuso") return c.json({ error: "ticket-closed" }, 409);
        const now = new Date();
        const data = await db
          .insert(ticketMessages)
          .values({
            ticketId: id,
            authorId: me,
            fromAdmin: false,
            text,
            createdAt: now,
          })
          .returning();
        await db
          .update(tickets)
          .set({ status: "aperto", updatedAt: now })
          .where(eq(tickets.id, id));
        // Anche qui, e non solo alla nascita: un cliente che aggiunge un
        // dettaglio dopo giorni riapre la domanda, ed e' spesso il messaggio in
        // cui finalmente si capisce cosa gli succede.
        programmaBozza(id);
        return c.json({ data: data[0] }, 201);
      } catch (errore) {
        console.error("[tickets] risposta non inviata", errore);
        return c.json({ error: "unavailable" }, 503);
      }
    },
  );

export default app;
