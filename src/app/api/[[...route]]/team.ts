// ─────────────────────────────────────────────────────────────────────────────
// TEAM E BOARD DI PROGETTO — rotte (25/7).
//
// Le regole stanno in `lib/project-workflow.ts` (puro) e vengono applicate qui
// **sul server**: il client può nascondere un pulsante, ma non è lì che si
// decide chi approva. Ogni risposta di rifiuto porta con sé la ragione in
// italiano, così l'interfaccia non deve inventarla.
// ─────────────────────────────────────────────────────────────────────────────
import { z } from "zod";
import { Hono } from "hono";
import { sql } from "drizzle-orm";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { logActivity } from "@/lib/activity";
import { rowsOf } from "@/lib/server/sql-rows";
import {
  PROJECT_ROLES,
  PROJECT_STAGES,
  can,
  canChangeRole,
  canMoveStage,
  canRemoveMember,
  groupByStage,
  isProjectStage,
  nextStages,
  type ProjectRole,
} from "@/lib/project-workflow";
import { sendStageEmail, sendTeamInviteEmail } from "@/lib/send-email";
import {
  getBoardForUser,
  getProjectName,
  getStageRecipients,
  getUserContact,
  getProjectMembers,
  getProjectRole,
  getProjectStage,
  removeProjectMember,
  setProjectStage,
  upsertProjectMember,
} from "@/lib/server/project-team";

const userId = (c: { get: (key: "authUser") => { token?: { id?: string } } }) =>
  c.get("authUser").token?.id ?? null;

const app = new Hono()
  // ── La board di chi guarda: i suoi progetti e quelli in cui è invitato ──
  .get("/board", verifyAuth(), async (c) => {
    const me = userId(c);
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const projects = await getBoardForUser(me);
    return c.json({
      ok: true,
      stages: PROJECT_STAGES,
      columns: groupByStage(projects).map((column) => ({
        ...column,
        projects: column.projects.map((project) => {
          const entry = projects.find((item) => item.id === project.id);
          return {
            ...project,
            role: entry?.role ?? "commenter",
            // Le colonne raggiungibili le calcola il server: così i pulsanti
            // mostrati coincidono sempre con ciò che verrà accettato.
            canMoveTo: nextStages(project.stage, entry?.role ?? "commenter"),
          };
        }),
      })),
    });
  })
  // ── Sposta un progetto di colonna ──
  .post(
    "/board/:projectId",
    verifyAuth(),
    zValidator("json", z.object({ stage: z.string() })),
    async (c) => {
      const me = userId(c);
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const projectId = c.req.param("projectId");
      const { stage } = c.req.valid("json");
      if (!isProjectStage(stage)) {
        return c.json({ ok: false, error: "Colonna sconosciuta." }, 400);
      }
      const [role, from] = await Promise.all([
        getProjectRole(projectId, me),
        getProjectStage(projectId),
      ]);
      const check = canMoveStage({ from, to: stage, role });
      if (!check.allowed) {
        return c.json({ ok: false, error: check.reason }, 403);
      }
      if (!(await setProjectStage(projectId, stage))) {
        return c.json({ ok: false, error: "Colonna non ancora migrata." }, 503);
      }
      await logActivity(me, "project.stage", projectId, `${from}→${stage}`);

      // Avviso a chi deve fare la mossa dopo (26/7). Un passaggio in revisione
      // accade mentre l'altro non sta guardando: senza email si scopre per
      // caso, giorni dopo. Non blocca la risposta e non fallisce mai in modo
      // rumoroso — lo spostamento è già salvato.
      void (async () => {
        try {
          const [name, actor, recipients] = await Promise.all([
            getProjectName(projectId),
            getUserContact(me),
            getStageRecipients(projectId, me),
          ]);
          const origin = new URL(c.req.url).origin;
          for (const person of recipients) {
            await sendStageEmail({
              to: person.email,
              projectName: name,
              from,
              to_: stage,
              movedBy: actor?.name ?? "Qualcuno",
              link: `${origin}/board`,
            });
          }
        } catch {
          /* l'avviso è un di più: il lavoro vero è già fatto */
        }
      })();

      return c.json({ ok: true, stage, canMoveTo: nextStages(stage, role) });
    },
  )
  // ── Il team di un progetto ──
  .get("/:projectId/members", verifyAuth(), async (c) => {
    const me = userId(c);
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const projectId = c.req.param("projectId");
    const role = await getProjectRole(projectId, me);
    if (!can(role, "view")) return c.json({ error: "Unauthorized" }, 403);
    return c.json({
      ok: true,
      myRole: role,
      canManage: can(role, "manageMembers"),
      roles: PROJECT_ROLES.filter((value) => value !== "owner"),
      members: await getProjectMembers(projectId),
    });
  })
  // ── Invita o cambia ruolo (solo proprietario) ──
  .post(
    "/:projectId/members",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        email: z.string().email().max(200),
        role: z.enum(["approver", "editor", "commenter"]),
      }),
    ),
    async (c) => {
      const me = userId(c);
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const projectId = c.req.param("projectId");
      const { email, role } = c.req.valid("json");
      const myRole = await getProjectRole(projectId, me);
      if (!can(myRole, "manageMembers")) {
        return c.json(
          { ok: false, error: "Solo il proprietario gestisce il team." },
          403,
        );
      }
      // Si invita chi ha già un account: mandare inviti per email è un altro
      // lavoro (SMTP) e fingerlo qui sarebbe peggio che non averlo.
      let invited: string | null = null;
      try {
        const found = await db.execute(sql`
          SELECT "id" FROM "user" WHERE lower("email") = ${email.toLowerCase()} LIMIT 1
        `);
        invited = rowsOf(found)[0]?.id ?? null;
      } catch {
        invited = null;
      }
      if (!invited) {
        return c.json(
          {
            ok: false,
            error:
              "Nessun account con questa email. Chiedi alla persona di registrarsi, poi riprova.",
          },
          404,
        );
      }
      if (invited === me) {
        return c.json(
          { ok: false, error: "Sei già il proprietario di questo progetto." },
          400,
        );
      }
      const currentRole = await getProjectRole(projectId, invited);
      if (currentRole) {
        const change = canChangeRole({
          actorRole: myRole,
          targetRole: currentRole,
          nextRole: role as ProjectRole,
        });
        if (!change.allowed) {
          return c.json({ ok: false, error: change.reason }, 403);
        }
      }
      if (!(await upsertProjectMember({ projectId, userId: invited, role, invitedBy: me }))) {
        return c.json({ ok: false, error: "Tabella non ancora migrata." }, 503);
      }
      await logActivity(me, "project.member", projectId, role);

      // Email di invito (26/7): se non parte, l'invito resta comunque
      // registrato e la persona lo vede entrando. L'email avvisa, non è il
      // meccanismo — per questo non cambia la risposta.
      void (async () => {
        try {
          const [name, actor] = await Promise.all([
            getProjectName(projectId),
            getUserContact(me),
          ]);
          await sendTeamInviteEmail({
            to: email,
            projectName: name,
            role,
            invitedBy: actor?.name ?? "Qualcuno",
            link: `${new URL(c.req.url).origin}/board`,
          });
        } catch {
          /* vedi sopra */
        }
      })();

      return c.json({ ok: true, members: await getProjectMembers(projectId) });
    },
  )
  // ── Rimuovi un membro ──
  .delete("/:projectId/members/:userId", verifyAuth(), async (c) => {
    const me = userId(c);
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const projectId = c.req.param("projectId");
    const target = c.req.param("userId");
    const [myRole, targetRole] = await Promise.all([
      getProjectRole(projectId, me),
      getProjectRole(projectId, target),
    ]);
    const check = canRemoveMember({
      actorRole: myRole,
      targetRole: targetRole ?? "commenter",
    });
    if (!check.allowed) return c.json({ ok: false, error: check.reason }, 403);
    await removeProjectMember(projectId, target);
    return c.json({ ok: true, members: await getProjectMembers(projectId) });
  });

export default app;
