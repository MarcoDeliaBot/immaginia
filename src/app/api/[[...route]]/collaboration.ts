import { createHash, randomBytes } from "node:crypto";

import { z } from "zod";
import { Hono, type Context } from "hono";
import { and, asc, desc, eq, gt, isNull, sql, type SQL } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { verifyAuth } from "@hono/auth-js";
import { getCookie, setCookie } from "hono/cookie";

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
  NOME_COOKIE_OSPITE,
  SENZA_SCADENZA_LINK_EDITOR,
  etichettaPresenzaOspite,
  identitaOspite,
  nomeOspite,
  nuovaSessioneOspite,
  NOME_VERSIONE_OSPITE,
  decidiIngressoOspite,
  sessioneOspiteValida,
} from "@/features/collaborazione/ospite";
import {
  projectOps,
  projectPresence,
  projectReviewStates,
  projects,
  projectShareLinks,
  projectVersions,
  reviewComments,
} from "@/db/schema";
import { getClientIp } from "@/lib/rate-limit";
import { consumeRateLimitCondiviso } from "@/lib/rate-limit-condiviso";
import { ensureCollaborationTables } from "@/db/ensure-product-tables";
import { can, isProjectRole, type ProjectRole } from "@/lib/project-workflow";
import { rowsOf } from "@/lib/server/sql-rows";
import { recordReviewDecision, ReviewDecisionError, reviewRevision, reviewState } from "@/lib/server/review-receipts";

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
      // 394: le versioni di collaborazione ricordano l'intenzione
      unitaMisura: projects.unitaMisura,
      dpi: projects.dpi,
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

/** Il lotto di operazioni, uguale per membri e ospiti: 200 al massimo, id e clock obbligatori. */
const SCHEMA_LOTTO_OPS = z.object({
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
});

const SCHEMA_TOKEN = z.object({ token: z.string().min(20).max(200) });

/**
 * Il piano del PROPRIETARIO di un link, con una cache di 60 s (il disegno la
 * tollera: il cancello del piano non ha bisogno della precisione al secondo,
 * mentre la revoca si' — e quella non si cacha). Un piano non leggibile NON
 * e' gratis: torna `null`, e la rotta risponde 503.
 */
const CACHE_PIANO_MS = 60_000;
const cachePiano = new Map<string, { piano: Piano; a: number }>();
const pianoDelProprietarioConCache = async (
  leggi: (userId: string) => Promise<Piano>,
  userId: string,
): Promise<Piano | null> => {
  const voce = cachePiano.get(userId);
  if (voce && Date.now() - voce.a < CACHE_PIANO_MS) return voce.piano;
  try {
    const piano = await leggi(userId);
    cachePiano.set(userId, { piano, a: Date.now() });
    return piano;
  } catch (errore) {
    if (errore instanceof PianoNonDisponibileError) return null;
    throw errore;
  }
};

/**
 * L'unico modo di entrare da ospite. In ordine: gettone vivo (`activeLink`:
 * revoca, scadenza, demo → 404), ruolo `editor` (→ 403), interruttore della
 * finestra acceso (→ 403 `editor-links-off`), proprietario pagante (cache 60 s;
 * gratis → 403 `plan-required`, il link DEGRADA senza `revokedAt`; illeggibile
 * → 503), rate-limit per link+IP (→ 429). Poi la sessione: dal cookie
 * httpOnly legato al percorso del link, o emessa adesso.
 */
const ospiteDalLink = async (
  c: Context,
  token: string,
  secchiello: string,
  alMinuto: number,
): Promise<
  | { ok: false; stato: 403 | 404 | 429 | 503; errore: string }
  | { ok: true; link: { id: string; projectId: string; userId: string; role: string }; me: string }
> => {
  const link = await activeLink(token).catch(() => null);
  // UNA decisione per tutte le porte (anche quella di caricamento, che non
  // e' Hono): gli ingredienti si raccolgono qui, la regola sta in ospite.ts.
  const accesa = link ? await condivisioneModificabile() : false;
  const piano = link && accesa ? await pianoDelProprietarioConCache((userId) => pianoDelProprietario(userId), link.userId) : null;
  const esito = decidiIngressoOspite({ link, accesa, piano });
  if (!esito.ok) return esito;
  if (!link) return { ok: false, stato: 404, errore: "expired" };
  const ip = getClientIp(c.req.raw.headers);
  const rate = await consumeRateLimitCondiviso(`${secchiello}:${link.id}:${ip}`, alMinuto, 60_000, getDbTxProduzione);
  if (!rate.allowed) {
    c.header("Retry-After", String(rate.retryAfter));
    return { ok: false, stato: 429, errore: "rate-limit" };
  }
  let sessione = getCookie(c, NOME_COOKIE_OSPITE);
  if (!sessioneOspiteValida(sessione)) {
    sessione = nuovaSessioneOspite();
    setCookie(c, NOME_COOKIE_OSPITE, sessione, {
      httpOnly: true,
      sameSite: "Lax",
      secure: c.req.url.startsWith("https://"),
      // Legato al percorso del link: un altro link, un'altra sessione.
      path: `/api/collaboration/review/${encodeURIComponent(token)}`,
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return { ok: true, link: { id: link.id, projectId: link.projectId, userId: link.userId, role: link.role }, me: identitaOspite(link.id, sessione) };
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
      const rate = await consumeRateLimitCondiviso(`share-link:${me}:${ip}`, 20, 60 * 60_000, getDbTxProduzione);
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
        // Il link `editor` NON scade (decisione di Marco del 2/9): vive finche'
        // il proprietario non lo spegne. La colonna e' NOT NULL e non si migra:
        // una data oltre ogni orizzonte, con un nome, in un posto solo.
        const expiresAt = role === "editor" ? SENZA_SCADENZA_LINK_EDITOR : new Date(Date.now() + expiresDays * 86_400_000);
        // Ogni invio in revisione congela automaticamente una versione.
        await db.insert(projectVersions).values({
          projectId,
          userId: me,
          name: `Review ${new Date().toISOString().slice(0, 16).replace("T", " ")}`,
          json: project.json,
          width: project.width,
          height: project.height,
          thumbnailUrl: project.thumbnailUrl,
          unitaMisura: project.unitaMisura,
          dpi: project.dpi,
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
            lastUsedAt: projectShareLinks.lastUsedAt,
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
          review: await reviewState((q) => db.execute(q), projectId,
            reviewRevision(project, createHash("sha256").update(project.json).digest("hex")), states[0]?.status ?? "draft"),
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
        // ⚠️ LA REVOCA PRENDE LO STESSO LUCCHETTO DELLE SCRITTURE (voce 248,
        // tranche 1): un ospite che sta consegnando in quell'istante o finisce
        // prima, o trova il link spento. Idempotente: rispegnere un link
        // gia' spento non sposta la data.
        const connessione = await getDbTx();
        const revocato = await connessione.transaction(async (tx) => {
          await tx.execute(sql`
            SELECT pg_advisory_xact_lock(hashtext(${chiaveLucchettoProgetto(projectId)}))
          `);
          const righe = rowsOf(await tx.execute(
            sql`UPDATE "project_share_link" SET "revokedAt" = COALESCE("revokedAt", now()) WHERE "id" = ${id} AND "projectId" = ${projectId} AND "userId" = ${me} RETURNING "id"`,
          ));
          return righe[0] ? { id: String(righe[0].id) } : null;
        });
        if (!revocato) return c.json({ error: "not-found" }, 404);
        return c.json({ data: revocato });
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
      const rate = await consumeRateLimitCondiviso(`version-create:${me}:${ip}`, 30, 60 * 60_000, getDbTxProduzione);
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
            unitaMisura: project.unitaMisura,
            dpi: project.dpi,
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
      const rate = await consumeRateLimitCondiviso(`version-read:${me}:${ip}`, 120, 60 * 60_000, getDbTxProduzione);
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
      c.header("Cache-Control", "private, no-store");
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
          contentDigest: sql<string>`encode(sha256(convert_to(${projects.json}, 'UTF8')), 'hex')`,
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
        const { contentDigest, ...visualProject } = project[0];
        return c.json({
          project: visualProject,
          role: link.role,
          expiresAt: link.expiresAt,
          comments,
          versions,
          review: await reviewState((q) => db.execute(q), link.projectId,
            reviewRevision(visualProject, contentDigest), states[0]?.status),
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
      const rate = await consumeRateLimitCondiviso(`review-comment:${link.id}:${ip}`, 30, 15 * 60_000, getDbTxProduzione);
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
      revision: z.string().regex(/^[a-f0-9]{64}$/),
    })),
    async (c) => {
      const { token } = c.req.valid("param");
      const link = await activeLink(token).catch(() => null);
      if (!link) return c.json({ error: "expired" }, 404);
      if (link.role !== "approver") return c.json({ error: "forbidden" }, 403);
      try {
        const { guestName, status, revision } = c.req.valid("json");
        const rate = await consumeRateLimitCondiviso(`review-decision:${link.id}:${getClientIp(c.req.raw.headers)}`, 20, 60 * 60_000,
          async () => ({ execute: async (q) => ({ rows: rowsOf<Record<string, unknown>>(await db.execute(q)) }) }));
        if (!rate.allowed) {
          c.header("Retry-After", String(rate.retryAfter));
          return c.json({ error: "rate-limit" }, 429);
        }
        const connection = await getDbTx();
        const receipt = await connection.transaction((tx) => recordReviewDecision((q) => tx.execute(q), {
          projectId: link.projectId, tokenHash: hashToken(token), guestName, status, revision,
        }));
        return c.json({ data: receipt });
      } catch (error) {
        if (error instanceof ReviewDecisionError) return c.json({ error: error.code }, error.status);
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
  // ── IL DECLASSAMENTO (voce 248, tranche 1): «revoca e ricrea» cambia il
  // link a tutti, che e' esattamente cio' che la voce vieta. Qui si cambia
  // SOLO il ruolo della riga, sotto il lucchetto del progetto: per un ospite
  // che scrive e' una revoca parziale (editor → commenter), immediata.
  .patch(
    "/projects/:projectId/links/:id",
    verifyAuth(),
    zValidator("param", z.object({ projectId: z.string().min(1).max(100), id: z.string().min(1).max(100) })),
    zValidator("json", z.object({ role: z.enum(["viewer", "commenter", "approver", "editor"]) })),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const { projectId, id } = c.req.valid("param");
      const { role } = c.req.valid("json");
      try {
        await ensureTables();
        const project = await ownProject(projectId, me);
        if (!project) return c.json({ error: "not-found" }, 404);
        if (role === "editor") {
          // Salire a `editor` passa dagli stessi due cancelli della creazione.
          if (!(await condivisioneModificabile())) return c.json({ error: ERRORE_LINK_EDITOR_SPENTO }, 403);
          let piano: Piano;
          try {
            piano = await pianoDelProprietario(me, c.get("authUser").token?.email ?? null);
          } catch (errore) {
            if (errore instanceof PianoNonDisponibileError) return c.json({ error: ERRORE_PIANO_NON_LEGGIBILE }, 503);
            throw errore;
          }
          if (piano === "gratis") return c.json({ error: ERRORE_PIANO_RICHIESTO }, 403);
        }
        const connessione = await getDbTx();
        const aggiornato = await connessione.transaction(async (tx) => {
          await tx.execute(sql`
            SELECT pg_advisory_xact_lock(hashtext(${chiaveLucchettoProgetto(projectId)}))
          `);
          const righe = rowsOf(await tx.execute(
            sql`UPDATE "project_share_link" SET "role" = ${role} WHERE "id" = ${id} AND "projectId" = ${projectId} AND "userId" = ${me} AND "revokedAt" IS NULL RETURNING "id", "role"`,
          ));
          return righe[0] ? { id: String(righe[0].id), role: String(righe[0].role) } : null;
        });
        if (!aggiornato) return c.json({ error: "not-found" }, 404);
        return c.json({ data: aggiornato });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  // ── L'OSPITE CHE MODIFICA (voce 248, tranche 1) ──────────────────────────
  // Tre rotte, e un solo modo di entrare: `ospiteDalLink`. Il gettone si
  // rivalida a OGNI richiesta (`activeLink`: revoca, scadenza, demo); il ruolo
  // dev'essere `editor`; l'interruttore della finestra dev'essere acceso; il
  // proprietario del link dev'essere pagante (cache 60 s: i link DEGRADANO,
  // non muoiono — la riga resta intatta e riparte da sola quando torna Pro).
  // L'identita' `ospite:<link>:<sessione>` la costruisce il server, dal cookie
  // httpOnly legato al percorso del link; il corpo non puo' dichiararla.
  .get(
    "/review/:token/progetto",
    zValidator("param", SCHEMA_TOKEN),
    async (c) => {
      const { token } = c.req.valid("param");
      const ingresso = await ospiteDalLink(c, token, "collab-ospite-progetto", 30);
      if (!ingresso.ok) return c.json({ error: ingresso.errore }, ingresso.stato);
      try {
        const righe = await db
          // egress-ok: e' l'apertura del progetto nell'editor dell'ospite, come /api/projects/:id per il proprietario.
          .select()
          .from(projects)
          .where(eq(projects.id, ingresso.link.projectId))
          .limit(1);
        if (!righe[0]) return c.json({ error: "expired" }, 404);
        return c.json({ data: righe[0], me: ingresso.me, link: { id: ingresso.link.id, role: ingresso.link.role } });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  .post(
    "/review/:token/ops",
    zValidator("param", SCHEMA_TOKEN),
    zValidator("json", SCHEMA_LOTTO_OPS),
    async (c) => {
      const { token } = c.req.valid("param");
      const ingresso = await ospiteDalLink(c, token, "collab-ospite-ops", 120);
      if (!ingresso.ok) return c.json({ error: ingresso.errore }, ingresso.stato);
      const { link, me } = ingresso;
      try {
        const { ops } = c.req.valid("json");
        const righe = ops.map((op) => ({
          id: op.id,
          projectId: link.projectId,
          autore: me,
          clock: op.clock,
          oggetto: op.oggetto,
          campo: op.campo,
          valore: JSON.stringify(op.valore ?? null),
        }));
        if (righe.some((r) => r.valore.length > 50_000)) return c.json({ error: "too-large" }, 413);
        await ensureTables();
        // Stessa mano della corsa 3: il gettone si RILEGGE dentro il lucchetto
        // del progetto — che la revoca e il declassamento prendono anche loro —
        // e il lotto entra tutto o non entra affatto.
        const connessione = await getDbTx();
        const esito = await connessione.transaction(async (tx) => {
          await tx.execute(sql`
            SELECT pg_advisory_xact_lock(hashtext(${chiaveLucchettoProgetto(link.projectId)}))
          `);
          const stato = rowsOf(await tx.execute(
            sql`SELECT "role", "revokedAt" FROM "project_share_link" WHERE "id" = ${link.id} LIMIT 1`,
          ))[0];
          if (!stato || (stato.revokedAt !== null && stato.revokedAt !== undefined)) return "expired" as const;
          if (stato.role !== "editor") return "forbidden" as const;
          // ── LA VERSIONE AUTOMATICA DI SICUREZZA (tranche 2, A4-bis del disegno) ──
          // Alla PRIMA scrittura di ogni sessione ospite si congela il progetto
          // com'era: un ospite autorizzato ma ostile puo' svuotarlo con
          // operazioni formalmente valide, e il proprietario deve poter tornare
          // indietro. `userId` porta la STESSA stringa dell'attribuzione,
          // `ospite:<link>:<sessione>` (colonna text, nessun vincolo verso
          // `user.id`: misurato, e per questo il vocabolario e' uno solo).
          // Nessun nome di persona: nel registro permanente resta l'id tecnico.
          const giaVersionato = rowsOf(await tx.execute(
            sql`SELECT "id" FROM "project_version" WHERE "projectId" = ${link.projectId} AND "userId" = ${me} LIMIT 1`,
          ))[0];
          if (!giaVersionato) {
            const p = rowsOf(await tx.execute(
              sql`SELECT "json", "width", "height", "thumbnailUrl" FROM "project" WHERE "id" = ${link.projectId} LIMIT 1`,
            ))[0];
            if (p) {
              await tx.execute(
                sql`INSERT INTO "project_version" ("id", "projectId", "userId", "name", "json", "width", "height", "thumbnailUrl", "createdAt") VALUES (${crypto.randomUUID()}, ${link.projectId}, ${me}, ${NOME_VERSIONE_OSPITE}, ${String(p.json ?? "")}, ${Number(p.width ?? 0)}, ${Number(p.height ?? 0)}, ${p.thumbnailUrl == null ? null : String(p.thumbnailUrl)}, now())`,
              );
            }
          }
          for (const r of righe) {
            await tx.execute(
              sql`INSERT INTO "project_ops" ("id", "projectId", "autore", "clock", "oggetto", "campo", "valore") VALUES (${r.id}, ${r.projectId}, ${r.autore}, ${r.clock}, ${r.oggetto}, ${r.campo}, ${r.valore}) ON CONFLICT ("id") DO NOTHING`,
            );
          }
          await tx.execute(sql`UPDATE "project_share_link" SET "lastUsedAt" = now() WHERE "id" = ${link.id}`);
          return "scritte" as const;
        });
        if (esito === "expired") return c.json({ error: "expired" }, 404);
        if (esito === "forbidden") return c.json({ error: "forbidden" }, 403);
        return c.json({ data: { ricevute: righe.length } }, 201);
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  .get(
    "/review/:token/ops",
    zValidator("param", SCHEMA_TOKEN),
    zValidator("query", z.object({ after: z.coerce.number().int().min(0).default(0), nome: z.string().max(200).optional() })),
    async (c) => {
      const { token } = c.req.valid("param");
      const ingresso = await ospiteDalLink(c, token, "collab-ospite-poll", 120);
      if (!ingresso.ok) return c.json({ error: ingresso.errore }, ingresso.stato);
      const { link, me } = ingresso;
      try {
        const { after, nome } = c.req.valid("query");
        const adesso = new Date();
        // Il nome scelto vive SOLO nella presenza effimera (10 s), mai nel
        // registro: un dato personale di chi non ha un account non si archivia.
        const etichetta = etichettaPresenzaOspite(nomeOspite(nome) ?? "Ospite");
        await ensureTables();
        await db
          .insert(projectPresence)
          .values({ projectId: link.projectId, userId: me, nome: etichetta, lastSeenAt: adesso })
          .onConflictDoUpdate({
            target: [projectPresence.projectId, projectPresence.userId],
            set: { nome: etichetta, lastSeenAt: adesso },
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
            .where(and(eq(projectOps.projectId, link.projectId), gt(projectOps.seq, after)))
            .orderBy(asc(projectOps.seq))
            .limit(500),
          db
            .select({ userId: projectPresence.userId, nome: projectPresence.nome })
            .from(projectPresence)
            .where(
              and(
                eq(projectPresence.projectId, link.projectId),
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
        // ⚠️ AGLI OSPITI SOLO I NOMI VISIBILI, MAI GLI IDENTIFICATIVI INTERNI
        // (difetto dell'audit, chiuso qui per costruzione): uno sconosciuto non
        // deve imparare l'id interno del proprietario. `userId` vuoto apposta:
        // il client lo usa solo per escludere se stesso, e qui e' gia' escluso.
        const presenti = presenze.filter((p) => p.userId !== me).map((p) => ({ userId: "", nome: p.nome }));
        return c.json({ data: { ops, cursore, presenti, me, ruolo: "editor" as const } });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  .post(
    "/projects/:projectId/ops",
    verifyAuth(),
    zValidator("param", z.object({ projectId: z.string().min(1).max(100) })),
    zValidator("json", SCHEMA_LOTTO_OPS),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const { projectId } = c.req.valid("param");
      if (eProgettoDemo(projectId)) return c.json({ error: "not-found" }, 404);
      const ip = getClientIp(c.req.raw.headers);
      // Un giro di sondaggio ogni 2-3 s consegna al più una volta per giro:
      // ~24 richieste al minuto per scheda. Il tetto lascia spazio a due
      // schede dello stesso utente e ferma un ciclo impazzito.
      const rate = await consumeRateLimitCondiviso(`collab-ops:${me}:${ip}`, 120, 60_000, getDbTxProduzione);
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
      const rate = await consumeRateLimitCondiviso(`collab-poll:${me}:${ip}`, 120, 60_000, getDbTxProduzione);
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
