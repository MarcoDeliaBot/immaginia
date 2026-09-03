import { createHash, randomBytes } from "node:crypto";

import { z } from "zod";
import { Hono } from "hono";
import { and, asc, desc, eq, gt, isNull, sql, type SQL } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { verifyAuth } from "@hono/auth-js";

import { eProgettoDemo } from "@/lib/demo";
import { zValidator } from "@hono/zod-validator";

import { db as dbProduzione } from "@/db/drizzle";
import { getDbTx as getDbTxProduzione } from "@/db/drizzle-tx";
import { chiaveLucchettoProgetto } from "@/lib/server/project-team";
import { condivisioneModificabileOra } from "@/lib/server/finestra-condivisione";
import { PianoNonDisponibileError, pianoDiAffidabile } from "@/lib/server/abbonamento";
import { pianoPagante, type Piano } from "@/features/subscriptions/piani";
import {
  ERRORE_LINK_EDITOR_SPENTO,
  ERRORE_PIANO_NON_LEGGIBILE,
  ERRORE_PIANO_RICHIESTO,
} from "@/features/collaborazione/finestra";
import {
  projectOps,
  projectPresence,
  projectReviewStates,
  projects,
  projectShareLinks,
  projectVersions,
  reviewComments,
} from "@/db/schema";
import { consumeRateLimit, getClientIp } from "@/lib/rate-limit";
import { ensureCollaborationTables } from "@/db/ensure-product-tables";
import { can, isProjectRole, type ProjectRole } from "@/lib/project-workflow";
import { rowsOf } from "@/lib/server/sql-rows";

const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

// ─────────────────────────────────────────────────────────────────────────────
// DUE LETTURE INVECE DI UNA, E LA RAGIONE E' IL PESO (27/7)
//
// `select()` senza argomenti porta via TUTTE le colonne, e su `project` questo
// significa portarsi dietro il disegno intero — che puo' pesare megabyte. Fino
// a ieri lo si faceva anche solo per rispondere alla domanda «questo progetto e'
// suo?», che si risponde con l'id.
//
// Quindi due funzioni con due nomi diversi, perche' fanno due cose diverse:
// `ownsProject` per il controllo di proprieta', `ownProjectFull` quando il
// disegno serve davvero. Chiamare quella sbagliata adesso e' visibile leggendo
// la riga, invece di essere invisibile come prima.
// ─────────────────────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────────────────────
// LA FABBRICA, E PERCHE' LE DIPENDENZE SONO DUE (15/8, ordine di Marco)
//
// Le rotte parlavano col database attraverso un binding di modulo costruito
// all'import: `ownsProject` e `ownProject` erano private, e non esisteva un
// punto in cui sostituire il database senza sostituire il modulo. Cosi'
// proprieta' del progetto, versione di un altro progetto e forma esatta della
// risposta non erano provate da nessuno — l'unica prova che le sfiorava era
// l'e2e, che intercetta le chiamate e risponde lei.
//
// ⚠️ LE DIPENDENZE SONO DUE, E NON E' UN ALLARGAMENTO GRATUITO. In questo
// modulo il database ha due facce: il **gateway** che esegue le query, e il
// **bootstrap** che crea le tabelle se mancano (`ensureCollaborationTables`,
// che vive in un altro modulo e importa il database per conto suo). Iniettare
// solo la prima lascerebbe la seconda attaccata al database vero: la prima
// riga di ogni aiutante aprirebbe comunque una connessione, e la seam non
// servirebbe a niente. Sono due facce della stessa dipendenza, non due
// dipendenze.
//
// Il tipo e' `PgDatabase<PgQueryResultHKT, …>`: il piu' stretto che accetta sia
// il `db` di produzione (`neon-http`) sia un driver drizzle vero costruito
// altrove. Niente `any`, niente `as never`, nessuna variabile globale
// modificabile: l'unico modo di cambiare database e' passarlo qui.
//
// `export default creaApp()` tiene `route.ts` e il comportamento a runtime
// identici a prima: chi importa il modulo riceve la stessa applicazione.
// ─────────────────────────────────────────────────────────────────────────────

export type DipendenzeCollaborazione = {
  /** Il gateway delle query: in produzione `neon-http`, nelle prove un driver vero. */
  db: PgDatabase<PgQueryResultHKT, Record<string, never>>;
  /** Il bootstrap delle tabelle, che nel prodotto e' `ensureCollaborationTables`. */
  ensureTables: () => Promise<void>;
  /**
   * La connessione che sa fare le transazioni (corsa 3, tranche 0 della 248):
   * in produzione `getDbTx` di `src/db/drizzle-tx.ts`; nelle prove il banco
   * Postgres vero, o una finta che registra le istruzioni.
   */
  getDbTx?: () => Promise<{
    transaction: <T>(corpo: (tx: { execute: (q: SQL) => Promise<unknown> }) => Promise<T>) => Promise<T>;
  }>;
  /**
   * L'interruttore della finestra (voce 248, decisione di Marco del 2/9):
   * in produzione legge `app_setting`; nasce SPENTO. Vedi `finestra.ts`.
   */
  condivisioneModificabile?: () => Promise<boolean>;
  /**
   * Il piano PAGANTE del proprietario, per il cancello del link `editor`.
   * In produzione `pianoPagante(await pianoDiAffidabile(...))`; lancia
   * `PianoNonDisponibileError` quando il database non risponde — che NON
   * e' «gratis»: la rotta risponde 503, non 403.
   */
  pianoDelProprietario?: (userId: string, email?: string | null) => Promise<Piano>;
};

const pianoDelProprietarioVero = async (userId: string, email?: string | null): Promise<Piano> =>
  pianoPagante(await pianoDiAffidabile(userId, email));

const DIPENDENZE_VERE: DipendenzeCollaborazione = {
  db: dbProduzione,
  ensureTables: ensureCollaborationTables,
  getDbTx: getDbTxProduzione,
  condivisioneModificabile: condivisioneModificabileOra,
  pianoDelProprietario: pianoDelProprietarioVero,
};

export const creaApp = ({
  db,
  ensureTables,
  getDbTx = getDbTxProduzione,
  condivisioneModificabile = condivisioneModificabileOra,
  pianoDelProprietario = pianoDelProprietarioVero,
}: DipendenzeCollaborazione = DIPENDENZE_VERE) => {
/** Il progetto e' suo? Torna id e nome, niente disegno. */
const ownsProject = async (projectId: string, userId: string) => {
  await ensureTables();
  const rows = await db
    .select({ id: projects.id, name: projects.name })
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
    .limit(1);
  return rows[0] ?? null;
};

/** Il progetto con il disegno: solo dove serve copiarlo o versionarlo. */
const ownProject = async (projectId: string, userId: string) => {
  await ensureTables();
  const rows = await db
    .select({
      id: projects.id,
      name: projects.name,
      json: projects.json,
      width: projects.width,
      height: projects.height,
      thumbnailUrl: projects.thumbnailUrl,
    })
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
    .limit(1);
  return rows[0] ?? null;
};

const activeLink = async (token: string) => {
  await ensureTables();
  const rows = await db
    .select()
    .from(projectShareLinks)
    .where(
      and(
        eq(projectShareLinks.tokenHash, hashToken(token)),
        isNull(projectShareLinks.revokedAt),
        gt(projectShareLinks.expiresAt, new Date()),
      ),
    )
    .limit(1);
  const link = rows[0] ?? null;
  // ── ⚠️ UN LINK VALIDO SUL PROGETTO DEMO NON È UN LINK (voce 105) ──────────
  // Il token è opaco e la guardia globale non può leggerlo: qui invece il
  // record è risolto e si sa a quale progetto punta. Un link firmato su «demo»
  // avrebbe aperto la revisione, accettato commenti e cambi di stato su un
  // progetto che non esiste — cioè la condivisione che la voce 105 vieta,
  // raggiunta da un indirizzo che nessuno guarda.
  // Si tratta come scaduto: le tre rotte che lo usano rispondono già 404, e non
  // c'è motivo di spiegare a un estraneo perché quel link non vale.
  if (link && eProgettoDemo(link.projectId)) return null;
  return link;
};

/**
 * Il ruolo di chi bussa sul progetto: `owner` dalla riga del progetto, gli
 * altri dalla tabella dei membri (`project_member`, la squadra della voce
 * team). Sono i controlli GIÀ scritti — qui si riusano, non se ne inventano.
 * La tabella dei membri può non esistere su un database giovane: in quel
 * caso il ruolo è semplicemente nullo, come in `project-team.ts`.
 */
/**
 * `projectRole`, ma sulla maniglia di una transazione (corsa 3). Stesse due
 * letture — la riga del progetto, poi la tabella dei membri — DENTRO il
 * lucchetto del progetto, dove valgono: un ruolo letto con `db` (neon-http) e'
 * letto su un'altra connessione, e la revoca che arriva un istante dopo non
 * lo tocca. E' la forma esatta della voce 289 applicata ai permessi.
 */
const projectRoleIn = async (
  tx: { execute: (q: SQL) => Promise<unknown> },
  projectId: string,
  userId: string,
): Promise<ProjectRole | null> => {
  const own = rowsOf(await tx.execute(sql`
    SELECT "id" FROM "project" WHERE "id" = ${projectId} AND "userId" = ${userId} LIMIT 1
  `));
  if (own[0]) return "owner";
  try {
    const rows = rowsOf(await tx.execute(sql`
      SELECT "role" FROM "project_member"
      WHERE "projectId" = ${projectId} AND "userId" = ${userId} LIMIT 1
    `));
    const role = rows[0]?.role;
    return isProjectRole(role) ? role : null;
  } catch {
    // ⚠️ Dentro una transazione un errore la abortisce: qui la tabella dei
    // membri che non esiste NON e' «ruolo nullo» come in `projectRole`, e'
    // un guasto — e la rotta risponde 503, che e' la risposta onesta.
    throw new Error("project_member non leggibile dentro la transazione");
  }
};

const projectRole = async (
  projectId: string,
  userId: string,
): Promise<ProjectRole | null> => {
  await ensureTables();
  const own = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
    .limit(1);
  if (own[0]) return "owner";
  try {
    const rows = rowsOf(await db.execute(sql`
      SELECT "role" FROM "project_member"
      WHERE "projectId" = ${projectId} AND "userId" = ${userId} LIMIT 1
    `));
    const role = rows[0]?.role;
    return isProjectRole(role) ? role : null;
  } catch {
    return null;
  }
};

const app = new Hono()
  .post(
    "/projects/:projectId/links",
    verifyAuth(),
    zValidator("param", z.object({ projectId: z.string().min(1).max(100) })),
    zValidator(
      "json",
      z.object({
        // `editor` (voce 248): la colonna `project_share_link.role` e' text,
        // nessun CHECK, nessuna migrazione. Nasce dietro due cancelli, sotto.
        role: z.enum(["viewer", "commenter", "approver", "editor"]).default("approver"),
        expiresDays: z.coerce.number().int().min(1).max(90).default(14),
      }),
    ),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const ip = getClientIp(c.req.raw.headers);
      const rate = consumeRateLimit(`share-link:${me}:${ip}`, 20, 60 * 60_000);
      if (!rate.allowed) {
        c.header("Retry-After", String(rate.retryAfter));
        return c.json({ error: "rate-limit" }, 429);
      }
      const { projectId } = c.req.valid("param");
      const { role, expiresDays } = c.req.valid("json");
      try {
        await ensureTables();
        const project = await ownProject(projectId, me);
        if (!project) return c.json({ error: "not-found" }, 404);
        if (role === "editor") {
          // ── ⚠️ DUE CANCELLI, LATO SERVER, PRIMA DI QUALSIASI SCRITTURA ──
          // (1) L'INTERRUTTORE DELLA FINESTRA: la condivisione modificabile
          // nasce spenta (decisione di Marco del 2/9) e la accende lui dal
          // pannello quando la voce 293 e' verde. Spento = il server RIFIUTA
          // di creare il link: un bottone nascosto non e' un interruttore.
          if (!(await condivisioneModificabile())) {
            return c.json({ error: ERRORE_LINK_EDITOR_SPENTO }, 403);
          }
          // (2) IL CANCELLO DEL PIANO: la modifica condivisa e' una funzione
          // Pro/Ultra del PROPRIETARIO. `pianoPagante` restituisce un `Piano`
          // ("gratis" | "pro" | "ultra"), una stringa sempre vera dentro un
          // `if`: la condizione e' il confronto con "gratis", non la verita'.
          // Un database che non risponde NON e' gratis: 503, e si riprova.
          let piano: Piano;
          try {
            piano = await pianoDelProprietario(me, c.get("authUser").token?.email ?? null);
          } catch (errore) {
            if (errore instanceof PianoNonDisponibileError) {
              return c.json({ error: ERRORE_PIANO_NON_LEGGIBILE }, 503);
            }
            throw errore;
          }
          if (piano === "gratis") return c.json({ error: ERRORE_PIANO_RICHIESTO }, 403);
        }
        const rawToken = randomBytes(32).toString("base64url");
        const expiresAt = new Date(Date.now() + expiresDays * 86_400_000);
        // Ogni invio in revisione congela automaticamente una versione.
        await db.insert(projectVersions).values({
          projectId,
          userId: me,
          name: `Review ${new Date().toISOString().slice(0, 16).replace("T", " ")}`,
          json: project.json,
          width: project.width,
          height: project.height,
          thumbnailUrl: project.thumbnailUrl,
          createdAt: new Date(),
        });
        await db.execute(sql`
          INSERT INTO "project_review_state" ("projectId", "status", "updatedAt")
          VALUES (${projectId}, 'in_review', now())
          ON CONFLICT ("projectId") DO UPDATE
          SET "status" = 'in_review', "actorName" = NULL, "updatedAt" = now()
        `);
        // Il link nasce per ultimo: se snapshot/stato falliscono non resta
        // un token attivo di cui il client non ha mai ricevuto l'URL.
        const data = await db
          .insert(projectShareLinks)
          .values({
            projectId,
            userId: me,
            tokenHash: hashToken(rawToken),
            role,
            expiresAt,
            createdAt: new Date(),
          })
          .returning();
        const origin = new URL(c.req.url).origin;
        return c.json({
          data: data[0],
          url: `${origin}/review/${rawToken}`,
        }, 201);
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  .get(
    "/projects/:projectId",
    verifyAuth(),
    zValidator("param", z.object({ projectId: z.string().min(1).max(100) })),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const { projectId } = c.req.valid("param");
      try {
        await ensureTables();
        const project = await ownProject(projectId, me);
        if (!project) return c.json({ error: "not-found" }, 404);
        const [links, comments, versions, states] = await Promise.all([
          db.select({
            id: projectShareLinks.id,
            role: projectShareLinks.role,
            expiresAt: projectShareLinks.expiresAt,
            revokedAt: projectShareLinks.revokedAt,
            createdAt: projectShareLinks.createdAt,
          }).from(projectShareLinks).where(eq(projectShareLinks.projectId, projectId)).orderBy(desc(projectShareLinks.createdAt)),
          db.select().from(reviewComments).where(eq(reviewComments.projectId, projectId)).orderBy(asc(reviewComments.createdAt)),
          db.select({
            id: projectVersions.id,
            name: projectVersions.name,
            width: projectVersions.width,
            height: projectVersions.height,
            thumbnailUrl: projectVersions.thumbnailUrl,
            createdAt: projectVersions.createdAt,
          }).from(projectVersions).where(eq(projectVersions.projectId, projectId)).orderBy(desc(projectVersions.createdAt)).limit(100),
          db.select().from(projectReviewStates).where(eq(projectReviewStates.projectId, projectId)).limit(1),
        ]);
        return c.json({
          project: { id: project.id, name: project.name },
          links,
          comments,
          versions,
          review: states[0] ?? { status: "draft" },
        });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  .delete(
    "/projects/:projectId/links/:id",
    verifyAuth(),
    zValidator("param", z.object({ projectId: z.string(), id: z.string() })),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const { projectId, id } = c.req.valid("param");
      try {
        await ensureTables();
        const data = await db
          .update(projectShareLinks)
          .set({ revokedAt: new Date() })
          .where(and(
            eq(projectShareLinks.id, id),
            eq(projectShareLinks.projectId, projectId),
            eq(projectShareLinks.userId, me),
          ))
          .returning({ id: projectShareLinks.id });
        if (!data[0]) return c.json({ error: "not-found" }, 404);
        return c.json({ data: data[0] });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  .patch(
    "/projects/:projectId/comments/:id",
    verifyAuth(),
    zValidator("param", z.object({ projectId: z.string(), id: z.string() })),
    zValidator("json", z.object({ status: z.enum(["open", "resolved"]) })),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const { projectId, id } = c.req.valid("param");
      if (!(await ownsProject(projectId, me))) return c.json({ error: "not-found" }, 404);
      const { status } = c.req.valid("json");
      try {
        const data = await db.update(reviewComments)
          .set({ status, updatedAt: new Date() })
          .where(and(eq(reviewComments.id, id), eq(reviewComments.projectId, projectId)))
          .returning();
        return data[0] ? c.json({ data: data[0] }) : c.json({ error: "not-found" }, 404);
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  // ───────────────────────────────────────────────────────────────────────────
  // UNA VERSIONE CON UN NOME, E UNA VERSIONE DA GUARDARE (voce 41)
  //
  // La cronologia nasceva tutta automatica: «Review 2026-08-13 09:12», «Before
  // restore …». Sono orari, e un orario non dice mai perche' quella versione
  // conta. Le tre rotte qui sotto aggiungono le due cose che mancavano — dare
  // un nome a mano, e **leggere** il contenuto di una versione senza
  // ripristinarla — e nessuna delle tre tocca il progetto.
  //
  // ⚠️ Il ripristino resta dov'era, separato e con la sua conferma. E' la
  // distinzione che rende utile il confronto: guardare non deve costare
  // niente, altrimenti si torna a ripristinare per vedere.
  // ───────────────────────────────────────────────────────────────────────────
  .post(
    "/projects/:projectId/versions",
    verifyAuth(),
    zValidator("param", z.object({ projectId: z.string().min(1).max(100) })),
    zValidator("json", z.object({ name: z.string().trim().min(1).max(80) })),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const ip = getClientIp(c.req.raw.headers);
      // Ogni snapshot copia il disegno intero: e' la scrittura piu' pesante di
      // questo modulo, quindi ha il tetto piu' basso.
      const rate = consumeRateLimit(`version-create:${me}:${ip}`, 30, 60 * 60_000);
      if (!rate.allowed) {
        c.header("Retry-After", String(rate.retryAfter));
        return c.json({ error: "rate-limit" }, 429);
      }
      const { projectId } = c.req.valid("param");
      const { name } = c.req.valid("json");
      try {
        const project = await ownProject(projectId, me);
        if (!project) return c.json({ error: "not-found" }, 404);
        const data = await db
          .insert(projectVersions)
          .values({
            projectId,
            userId: me,
            name,
            json: project.json,
            width: project.width,
            height: project.height,
            thumbnailUrl: project.thumbnailUrl,
            createdAt: new Date(),
          })
          // Il disegno NON torna indietro: il client l'ha appena mandato lui.
          .returning({
            id: projectVersions.id,
            name: projectVersions.name,
            width: projectVersions.width,
            height: projectVersions.height,
            thumbnailUrl: projectVersions.thumbnailUrl,
            createdAt: projectVersions.createdAt,
          });
        return c.json({ data: data[0] }, 201);
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  .patch(
    "/projects/:projectId/versions/:versionId",
    verifyAuth(),
    zValidator("param", z.object({ projectId: z.string(), versionId: z.string() })),
    zValidator("json", z.object({ name: z.string().trim().min(1).max(80) })),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const { projectId, versionId } = c.req.valid("param");
      // Il controllo di proprieta' passa dal PROGETTO, non dalla versione: e'
      // il progetto che ha un padrone, e chiederlo con `ownsProject` costa un
      // id invece del disegno intero (le due letture del 27/7, in cima).
      if (!(await ownsProject(projectId, me))) return c.json({ error: "not-found" }, 404);
      const { name } = c.req.valid("json");
      try {
        const data = await db
          .update(projectVersions)
          .set({ name })
          .where(and(
            eq(projectVersions.id, versionId),
            eq(projectVersions.projectId, projectId),
          ))
          .returning({
            id: projectVersions.id,
            name: projectVersions.name,
            width: projectVersions.width,
            height: projectVersions.height,
            thumbnailUrl: projectVersions.thumbnailUrl,
            createdAt: projectVersions.createdAt,
          });
        return data[0] ? c.json({ data: data[0] }) : c.json({ error: "not-found" }, 404);
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  .get(
    "/projects/:projectId/versions/:versionId/content",
    verifyAuth(),
    zValidator("param", z.object({ projectId: z.string(), versionId: z.string() })),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const { projectId, versionId } = c.req.valid("param");
      // La lettura piu' pesante del modulo: un disegno puo' pesare megabyte, e
      // il traffico verso il database e' gia' costato la sospensione del piano
      // gratuito una volta (26/7). Il client tiene in memoria le versioni gia'
      // lette, quindi un confronto normale costa DUE letture: questo tetto non
      // lo sfiora nessuno che stia lavorando, e ferma un ciclo impazzito.
      const ip = getClientIp(c.req.raw.headers);
      const rate = consumeRateLimit(`version-read:${me}:${ip}`, 120, 60 * 60_000);
      if (!rate.allowed) {
        c.header("Retry-After", String(rate.retryAfter));
        return c.json({ error: "rate-limit" }, 429);
      }
      if (!(await ownsProject(projectId, me))) return c.json({ error: "not-found" }, 404);
      try {
        // egress-ok: e' il confronto visuale, e il disegno E' il dato chiesto.
        // Si prendono le colonne una per una lo stesso — `select()` nudo
        // porterebbe via anche `userId` e `thumbnailUrl`, che al confronto non
        // servono e che nessuno si accorgerebbe di aver spedito.
        const versions = await db
          .select({
            id: projectVersions.id,
            name: projectVersions.name,
            json: projectVersions.json,
            width: projectVersions.width,
            height: projectVersions.height,
            createdAt: projectVersions.createdAt,
          })
          .from(projectVersions)
          .where(and(
            eq(projectVersions.id, versionId),
            eq(projectVersions.projectId, projectId),
          ))
          .limit(1);
        return versions[0]
          ? c.json({ data: versions[0] })
          : c.json({ error: "not-found" }, 404);
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  .post(
    "/projects/:projectId/versions/:versionId/restore",
    verifyAuth(),
    zValidator("param", z.object({ projectId: z.string(), versionId: z.string() })),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const { projectId, versionId } = c.req.valid("param");
      const current = await ownProject(projectId, me);
      if (!current) return c.json({ error: "not-found" }, 404);
      try {
        // egress-ok: ripristina una versione, e il disegno E' il dato richiesto.
        const versions = await db.select().from(projectVersions).where(and(
          eq(projectVersions.id, versionId), eq(projectVersions.projectId, projectId),
        )).limit(1);
        const version = versions[0];
        if (!version) return c.json({ error: "not-found" }, 404);
        // Prima di sostituire il contenuto, salva automaticamente lo stato
        // corrente: anche un ripristino è sempre reversibile.
        await db.insert(projectVersions).values({
          projectId,
          userId: me,
          name: `Before restore ${new Date().toISOString().slice(0, 16).replace("T", " ")}`,
          json: current.json,
          width: current.width,
          height: current.height,
          thumbnailUrl: current.thumbnailUrl,
          createdAt: new Date(),
        });
        const data = await db.update(projects).set({
          json: version.json,
          width: version.width,
          height: version.height,
          thumbnailUrl: version.thumbnailUrl,
          updatedAt: new Date(),
        }).where(and(eq(projects.id, projectId), eq(projects.userId, me))).returning();
        return c.json({ data: data[0] });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  // Link cliente: accesso senza account, limitato al solo snapshot visivo.
  .get(
    "/review/:token",
    zValidator("param", z.object({ token: z.string().min(20).max(200) })),
    async (c) => {
      try {
        const { token } = c.req.valid("param");
        const link = await activeLink(token);
        if (!link) return c.json({ error: "expired" }, 404);
        const project = await db.select({
          id: projects.id,
          name: projects.name,
          width: projects.width,
          height: projects.height,
          thumbnailUrl: projects.thumbnailUrl,
          updatedAt: projects.updatedAt,
        }).from(projects).where(eq(projects.id, link.projectId)).limit(1);
        if (!project[0]) return c.json({ error: "expired" }, 404);
        const [comments, states, versions] = await Promise.all([
          db.select().from(reviewComments).where(eq(reviewComments.projectId, link.projectId)).orderBy(asc(reviewComments.createdAt)),
          db.select().from(projectReviewStates).where(eq(projectReviewStates.projectId, link.projectId)).limit(1),
          // ── VOCE 268: le versioni per il confronto prima/dopo ── solo le
          // colonne leggere (mai il json del disegno: megabyte inutili a chi
          // commenta), le più recenti, con un tetto.
          db.select({
            id: projectVersions.id,
            name: projectVersions.name,
            thumbnailUrl: projectVersions.thumbnailUrl,
            createdAt: projectVersions.createdAt,
          }).from(projectVersions)
            .where(eq(projectVersions.projectId, link.projectId))
            .orderBy(desc(projectVersions.createdAt))
            .limit(12),
        ]);
        return c.json({
          project: project[0],
          role: link.role,
          expiresAt: link.expiresAt,
          comments,
          versions,
          review: states[0] ?? { status: "in_review", actorName: null },
        });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  .post(
    "/review/:token/comments",
    zValidator("param", z.object({ token: z.string().min(20).max(200) })),
    zValidator("json", z.object({
      guestName: z.string().trim().min(2).max(80),
      text: z.string().trim().min(1).max(4_000),
      x: z.number().int().min(0).max(10_000).nullable().optional(),
      y: z.number().int().min(0).max(10_000).nullable().optional(),
      // ── VOCE 268: l'ancora ad AREA ── larghezza e altezza nella stessa
      // scala di x/y. Un'area senza x/y non ha senso e si rifiuta.
      w: z.number().int().min(1).max(10_000).nullable().optional(),
      h: z.number().int().min(1).max(10_000).nullable().optional(),
      // La RISPOSTA: punta a un commento radice dello stesso progetto. Una
      // risposta a una risposta si aggancia alla radice: i filoni restano
      // piatti e leggibili.
      parentCommentId: z.string().max(100).optional(),
    })),
    async (c) => {
      const { token } = c.req.valid("param");
      const link = await activeLink(token).catch(() => null);
      if (!link) return c.json({ error: "expired" }, 404);
      if (link.role === "viewer") return c.json({ error: "forbidden" }, 403);
      const ip = getClientIp(c.req.raw.headers);
      const rate = consumeRateLimit(`review-comment:${link.id}:${ip}`, 30, 15 * 60_000);
      if (!rate.allowed) return c.json({ error: "rate-limit" }, 429);
      try {
        const input = c.req.valid("json");
        // La risposta deve puntare a un commento VERO dello stesso progetto,
        // e si aggancia sempre alla RADICE del filone: l'ancora visiva resta
        // quella del primo commento.
        let parentRoot: string | null = null;
        if (input.parentCommentId) {
          const padri = await db
            .select({ id: reviewComments.id, parent: reviewComments.parentCommentId })
            .from(reviewComments)
            .where(and(
              eq(reviewComments.id, input.parentCommentId),
              eq(reviewComments.projectId, link.projectId),
            ))
            .limit(1);
          if (!padri[0]) return c.json({ error: "parent-not-found" }, 404);
          parentRoot = padri[0].parent ?? padri[0].id;
        }
        const haAncoraPunto = input.x !== null && input.x !== undefined &&
          input.y !== null && input.y !== undefined;
        const data = await db.insert(reviewComments).values({
          projectId: link.projectId,
          shareId: link.id,
          guestName: input.guestName,
          text: input.text,
          x: input.x ?? null,
          y: input.y ?? null,
          // L'area solo se c'è il punto: w/h senza x/y sarebbero un rettangolo
          // senza origine, cioè un difetto silenzioso a schermo.
          w: haAncoraPunto ? input.w ?? null : null,
          h: haAncoraPunto ? input.h ?? null : null,
          parentCommentId: parentRoot,
          status: "open",
          createdAt: new Date(),
          updatedAt: new Date(),
        }).returning();
        return c.json({ data: data[0] }, 201);
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  .patch(
    "/review/:token/status",
    zValidator("param", z.object({ token: z.string().min(20).max(200) })),
    zValidator("json", z.object({
      guestName: z.string().trim().min(2).max(80),
      status: z.enum(["changes_requested", "approved"]),
    })),
    async (c) => {
      const { token } = c.req.valid("param");
      const link = await activeLink(token).catch(() => null);
      if (!link) return c.json({ error: "expired" }, 404);
      if (link.role !== "approver") return c.json({ error: "forbidden" }, 403);
      try {
        const { guestName, status } = c.req.valid("json");
        await db.execute(sql`
          INSERT INTO "project_review_state" ("projectId", "status", "actorName", "updatedAt")
          VALUES (${link.projectId}, ${status}, ${guestName}, now())
          ON CONFLICT ("projectId") DO UPDATE
          SET "status" = EXCLUDED."status", "actorName" = EXCLUDED."actorName",
              "updatedAt" = now()
        `);
        return c.json({ data: { status, actorName: guestName } });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  // ───────────────────────────────────────────────────────────────────────────
  // VOCE 134 — TAPPA A: IL SONDAGGIO CON FUSIONE (disegno del 25/8)
  //
  // Il sondaggio NON decide niente: ogni client consegna le sue operazioni e
  // chiede «cosa c'è dopo il mio orologio?». La convergenza la fa il nucleo
  // (`progetto-collaborativo.ts`) dentro ogni client; qui c'è solo il registro
  // ordinato (`seq`) e i due cancelli:
  //  · l'identità è ALLA FONTE: `autore` lo scrive la sessione, mai il corpo
  //    della richiesta;
  //  · i permessi sono ALLA FONTE: un'operazione di chi non può scrivere
  //    (`can(ruolo, "edit")` falso) NON entra nella storia — quindi non può
  //    vincere una fusione dopo una riconnessione. Non spostare a valle.
  //  · l'id dell'operazione è unico: rimandare dopo una riconnessione non
  //    duplica (`ON CONFLICT DO NOTHING`).
  // ⚠️ Egress (26/7): la lettura risponde SOLO le operazioni dopo il cursore
  // dichiarato, mai il disegno intero. Una risposta vuota è pochi byte.
  // ───────────────────────────────────────────────────────────────────────────
  .post(
    "/projects/:projectId/ops",
    verifyAuth(),
    zValidator("param", z.object({ projectId: z.string().min(1).max(100) })),
    zValidator(
      "json",
      z.object({
        ops: z
          .array(
            z.object({
              id: z.string().min(1).max(100),
              clock: z.number().int().min(1).max(1_000_000_000),
              oggetto: z.string().min(1).max(200),
              campo: z.string().min(1).max(100),
              valore: z.unknown(),
            }),
          )
          .min(1)
          .max(200),
      }),
    ),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const { projectId } = c.req.valid("param");
      if (eProgettoDemo(projectId)) return c.json({ error: "not-found" }, 404);
      const ip = getClientIp(c.req.raw.headers);
      // Un giro di sondaggio ogni 2-3 s consegna al più una volta per giro:
      // ~24 richieste al minuto per scheda. Il tetto lascia spazio a due
      // schede dello stesso utente e ferma un ciclo impazzito.
      const rate = consumeRateLimit(`collab-ops:${me}:${ip}`, 120, 60_000);
      if (!rate.allowed) {
        c.header("Retry-After", String(rate.retryAfter));
        return c.json({ error: "rate-limit" }, 429);
      }
      try {
        const { ops } = c.req.valid("json");
        const righe = ops.map((op) => ({
          id: op.id,
          projectId,
          autore: me,
          clock: op.clock,
          oggetto: op.oggetto,
          campo: op.campo,
          valore: JSON.stringify(op.valore ?? null),
        }));
        // Il valore viaggia serializzato: un `crea` porta l'oggetto intero,
        // ma mai megabyte — il disegno intero resta al salvataggio normale.
        if (righe.some((r) => r.valore.length > 50_000)) {
          return c.json({ error: "too-large" }, 413);
        }
        // ── ⚠️ IL PERMESSO SI LEGGE E L'OPERAZIONE SI SCRIVE NELLA STESSA
        // TRANSAZIONE, SOTTO IL LUCCHETTO DEL PROGETTO (corsa 3, tranche 0
        // della 248, 3/9). Prima qui c'erano diciotto righe fra `projectRole`
        // — letto con `db`, cioe' su un'altra connessione — e l'INSERT, e in
        // tutto il file «transaction» compariva zero volte: una revoca arrivata
        // in mezzo trovava l'operazione gia' scritta, e nel registro delle
        // operazioni una riga RESTA (lezione della voce 229). Il disegno della
        // 248 promette «le operazioni in transito sono respinte con il batch»:
        // adesso e' vero, perche' chi revoca prende lo STESSO lucchetto
        // (`project-team.ts`) e quindi aspetta, o arriva prima e il ruolo non
        // c'e' piu'. Stesso idioma di `contatti-store.ts` e delle corse 1 e 2.
        await ensureTables();
        const connessione = await getDbTx();
        const esito = await connessione.transaction(async (tx) => {
          await tx.execute(sql`
            SELECT pg_advisory_xact_lock(hashtext(${chiaveLucchettoProgetto(projectId)}))
          `);
          const ruolo = await projectRoleIn(tx, projectId, me);
          if (!ruolo || !can(ruolo, "view")) return "not-found" as const;
          if (!can(ruolo, "edit")) return "forbidden" as const;
          // Una riga per operazione, con l'idempotenza sull'id: rimandare dopo
          // una riconnessione non duplica, come prima. (Su UNA riga: il banco
          // finto della voce 134 legge l'INSERT con un'espressione che non
          // attraversa gli a capo.)
          for (const r of righe) {
            await tx.execute(
              sql`INSERT INTO "project_ops" ("id", "projectId", "autore", "clock", "oggetto", "campo", "valore") VALUES (${r.id}, ${r.projectId}, ${r.autore}, ${r.clock}, ${r.oggetto}, ${r.campo}, ${r.valore}) ON CONFLICT ("id") DO NOTHING`,
            );
          }
          return "scritte" as const;
        });
        if (esito === "not-found") return c.json({ error: "not-found" }, 404);
        if (esito === "forbidden") return c.json({ error: "forbidden" }, 403);
        return c.json({ data: { ricevute: righe.length } }, 201);
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  .get(
    "/projects/:projectId/ops",
    verifyAuth(),
    zValidator("param", z.object({ projectId: z.string().min(1).max(100) })),
    zValidator("query", z.object({ after: z.coerce.number().int().min(0).default(0) })),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const { projectId } = c.req.valid("param");
      if (eProgettoDemo(projectId)) return c.json({ error: "not-found" }, 404);
      const ip = getClientIp(c.req.raw.headers);
      const rate = consumeRateLimit(`collab-poll:${me}:${ip}`, 120, 60_000);
      if (!rate.allowed) {
        c.header("Retry-After", String(rate.retryAfter));
        return c.json({ error: "rate-limit" }, 429);
      }
      try {
        const ruolo = await projectRole(projectId, me);
        // Chi non ha nessun ruolo non sa nemmeno che il progetto esiste.
        if (!ruolo || !can(ruolo, "view")) return c.json({ error: "not-found" }, 404);
        const { after } = c.req.valid("query");
        const adesso = new Date();
        const nome = String(c.get("authUser").token?.name ?? "");
        await db
          .insert(projectPresence)
          .values({ projectId, userId: me, nome, lastSeenAt: adesso })
          .onConflictDoUpdate({
            target: [projectPresence.projectId, projectPresence.userId],
            set: { nome, lastSeenAt: adesso },
          });
        const [righe, presenze] = await Promise.all([
          db
            .select({
              seq: projectOps.seq,
              id: projectOps.id,
              autore: projectOps.autore,
              clock: projectOps.clock,
              oggetto: projectOps.oggetto,
              campo: projectOps.campo,
              valore: projectOps.valore,
            })
            .from(projectOps)
            .where(and(eq(projectOps.projectId, projectId), gt(projectOps.seq, after)))
            .orderBy(asc(projectOps.seq))
            .limit(500),
          db
            .select({ userId: projectPresence.userId, nome: projectPresence.nome })
            .from(projectPresence)
            .where(
              and(
                eq(projectPresence.projectId, projectId),
                gt(projectPresence.lastSeenAt, new Date(adesso.getTime() - 10_000)),
              ),
            ),
        ]);
        const ops = righe.map((r) => ({
          seq: r.seq,
          id: r.id,
          autore: r.autore,
          clock: r.clock,
          oggetto: r.oggetto,
          campo: r.campo,
          valore: JSON.parse(r.valore) as unknown,
        }));
        const cursore = ops.length ? ops[ops.length - 1].seq : after;
        return c.json({ data: { ops, cursore, presenti: presenze, me, ruolo } });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  );

  return app;
};

export default creaApp();
