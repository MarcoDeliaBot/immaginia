import { Hono } from "hono";
import { z } from "zod";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";
import { bodyLimit } from "hono/body-limit";
import {
  and,
  asc,
  desc,
  eq,
  gt,
  gte,
  inArray,
  isNotNull,
  isNull,
  lt,
  or,
  sql,
} from "drizzle-orm";

import { db } from "@/db/drizzle";
import { ensureMcpTables, ensureSupportTables } from "@/db/ensure-product-tables";
import { apiTokens, projectCommandQueue, projects } from "@/db/schema";
import { editorCommandBatchSchema } from "@/features/editor/utils/editor-command-schema";
import {
  API_TOKEN_SCOPES,
  authenticateApiToken,
  createApiTokenSecret,
  parseApiTokenScopes,
} from "@/lib/api-token";
import { logActivity } from "@/lib/activity";
import { consumeRateLimit } from "@/lib/rate-limit";
import { caricaAssetProgetto } from "@/lib/server/carica-asset";
import {
  compilaProgetto,
  decodificaAsset,
  progettoCompletoSchema,
} from "@/features/mcp/progetto-completo";
import { risolviIcona } from "@/features/mcp/icone-mcp";
import { summarizeProjectDocument } from "@/lib/project-command-summary";
import { rowsOf } from "@/lib/server/sql-rows";

const idSchema = z.string().min(1).max(128);
const clientIdSchema = z
  .string()
  .min(8)
  .max(128)
  .regex(/^[A-Za-z0-9._:-]+$/);

const bearerError = async (
  c: any,
  scope:
    | "projects:read"
    | "projects:write"
    | "commands:write"
    | "tickets:read"
    | "tickets:draft",
) => {
  const auth = await authenticateApiToken(c.req.raw.headers, scope);
  if (auth.ok) return auth.identity;
  if (auth.retryAfter) c.header("Retry-After", String(auth.retryAfter));
  c.header("WWW-Authenticate", `Bearer realm="Immaginia MCP", error="${auth.error}"`);
  return c.json({ error: auth.error }, auth.status);
};

const pruneMcpHistory = async (userId: string) => {
  const retention = new Date(Date.now() - 30 * 24 * 60 * 60_000);
  await Promise.all([
    db
      .delete(projectCommandQueue)
      .where(
        and(
          eq(projectCommandQueue.userId, userId),
          lt(projectCommandQueue.createdAt, retention),
          inArray(projectCommandQueue.status, ["applied", "failed", "expired"]),
        ),
      ),
    db
      .delete(apiTokens)
      .where(
        and(
          eq(apiTokens.userId, userId),
          or(
            lt(apiTokens.expiresAt, retention),
            and(isNotNull(apiTokens.revokedAt), lt(apiTokens.revokedAt, retention)),
          ),
        ),
      ),
  ]);
};

const app = new Hono()
  .use("*", async (c, next) => {
    c.header("Cache-Control", "no-store, max-age=0");
    c.header("Pragma", "no-cache");
    c.header("X-Content-Type-Options", "nosniff");
    await next();
  })
  .use(
    "*",
    bodyLimit({
      maxSize: 1_000_000,
      onError: (c) => c.json({ error: "request-too-large" }, 413),
    }),
  )
  // Gestione PAT dalla sessione web. Il segreto grezzo torna soltanto nel POST.
  .get("/tokens", verifyAuth(), async (c) => {
    const auth = c.get("authUser");
    if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
    await ensureMcpTables();
    await pruneMcpHistory(auth.token.id).catch(() => undefined);
    const data = await db
      .select({
        id: apiTokens.id,
        name: apiTokens.name,
        prefix: apiTokens.prefix,
        scopes: apiTokens.scopes,
        expiresAt: apiTokens.expiresAt,
        lastUsedAt: apiTokens.lastUsedAt,
        createdAt: apiTokens.createdAt,
      })
      .from(apiTokens)
      .where(and(eq(apiTokens.userId, auth.token.id), isNull(apiTokens.revokedAt)))
      .orderBy(desc(apiTokens.createdAt));
    return c.json({
      data: data.map((token) => ({
        ...token,
        scopes: parseApiTokenScopes(token.scopes),
      })),
    });
  })
  .post(
    "/tokens",
    verifyAuth(),
    zValidator(
      "json",
      z.object({ name: z.string().trim().min(1).max(80) }).strict(),
    ),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
      await ensureMcpTables();
      const active = await db
        .select({ id: apiTokens.id })
        .from(apiTokens)
        .where(
          and(
            eq(apiTokens.userId, auth.token.id),
            isNull(apiTokens.revokedAt),
            gt(apiTokens.expiresAt, new Date()),
          ),
        );
      if (active.length >= 5) {
        return c.json({ error: "token-limit" }, 409);
      }

      const secret = createApiTokenSecret();
      const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60_000);
      const inserted = await db
        .insert(apiTokens)
        .values({
          userId: auth.token.id,
          name: c.req.valid("json").name,
          prefix: secret.prefix,
          tokenHash: secret.tokenHash,
          scopes: JSON.stringify(API_TOKEN_SCOPES),
          expiresAt,
          createdAt: new Date(),
        })
        .returning({ id: apiTokens.id });
      logActivity(auth.token.id, "mcp.token.create", inserted[0]?.id);
      return c.json({
        data: {
          id: inserted[0]?.id,
          token: secret.token,
          prefix: secret.prefix,
          scopes: API_TOKEN_SCOPES,
          expiresAt,
        },
      });
    },
  )
  .delete(
    "/tokens/:id",
    verifyAuth(),
    zValidator("param", z.object({ id: idSchema })),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
      await ensureMcpTables();
      const { id } = c.req.valid("param");
      const now = new Date();
      const revoked = await db
        .update(apiTokens)
        .set({ revokedAt: now })
        .where(
          and(
            eq(apiTokens.id, id),
            eq(apiTokens.userId, auth.token.id),
            isNull(apiTokens.revokedAt),
          ),
        )
        .returning({ id: apiTokens.id });
      if (!revoked.length) return c.json({ error: "Not found" }, 404);
      await db
        .update(projectCommandQueue)
        .set({
          status: "failed",
          result: JSON.stringify({
            ok: false,
            error: { code: "TOKEN_REVOKED", message: "API token revoked" },
          }),
          completedAt: now,
        })
        .where(
          and(
            eq(projectCommandQueue.tokenId, id),
            eq(projectCommandQueue.userId, auth.token.id),
            inArray(projectCommandQueue.status, ["pending", "claimed"]),
          ),
        );
      logActivity(auth.token.id, "mcp.token.revoke", id);
      return c.json({ data: { id } });
    },
  )

  // ═══════════════════════════════════════════════════════════════════════════
  // CREARE UN PROGETTO CON UN TOKEN (31/7, richiesta di Marco)
  // ═══════════════════════════════════════════════════════════════════════════
  //
  // ── PERCHE' NON BASTAVA QUELLO CHE C'ERA ──
  // L'MCP sapeva elencare, ispezionare e METTERE IN CODA modifiche, ma non
  // creare: nel file non esisteva una sola scrittura sulla tabella `project`.
  // Quindi «ChatGPT costruisce un progetto nuovo» non era rimandato — era
  // impossibile. E `/api/projects` vuole il cookie di sessione, che
  // un'automazione non ha.
  //
  // ── PERCHE' NON RIUSO `/api/templates/ingest` ──
  // Quella rotta esiste dal 22/7 per n8n, ma si apre con `ADMIN_SETUP_KEY`:
  // **la chiave che apre anche le migrazioni del database**. Darla a un
  // assistente esterno per fargli creare un volantino e' sproporzionato, e in
  // caso di fuga non si puo' revocare senza rompere tutto il resto. Un PAT si
  // revoca da solo, appartiene a UNA persona, e porta scritto cosa puo' fare.
  //
  // ── IL TETTO, CHE NON E' UNA FORMALITA' ──
  // Dietro a questa rotta c'e' un'AI, cioe' qualcosa che puo' sbagliare in un
  // ciclo. Senza limite, un `for` andato storto riempie il database di
  // migliaia di progetti in un minuto — e non c'e' nessuna quota che lo fermi:
  // quella del 31/7 conta i FILE caricati, non le righe. Cinquanta all'ora per
  // token: abbastanza per una fabbrica di template, poco per un disastro.
  .post(
    "/projects",
    bodyLimit({ maxSize: 3_500_000 }),
    zValidator(
      "json",
      z.object({
        name: z.string().trim().min(1).max(200),
        // Stessi limiti di `/api/templates/ingest`: due limiti diversi per la
        // stessa domanda sono due limiti di cui uno prima o poi si dimentica.
        width: z.number().int().min(50).max(8000),
        height: z.number().int().min(50).max(8000),
        // Senza `json` nasce un progetto VUOTO, che e' il caso piu' comune:
        // l'assistente crea il foglio e poi ci lavora con i comandi.
        json: z.string().min(2).max(3_000_000).optional(),
        template: z.boolean().optional(),
      }),
    ),
    async (c) => {
      const identity = await bearerError(c, "projects:write");
      if (identity instanceof Response) return identity;
      const limite = consumeRateLimit(`mcp:create:${identity.tokenId}`, 50, 3_600_000);
      if (!limite.allowed) {
        // Il `Retry-After` non e' cortesia: senza, un'automazione riprova
        // subito e resta bloccata a girare a vuoto.
        c.header("Retry-After", String(limite.retryAfter));
        return c.json({ error: "rate-limited", retryAfter: limite.retryAfter }, 429);
      }
      const corpo = c.req.valid("json");
      const adesso = new Date();
      const [creato] = await db
        .insert(projects)
        .values({
          // Il proprietario e' SEMPRE il padrone del token: non si accetta un
          // `ownerEmail` dal corpo. Chi puo' creare per conto di altri puo'
          // riempire la dashboard di chiunque, e nessuno sa da dove arrivi.
          userId: identity.userId,
          name: corpo.name,
          width: corpo.width,
          height: corpo.height,
          json: corpo.json ?? "",
          isTemplate: corpo.template ? true : null,
          createdAt: adesso,
          updatedAt: adesso,
        })
        .returning({ id: projects.id });
      if (!creato) return c.json({ error: "not-created" }, 500);
      logActivity(identity.userId, "mcp.project.create", creato.id);
      return c.json({
        data: {
          id: creato.id,
          name: corpo.name,
          width: corpo.width,
          height: corpo.height,
          template: Boolean(corpo.template),
          url: `/editor/${creato.id}`,
        },
      });
    },
  )

  // ═══════════════════════════════════════════════════════════════════════════
  // UN PROGETTO COMPLETO IN UNA CHIAMATA SOLA (31/7, richiesta di Marco)
  // ═══════════════════════════════════════════════════════════════════════════
  //
  //   «Non voglio la necessità di aprire il progetto nel browser per svuotare
  //    una coda, né una sequenza manuale upload → progetto → comandi.»
  //
  // ── PERCHE' SI PUO' FARE SENZA UN CANVAS ──
  // Costruire il JSON di Fabric non richiede un canvas: il canvas serve per
  // DISEGNARLO. E' tutta la differenza fra questa rotta e la coda dei comandi,
  // che aspettava che qualcuno aprisse il progetto.
  //
  // ── ATOMICA VUOL DIRE CHE NON RESTA NIENTE A META' ──
  // Gli asset si caricano PRIMA, e la riga del progetto si scrive DOPO: se il
  // caricamento fallisce non nasce nessun progetto. L'ordine inverso lascerebbe
  // in dashboard un progetto con dentro immagini che non esistono — e nessuno
  // saprebbe che e' rotto finche' non lo apre.
  .post(
    "/projects/completo",
    // 32 MB: 24 di asset piu' il resto della descrizione, in base64 (che gonfia
    // di un terzo). Sotto, il corpo verrebbe troncato senza spiegazione.
    bodyLimit({ maxSize: 34_000_000 }),
    zValidator("json", progettoCompletoSchema),
    async (c) => {
      const identity = await bearerError(c, "projects:write");
      if (identity instanceof Response) return identity;
      // Piu' basso della creazione semplice: qui ogni chiamata puo' portarsi
      // dietro ventiquattro file. Venti all'ora restano tante grafiche vere.
      const limite = consumeRateLimit(`mcp:completo:${identity.tokenId}`, 20, 3_600_000);
      if (!limite.allowed) {
        c.header("Retry-After", String(limite.retryAfter));
        return c.json({ error: "rate-limited", retryAfter: limite.retryAfter }, 429);
      }
      const spec = c.req.valid("json");

      const decodifica = decodificaAsset(spec.asset);
      if (!decodifica.ok) {
        // Si dice QUALE asset e PERCHE': «richiesta non valida» non spiega a un
        // assistente cosa cambiare, e lo fa riprovare identico.
        return c.json({ error: "asset-non-valido", dettaglio: decodifica.errore }, 400);
      }

      let caricati: { id: string; url: string }[] = [];
      if (decodifica.file.length) {
        try {
          caricati = await caricaAssetProgetto(decodifica.file);
        } catch (e) {
          return c.json(
            {
              error: "upload-fallito",
              dettaglio: e instanceof Error ? e.message : "caricamento non riuscito",
            },
            502,
          );
        }
      }

      // Un id per pagina: le pagine multiple (voce 18) ne vogliono uno ciascuna,
      // e due pagine con lo stesso id si confondono nella striscia dell'editor.
      const quantePagine = spec.pagine?.length ?? 1;
      const idPagine = Array.from({ length: quantePagine }, () => crypto.randomUUID());
      const compilato = compilaProgetto(spec, caricati, idPagine, risolviIcona);
      const adesso = new Date();
      const [creato] = await db
        .insert(projects)
        .values({
          // Il proprietario si deriva SOLO dal token: nessun campo del corpo
          // puo' cambiarlo.
          userId: identity.userId,
          name: spec.nome,
          width: spec.larghezza,
          height: spec.altezza,
          json: compilato.json,
          isTemplate: spec.template ? true : null,
          createdAt: adesso,
          updatedAt: adesso,
        })
        .returning({ id: projects.id });
      if (!creato) return c.json({ error: "not-created" }, 500);
      logActivity(identity.userId, "mcp.project.create-complete", creato.id);

      return c.json({
        data: {
          id: creato.id,
          name: spec.nome,
          width: spec.larghezza,
          height: spec.altezza,
          template: Boolean(spec.template),
          url: `/editor/${creato.id}`,
          oggetti: compilato.oggetti,
          asset: caricati.length,
          // I livelli saltati si RESTITUISCONO. Tacere e consegnare un progetto
          // con dentro meno di quello che era stato chiesto e' il modo in cui
          // un assistente crede di aver finito e invece ha lasciato un buco.
          saltati: compilato.saltati,
          // La miniatura non si puo' generare qui: disegnare vuole un canvas.
          // Si dice, invece di lasciar credere che manchi per un difetto.
          miniatura: "assente: si genera alla prima apertura del progetto",
        },
      });
    },
  )

  // ═══════════════════════════════════════════════════════════════════════════
  // I TICKET: LEGGERE, E PREPARARE UNA BOZZA (31/7, voce 19)
  // ═══════════════════════════════════════════════════════════════════════════
  //
  // Marco ha scelto **«prepara, io confermo»**. Quindi qui ci sono due rotte e
  // NON ce n'e' una terza: non esiste un modo, per un assistente, di mandare
  // una risposta a una persona. Un permesso che non c'e' e' l'unico che non si
  // puo' usare per sbaglio.
  //
  // ── LE CONVERSAZIONI NON ESCONO INTERE ──
  // Si mandano soggetto, stato e messaggi, ma **non l'email di chi scrive**:
  // per preparare una risposta non serve, e un indirizzo che esce da qui e'
  // uscito per sempre. Solo i ticket APERTI: quelli chiusi non hanno bisogno di
  // una bozza, e limitarli e' anche un tetto naturale.
  .get("/tickets", async (c) => {
    const identity = await bearerError(c, "tickets:read");
    if (identity instanceof Response) return identity;
    await ensureSupportTables();
    const righe = await db.execute(sql`
      SELECT t."id", t."subject", t."category", t."status", t."priority",
             t."updatedAt"
      FROM "ticket" t
      WHERE t."status" <> 'chiuso'
      ORDER BY t."updatedAt" DESC
      LIMIT 50
    `);
    return c.json({ data: rowsOf(righe) });
  })
  .get(
    "/tickets/:id",
    zValidator("param", z.object({ id: idSchema })),
    async (c) => {
      const identity = await bearerError(c, "tickets:read");
      if (identity instanceof Response) return identity;
      await ensureSupportTables();
      const { id } = c.req.valid("param");
      const testa = rowsOf(
        await db.execute(sql`
          SELECT "id", "subject", "category", "status", "priority"
          FROM "ticket" WHERE "id" = ${id} LIMIT 1
        `),
      );
      if (!testa.length) return c.json({ error: "not-found" }, 404);
      const messaggi = rowsOf(
        await db.execute(sql`
          SELECT "id", "fromAdmin", "text", "createdAt",
                 COALESCE("bozza", false) AS "bozza"
          FROM "ticket_message"
          WHERE "ticketId" = ${id}
          ORDER BY "createdAt" ASC
        `),
      );
      return c.json({ data: { ticket: testa[0], messaggi } });
    },
  )
  .post(
    "/tickets/:id/bozza",
    zValidator("param", z.object({ id: idSchema })),
    zValidator("json", z.object({ testo: z.string().trim().min(1).max(8_000) })),
    async (c) => {
      const identity = await bearerError(c, "tickets:draft");
      if (identity instanceof Response) return identity;
      // Una bozza per ticket alla volta: se l'assistente ne scrivesse dieci,
      // chi le approva non saprebbe quale e' quella buona.
      await ensureSupportTables();
      const { id } = c.req.valid("param");
      const esiste = rowsOf(
        await db.execute(sql`SELECT "id" FROM "ticket" WHERE "id" = ${id} LIMIT 1`),
      );
      if (!esiste.length) return c.json({ error: "not-found" }, 404);
      const limite = consumeRateLimit(`mcp:bozza:${identity.tokenId}`, 60, 3_600_000);
      if (!limite.allowed) {
        c.header("Retry-After", String(limite.retryAfter));
        return c.json({ error: "rate-limited", retryAfter: limite.retryAfter }, 429);
      }
      // Si SOSTITUISCE la bozza precedente invece di accumularne: la coda di
      // chi approva deve restare corta, o smette di essere guardata.
      await db.execute(sql`
        DELETE FROM "ticket_message"
        WHERE "ticketId" = ${id} AND COALESCE("bozza", false) = true
      `);
      const idMessaggio = crypto.randomUUID();
      await db.execute(sql`
        INSERT INTO "ticket_message"
          ("id", "ticketId", "authorId", "fromAdmin", "text", "createdAt",
           "bozza", "bozzaDi")
        VALUES (${idMessaggio}, ${id}, ${identity.userId}, true,
                ${c.req.valid("json").testo}, ${new Date()},
                true, ${`mcp:${identity.tokenId}`})
      `);
      logActivity(identity.userId, "mcp.ticket.bozza", id);
      return c.json({
        data: {
          id: idMessaggio,
          ticketId: id,
          stato: "bozza",
          // Si dice a chiare lettere che NON e' partita: un assistente che
          // legge `ok` puo' concludere di aver risposto, e dirlo a chi lo usa.
          nota: "non e' stata inviata: comparira' nel pannello, e la manda una persona",
        },
      });
    },
  )

  // API privata consumata dal server MCP stdio locale tramite PAT.
  .get("/projects", async (c) => {
    const identity = await bearerError(c, "projects:read");
    if (identity instanceof Response) return identity;
    const data = await db
      .select({
        id: projects.id,
        name: projects.name,
        width: projects.width,
        height: projects.height,
        updatedAt: projects.updatedAt,
      })
      .from(projects)
      .where(
        and(
          eq(projects.userId, identity.userId),
          isNull(projects.deletedAt),
        ),
      )
      .orderBy(desc(projects.updatedAt))
      .limit(100);
    return c.json({ data });
  })
  .get(
    "/projects/:id",
    zValidator("param", z.object({ id: idSchema })),
    async (c) => {
      const identity = await bearerError(c, "projects:read");
      if (identity instanceof Response) return identity;
      const { id } = c.req.valid("param");
      await db
        .update(projectCommandQueue)
        .set({
          status: "expired",
          result: JSON.stringify({
            ok: false,
            error: { code: "COMMAND_EXPIRED", message: "Command batch expired" },
          }),
          completedAt: new Date(),
        })
        .where(
          and(
            eq(projectCommandQueue.id, id),
            eq(projectCommandQueue.userId, identity.userId),
            eq(projectCommandQueue.tokenId, identity.tokenId),
            eq(projectCommandQueue.status, "pending"),
            lt(projectCommandQueue.expiresAt, new Date()),
          ),
        );
      const rows = await db
        .select({
          id: projects.id,
          name: projects.name,
          width: projects.width,
          height: projects.height,
          json: projects.json,
          updatedAt: projects.updatedAt,
        })
        .from(projects)
        .where(
          and(
            eq(projects.id, id),
            eq(projects.userId, identity.userId),
            isNull(projects.deletedAt),
          ),
        )
        .limit(1);
      const project = rows[0];
      if (!project) return c.json({ error: "Not found" }, 404);
      const { json, ...metadata } = project;
      return c.json({
        data: { ...metadata, document: summarizeProjectDocument(json) },
      });
    },
  )
  .post(
    "/projects/:id/commands",
    zValidator("param", z.object({ id: idSchema })),
    zValidator("json", z.object({ batch: z.unknown() }).strict()),
    async (c) => {
      const identity = await bearerError(c, "commands:write");
      if (identity instanceof Response) return identity;
      const { id: projectId } = c.req.valid("param");
      const raw = c.req.valid("json").batch;
      const source =
        raw && typeof raw === "object"
          ? { ...(raw as Record<string, unknown>), source: "mcp" }
          : raw;
      const parsed = editorCommandBatchSchema.safeParse(source);
      if (!parsed.success) {
        return c.json(
          {
            error: "invalid-command-batch",
            issues: parsed.error.issues.slice(0, 5).map((issue) => ({
              path: issue.path.join("."),
              message: issue.message,
            })),
          },
          422,
        );
      }

      const owned = await db
        .select({ id: projects.id })
        .from(projects)
        .where(
          and(
            eq(projects.id, projectId),
            eq(projects.userId, identity.userId),
            isNull(projects.deletedAt),
          ),
        )
        .limit(1);
      if (!owned.length) return c.json({ error: "Not found" }, 404);

      const queued = await db
        .insert(projectCommandQueue)
        .values({
          projectId,
          userId: identity.userId,
          tokenId: identity.tokenId,
          batch: JSON.stringify(parsed.data),
          status: "pending",
          expiresAt: new Date(
            Math.min(Date.now() + 30 * 60_000, identity.expiresAt.getTime()),
          ),
          createdAt: new Date(),
        })
        .returning({ id: projectCommandQueue.id, status: projectCommandQueue.status });
      logActivity(identity.userId, "mcp.command.queue", projectId, queued[0]?.id);
      return c.json({
        data: {
          ...queued[0],
          projectId,
          message: "Queued. Open the project in Immaginia within 30 minutes to apply it.",
        },
      });
    },
  )
  .get(
    "/commands/:id",
    zValidator("param", z.object({ id: idSchema })),
    async (c) => {
      const identity = await bearerError(c, "projects:read");
      if (identity instanceof Response) return identity;
      const { id } = c.req.valid("param");
      const rows = await db
        .select({
          id: projectCommandQueue.id,
          projectId: projectCommandQueue.projectId,
          status: projectCommandQueue.status,
          result: projectCommandQueue.result,
          attempts: projectCommandQueue.attempts,
          expiresAt: projectCommandQueue.expiresAt,
          createdAt: projectCommandQueue.createdAt,
          completedAt: projectCommandQueue.completedAt,
        })
        .from(projectCommandQueue)
        .where(
          and(
            eq(projectCommandQueue.id, id),
            eq(projectCommandQueue.userId, identity.userId),
            eq(projectCommandQueue.tokenId, identity.tokenId),
          ),
        )
        .limit(1);
      const command = rows[0];
      if (!command) return c.json({ error: "Not found" }, 404);
      return c.json({
        data: {
          ...command,
          result: command.result ? JSON.parse(command.result) : null,
        },
      });
    },
  )

  // Inbox usata soltanto dall'editor web con sessione Auth.js + ownership.
  .post(
    "/projects/:id/commands/claim",
    verifyAuth(),
    zValidator("param", z.object({ id: idSchema })),
    zValidator("json", z.object({ clientId: clientIdSchema }).strict()),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
      await ensureMcpTables();
      const { id: projectId } = c.req.valid("param");
      const { clientId } = c.req.valid("json");
      const owned = await db
        .select({ id: projects.id })
        .from(projects)
        .where(
          and(eq(projects.id, projectId), eq(projects.userId, auth.token.id)),
        )
        .limit(1);
      if (!owned.length) return c.json({ error: "Not found" }, 404);

      const stale = new Date(Date.now() - 2 * 60_000);
      await db
        .update(projectCommandQueue)
        .set({ status: "failed", result: JSON.stringify({ ok: false, error: { code: "CLAIM_TIMEOUT" } }), completedAt: new Date() })
        .where(
          and(
            eq(projectCommandQueue.userId, auth.token.id),
            eq(projectCommandQueue.projectId, projectId),
            eq(projectCommandQueue.status, "claimed"),
            lt(projectCommandQueue.claimedAt, stale),
            gte(projectCommandQueue.attempts, 3),
          ),
        );
      await db
        .update(projectCommandQueue)
        .set({ status: "pending", claimedBy: null, claimedAt: null })
        .where(
          and(
            eq(projectCommandQueue.userId, auth.token.id),
            eq(projectCommandQueue.projectId, projectId),
            eq(projectCommandQueue.status, "claimed"),
            lt(projectCommandQueue.claimedAt, stale),
            lt(projectCommandQueue.attempts, 3),
          ),
        );

      const pending = await db
        .select({ id: projectCommandQueue.id })
        .from(projectCommandQueue)
        .where(
          and(
            eq(projectCommandQueue.userId, auth.token.id),
            eq(projectCommandQueue.projectId, projectId),
            inArray(projectCommandQueue.status, ["pending", "claimed"]),
            gt(projectCommandQueue.expiresAt, new Date()),
          ),
        )
        .orderBy(asc(projectCommandQueue.createdAt))
        .limit(5);
      if (!pending.length) return c.json({ data: [] });

      const claimed = await db
        .update(projectCommandQueue)
        .set({
          status: "claimed",
          claimedBy: clientId,
          claimedAt: new Date(),
          attempts: sql`${projectCommandQueue.attempts} + 1`,
        })
        .where(
          and(
            inArray(projectCommandQueue.id, pending.map((item) => item.id)),
            eq(projectCommandQueue.userId, auth.token.id),
            eq(projectCommandQueue.status, "pending"),
          ),
        )
        .returning({ id: projectCommandQueue.id, batch: projectCommandQueue.batch });
      return c.json({
        data: claimed.map((item) => ({ id: item.id, batch: JSON.parse(item.batch) })),
      });
    },
  )
  .post(
    "/projects/:id/commands/:commandId/complete",
    verifyAuth(),
    zValidator(
      "param",
      z.object({ id: idSchema, commandId: idSchema }),
    ),
    zValidator(
      "json",
      z.object({ clientId: clientIdSchema, result: z.unknown() }).strict(),
    ),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
      await ensureMcpTables();
      const { id: projectId, commandId } = c.req.valid("param");
      const { clientId, result } = c.req.valid("json");
      const serialized = JSON.stringify(result);
      if (serialized === undefined) {
        return c.json({ error: "invalid-result" }, 422);
      }
      if (serialized.length > 100_000) {
        return c.json({ error: "result-too-large" }, 413);
      }
      const ok = Boolean(
        result && typeof result === "object" && (result as any).ok === true,
      );
      const completed = await db
        .update(projectCommandQueue)
        .set({
          status: ok ? "applied" : "failed",
          result: serialized,
          completedAt: new Date(),
        })
        .where(
          and(
            eq(projectCommandQueue.id, commandId),
            eq(projectCommandQueue.projectId, projectId),
            eq(projectCommandQueue.userId, auth.token.id),
            eq(projectCommandQueue.status, "claimed"),
            eq(projectCommandQueue.claimedBy, clientId),
          ),
        )
        .returning({ id: projectCommandQueue.id });
      if (!completed.length) return c.json({ error: "claim-not-found" }, 409);
      logActivity(
        auth.token.id,
        ok ? "mcp.command.applied" : "mcp.command.failed",
        projectId,
        commandId,
      );
      return c.json({ data: { id: commandId, status: ok ? "applied" : "failed" } });
    },
  );

export default app;
