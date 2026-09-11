// ─────────────────────────────────────────────────────────────────────────────
// COMMUNITY PLANNER — LE ROTTE (voce 125).
//
// La galleria e' pubblica in lettura; preferire e segnalare richiedono una
// sessione; moderare richiede il ruolo. Le superfici stanno insieme perche'
// condividono un solo accesso ai dati, e quell'accesso ARRIVA DA FUORI:
// `createPlannerCommunityApp` prende il gateway, cosi' le prove chiamano le
// rotte vere senza database — ed e' lo stesso schema che permette di puntarle
// a un PostgreSQL locale quando serve provare le transazioni.
//
// ⚠️ La copia (`POST /gallery/:id/copy`) NON e' qui: tocca quote, transazioni e
// contatori idempotenti, e resta in `planner-styles.ts`, montata PRIMA di
// questo modulo. Se passasse dopo, `/:publicationId` la intercetterebbe.
// ─────────────────────────────────────────────────────────────────────────────

import { z } from "zod";
import { Hono, type Context } from "hono";
import { getAuthUser, verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { adminAuthUserId, allowAdminRead, type AdminContext } from "@/lib/server/admin-auth";
import { optionalSocialUserId, socialMutationLimit } from "@/lib/server/social-api-helpers";
import {
  PLANNER_COMMUNITY_MODERATION_ACTIONS,
  PLANNER_COMMUNITY_REPORT_DETAILS_MAX,
  PLANNER_COMMUNITY_REPORT_REASONS,
  collectPlannerCommunityPage,
  decodePlannerGalleryCursor,
  foldPlannerSearch,
  plannerCommunityCardResponse,
  plannerCommunityPageSize,
  plannerSearchPattern,
  type PlannerCommunityGateway,
} from "@/lib/server/planner-community";
import { plannerCommunityDbGateway } from "@/lib/server/planner-community-db";

const me = (c: { get: (key: "authUser") => { token?: { id?: string } } }) =>
  c.get("authUser").token?.id ?? null;

const unavailable = (c: Context) => c.json({ error: "unavailable" }, 503);

const reportBody = z.object({
  reason: z.enum(PLANNER_COMMUNITY_REPORT_REASONS),
  details: z.string().trim().max(PLANNER_COMMUNITY_REPORT_DETAILS_MAX).optional(),
});

const moderationBody = z.object({
  action: z.enum(PLANNER_COMMUNITY_MODERATION_ACTIONS),
  reason: z.string().trim().min(1).max(280),
});

/**
 * Chi puo' moderare. Iniettabile per lo stesso motivo del gateway, e dal 17/8
 * (voce 157) il motivo e' diventato stringente: `allowAdminRead` interroga il
 * database due volte — il ruolo di chi chiede e se un superuser esista gia' —
 * e senza database risponde «no» a chiunque. In produzione e' giusto (non si
 * apre una porta per un dubbio); dentro una prova senza Postgres rende la
 * porta chiusa per tutti, e «l'estraneo non entra» passerebbe VERDE senza
 * aver misurato niente. Iniettandola, le prove valutano la tavola di verita'
 * vera — `puoEntrareNelPannello` — sui casi che contano.
 */
export type PlannerCommunityModerationGuard = (c: AdminContext) => Promise<boolean>;

export const createPlannerCommunityApp = (
  gateway: PlannerCommunityGateway = plannerCommunityDbGateway,
  puoModerare: PlannerCommunityModerationGuard = allowAdminRead,
) =>
  new Hono()
    .get("/", async (c) => {
      const cursoreGrezzo = c.req.query("cursor");
      const cursor = cursoreGrezzo ? decodePlannerGalleryCursor(cursoreGrezzo) : null;
      // ⚠️ Un cursore che non capiamo si dichiara. Ripartire in silenzio da
      // pagina uno rimostra le stesse schede senza che nessuno se ne accorga.
      if (cursoreGrezzo && !cursor) return c.json({ error: "invalid-cursor" }, 400);

      const limit = plannerCommunityPageSize(c.req.query("limit"));
      const grezza = c.req.query("q");
      const search = foldPlannerSearch(grezza) || null;
      const pattern = plannerSearchPattern(grezza);
      // La lettura resta pubblica: la sessione serve solo a sapere se CHI
      // GUARDA ha gia' messo la scheda fra i preferiti.
      const viewerId = await optionalSocialUserId(c);
      try {
        const pagina = await collectPlannerCommunityPage(
          (da) => gateway.list({ search, pattern, limit, cursor: da, viewerId }),
          limit,
          cursor,
        );
        return c.json({
          data: pagina.items.map(plannerCommunityCardResponse),
          nextCursor: pagina.nextCursor,
          query: search,
          // ⚠️ Un salto dichiarato: senza questo numero una pagina piu' corta
          // del previsto sembra semplicemente una galleria piu' piccola.
          skipped: pagina.skipped,
        });
      } catch {
        return unavailable(c);
      }
    })

    .get("/:publicationId", async (c) => {
      try {
        const viewerId = await optionalSocialUserId(c);
        const riga = await gateway.find(c.req.param("publicationId"), viewerId);
        if (!riga || riga.publication.style === null) {
          return c.json({ error: "not-found" }, 404);
        }
        return c.json({ data: plannerCommunityCardResponse(riga) });
      } catch {
        return unavailable(c);
      }
    })

    // ── PREFERITI ────────────────────────────────────────────────────────────
    .post("/:publicationId/favorite", verifyAuth(), async (c) => {
      const userId = me(c);
      if (!userId) return c.json({ error: "Unauthorized" }, 401);
      try {
        const esito = await gateway.setFavorite(c.req.param("publicationId"), userId, true);
        return esito ? c.json({ ok: true, ...esito }) : c.json({ error: "not-found" }, 404);
      } catch {
        return unavailable(c);
      }
    })

    .delete("/:publicationId/favorite", verifyAuth(), async (c) => {
      const userId = me(c);
      if (!userId) return c.json({ error: "Unauthorized" }, 401);
      try {
        const esito = await gateway.setFavorite(c.req.param("publicationId"), userId, false);
        return esito ? c.json({ ok: true, ...esito }) : c.json({ error: "not-found" }, 404);
      } catch {
        return unavailable(c);
      }
    })

    // ── SEGNALARE ────────────────────────────────────────────────────────────
    .post("/:publicationId/report", verifyAuth(), zValidator("json", reportBody), async (c) => {
      const userId = me(c);
      if (!userId) return c.json({ error: "Unauthorized" }, 401);
      const tetto = await socialMutationLimit("report", userId);
      if (tetto) return c.json(tetto, 429);

      const publicationId = c.req.param("publicationId");
      const { reason, details } = c.req.valid("json");
      try {
        // Una pubblicazione ritirata o inesistente non e' un bersaglio: aprire
        // una pratica su di essa metterebbe in coda un id che non porta a
        // niente.
        const riga = await gateway.find(publicationId);
        if (!riga) return c.json({ error: "not-found" }, 404);
        const esito = await gateway.addReport({
          publicationId,
          reporterId: userId,
          reason,
          details: details?.trim() || null,
          authorId: riga.publication.authorId,
          title: riga.publication.title,
        });
        return c.json({ ok: true, reported: true, duplicate: esito === "duplicate" });
      } catch {
        return unavailable(c);
      }
    })

    // ── MODERARE ─────────────────────────────────────────────────────────────
    // La guardia sta PRIMA del validatore: a chi non e' autorizzato si risponde
    // 401 anche quando il corpo e' malfatto, senza raccontargli la forma attesa.
    .post(
      "/:publicationId/moderate",
      async (c, next) => {
        // ⚠️ L'identita si cattura QUI, prima del validatore: `getAuthUser`
        // ricostruisce la Request, e su una POST il cui corpo e gia stato
        // letto il runtime lancia. E lo stesso ordine che `admin.ts` documenta.
        let auth: unknown = null;
        try {
          auth = await getAuthUser(c);
        } catch {
          auth = null;
        }
        (c as unknown as { set(key: "authUser", value: unknown): void }).set("authUser", auth);
        if (!(await puoModerare(c as unknown as AdminContext))) {
          return c.json({ error: "Unauthorized" }, 401);
        }
        await next();
      },
      zValidator("json", moderationBody),
      async (c) => {
        const publicationId = c.req.param("publicationId");
        const { action, reason } = c.req.valid("json");
        try {
          // Con la chiave segreta non c'e una persona in sessione: il registro
          // lo dice, invece di attribuire l'azione a nessuno.
          const chi = adminAuthUserId(
            (c as unknown as { get(key: "authUser"): unknown }).get("authUser"),
          ) ?? "admin-key";
          // ⚠️ UNA sola chiamata: stato, revisione e registro stanno nella
          // stessa transazione. Quando erano due, un registro non scritto
          // lasciava una scheda ritirata senza traccia — e il ritentativo
          // faceva scivolare la revisione con cui l'autore ritira la propria.
          const esito = await gateway.moderate({
            publicationId,
            withdrawn: action === "withdraw",
            actorId: chi,
            action,
            reason,
          });
          if (!esito) return c.json({ error: "not-found" }, 404);
          return c.json({ ok: true, action, data: esito });
        } catch {
          return unavailable(c);
        }
      },
    );

export default createPlannerCommunityApp;
