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
import { frenoScrittura } from "@/lib/server/freno-scritture";
import { getDbTx } from "@/db/drizzle-tx";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { logActivity } from "@/lib/activity";
import { eProgettoDemo } from "@/lib/demo";
import { rowsOf } from "@/lib/server/sql-rows";
import { notify } from "@/lib/server/social-graph";
import {
  PROJECT_ROLES,
  PROJECT_STAGES,
  STAGE_LABELS,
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
  canAcceptInvite,
  createInviteToken,
  inviteUrl,
  readInviteToken,
} from "@/lib/team-invite";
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
      // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
      const muro = await frenoScrittura("team", me, 60, getDbTx);
      if (muro) return c.json(muro, 429);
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
            // Due canali, per due momenti diversi: la campanella raggiunge chi
            // sta già lavorando adesso, l'email chi tornerà domani. Mandarne
            // uno solo lascia scoperta metà delle persone.
            await notify({
              userId: person.id,
              type: "project_stage",
              actorId: me,
              targetId: projectId,
              meta: `${name} → ${STAGE_LABELS[stage]}`,
            });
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
      // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
      const muro = await frenoScrittura("team", me, 60, getDbTx);
      if (muro) return c.json(muro, 429);
      const projectId = c.req.param("projectId");
      const { email, role } = c.req.valid("json");
      const myRole = await getProjectRole(projectId, me);
      if (!can(myRole, "manageMembers")) {
        return c.json(
          { ok: false, error: "Solo il proprietario gestisce il team." },
          403,
        );
      }
      let invited: string | null = null;
      try {
        const found = await db.execute(sql`
          SELECT "id" FROM "user" WHERE lower("email") = ${email.toLowerCase()} LIMIT 1
        `);
        invited = rowsOf(found)[0]?.id ?? null;
      } catch {
        invited = null;
      }
      // ── Chi non ha ancora un account (26/7, punto 2 della coda) ──
      // Prima qui c'era un 404 e un «chiedigli di registrarsi, poi riprova»:
      // due passaggi con un'attesa in mezzo, cioè il punto dove la gente si
      // perde. Ora parte un link firmato che vale sette giorni e porta dentro
      // al progetto appena la persona entra.
      if (!invited) {
        const token = createInviteToken({ projectId, email, role });
        const link = inviteUrl(token, new URL(c.req.url).origin);
        const [name, actor] = await Promise.all([
          getProjectName(projectId),
          getUserContact(me),
        ]);
        const inviata = await sendTeamInviteEmail({
          to: email,
          projectName: name,
          role,
          invitedBy: actor?.name ?? "Qualcuno",
          link,
        });
        await logActivity(me, "project.invite", projectId, role);
        return c.json({
          ok: true,
          invitoInviato: true,
          // Il link torna al pannello **sempre**, anche quando l'email è
          // partita: se il server di posta è lento o finisce nello spam, chi
          // invita deve poterlo mandare a mano invece di restare bloccato.
          link,
          emailInviata: inviata,
          messaggio: inviata
            ? `Invito inviato a ${email}. Vale sette giorni.`
            : `Non sono riuscito a mandare l'email. Copia il link e mandalo tu: vale sette giorni.`,
          members: await getProjectMembers(projectId),
        });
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

      // Campanella (26/7, punto 5): chi ha già un account probabilmente è
      // dentro Immaginia adesso. L'email la leggerà stasera; l'avviso in-app
      // lo vede subito, e da lì raggiunge la bacheca in un clic.
      void (async () => {
        await notify({
          userId: invited,
          type: "project_invite",
          actorId: me,
          targetId: projectId,
          meta: await getProjectName(projectId),
        });
      })();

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
  // ── Accetta un invito arrivato per link (26/7) ──
  // Il token porta progetto, email e ruolo, firmati. Non basta averlo: si deve
  // essere entrati con **quell'** indirizzo. Senza questo vincolo un link
  // inoltrato per sbaglio darebbe accesso a chiunque lo apra.
  .post("/invito/:token", verifyAuth(), async (c) => {
    const me = userId(c);
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
    const muro = await frenoScrittura("team", me, 60, getDbTx);
    if (muro) return c.json(muro, 429);

    const read = readInviteToken(c.req.param("token"));
    if (!read.ok) {
      return c.json(
        {
          ok: false,
          motivo: read.motivo,
          error:
            read.motivo === "scaduto"
              ? "Questo invito è scaduto: chiedi a chi te l'ha mandato di rifarlo."
              : "Questo invito non è valido.",
        },
        400,
      );
    }

    // ── ⚠️ IL TOKEN PUÒ ESSERE LETTERALMENTE «demo» SENZA COLPA ────────────
    // La guardia globale lascia passare `/api/team/invito/demo` di proposito:
    // un token è opaco, e se ne esce uno che vale «demo» quell'invito deve
    // funzionare come tutti gli altri. Ma quello che conta non è il token —
    // è il progetto che il token porta **firmato dentro**: un invito valido
    // con `projectId: "demo"` sarebbe passato dritto fino a
    // `upsertProjectMember`, scrivendo una riga di appartenenza a un progetto
    // che non esiste. Qui si ferma prima di toccare qualunque cosa.
    if (eProgettoDemo(read.invite.projectId)) {
      return c.json({ ok: false, error: "demo-riservato" }, 403);
    }

    const contatto = await getUserContact(me);
    if (!canAcceptInvite(read.invite, contatto?.email)) {
      return c.json(
        {
          ok: false,
          motivo: "altra-email",
          error: `Questo invito è per ${read.invite.email}. Sei entrato con un altro indirizzo.`,
        },
        403,
      );
    }

    // Già dentro? Non è un errore: si risponde che è a posto e si va avanti.
    // Ricliccare un link non deve mai sembrare un guasto.
    const giaRuolo = await getProjectRole(read.invite.projectId, me);
    if (giaRuolo) {
      return c.json({ ok: true, projectId: read.invite.projectId, role: giaRuolo });
    }

    const done = await upsertProjectMember({
      projectId: read.invite.projectId,
      userId: me,
      role: read.invite.role,
      invitedBy: null,
    });
    if (!done) {
      return c.json({ ok: false, error: "Tabella non ancora migrata." }, 503);
    }
    await logActivity(me, "project.member", read.invite.projectId, read.invite.role);
    return c.json({
      ok: true,
      projectId: read.invite.projectId,
      role: read.invite.role,
    });
  })
  // ── Rimuovi un membro ──
  .delete("/:projectId/members/:userId", verifyAuth(), async (c) => {
    const me = userId(c);
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
    const muro = await frenoScrittura("team", me, 60, getDbTx);
    if (muro) return c.json(muro, 429);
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

// ── QUALI PROGETTI MI SONO STATI CONDIVISI (29/7, voce 1) ───────────────────
// La vista «Condivisi» della Dashboard esisteva come linguetta e non filtrava
// niente, perche' il dato non arrivava mai alla lista: `project_member` c'e' dal
// 25/7, ma nessuno lo chiedeva. Qui si torna solo l'ELENCO DEGLI ID, come fa
// gia' `/social/my-published` per il badge «Pubblico» — la scheda del progetto
// ce l'ha gia', e rispedirla intera vorrebbe dire pagare due volte lo stesso
// traffico (il modo esatto in cui il 26/7 e' finita la quota di Neon).
//
// `!=` sul proprietario e' il punto: «condiviso con me» significa **di un
// altro**. Senza quella riga ogni progetto in cui sono membro — cioe' anche i
// miei — finirebbe nella sezione, e la sezione direbbe il falso su chi l'ha
// fatto.
//
// Resiliente come le sorelle: tabella non ancora migrata o database muto →
// elenco vuoto. Una vista senza risultati e' spiacevole; una Dashboard che non
// si apre e' un guasto.
app.get("/shared-with-me", verifyAuth(), async (c) => {
  const me = c.get("authUser").token?.id;
  if (!me) return c.json({ projectIds: [] });
  try {
    const r: unknown = await db.execute(sql`
      SELECT m."projectId"
      FROM "project_member" m
      JOIN "project" p ON p."id" = m."projectId"
      WHERE m."userId" = ${me} AND p."userId" <> ${me}
    `);
    return c.json({ projectIds: rowsOf(r).map((x) => x.projectId as string) });
  } catch {
    return c.json({ projectIds: [] });
  }
});

export default app;
