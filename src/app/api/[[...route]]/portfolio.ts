// ─────────────────────────────────────────────────────────────────────────────
// PORTFOLIO, CRITICA, REPUTAZIONE, OPPORTUNITÀ — rotte (25/7).
//
// Le regole stanno nei moduli puri e vengono applicate **qui, sul server**.
// In particolare: una critica che non rispetta la forma non entra nel
// database, nemmeno se il client la manda lo stesso.
// ─────────────────────────────────────────────────────────────────────────────
import { z } from "zod";
import { Hono } from "hono";
import { verifyAuth } from "@hono/auth-js";
import { frenoScrittura } from "@/lib/server/freno-scritture";
import { getDbTx } from "@/db/drizzle-tx";
import { zValidator } from "@hono/zod-validator";

import { notify, publicDesignOwner } from "@/lib/server/social-graph";
import {
  AXIS_LABELS,
  CRITIQUE_AXES,
  CRITIQUE_FOCUS,
  critiqueNotifyTarget,
  summarizeCritiques,
  validateCritique,
} from "@/lib/critique";
import { LEVEL_LABELS, reputationNote } from "@/lib/reputation";
import {
  AVAILABILITY,
  AVAILABILITY_LABELS,
  SKILLS,
  cleanSkills,
  isAvailability,
  rankMatches,
} from "@/lib/opportunities";
import {
  createBrief,
  getCandidateProfiles,
  getCreatorProfile,
  getCritiques,
  getOpenBriefs,
  getReputation,
  markCritiqueHelpful,
  saveCreatorProfile,
  saveCritique,
} from "@/lib/server/portfolio-store";

const meOf = (c: { get: (key: "authUser") => { token?: { id?: string } } }) =>
  c.get("authUser").token?.id ?? null;

const app = new Hono()
  // ── Reputazione di chi guarda, con la spiegazione riga per riga ──
  .get("/reputation", verifyAuth(), async (c) => {
    const me = meOf(c);
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const reputation = await getReputation(me);
    return c.json({
      ok: true,
      ...reputation,
      levelLabel: LEVEL_LABELS[reputation.level],
      note: reputationNote(reputation),
    });
  })

  // ── Critiche su un lavoro pubblicato ──
  .get("/critiques/:designId", async (c) => {
    const critiques = await getCritiques(c.req.param("designId"));
    return c.json({
      ok: true,
      axes: CRITIQUE_AXES.map((axis) => ({ axis, label: AXIS_LABELS[axis] })),
      critiques,
      summary: summarizeCritiques(critiques),
    });
  })
  .post(
    "/critiques/:designId",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        axes: z.record(z.number()),
        strength: z.string().max(1_200),
        suggestion: z.string().max(1_200),
        focus: z.enum(CRITIQUE_FOCUS).optional(),
      }),
    ),
    async (c) => {
      const me = meOf(c);
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
      const muro = await frenoScrittura("portfolio", me, 60, getDbTx);
      if (muro) return c.json(muro, 429);
      const designId = c.req.param("designId");
      const body = c.req.valid("json");

      const owner = await publicDesignOwner("id", designId);
      if (!owner) return c.json({ ok: false, errors: ["Lavoro non trovato."] }, 404);
      if (owner.userId === me) {
        return c.json(
          { ok: false, errors: ["Non puoi criticare un lavoro tuo: non sarebbe una critica."] },
          400,
        );
      }

      const check = validateCritique({
        axes: body.axes,
        strength: body.strength,
        suggestion: body.suggestion,
      });
      if (!check.ok) return c.json({ ok: false, errors: check.errors }, 400);

      const critiqueId = crypto.randomUUID();
      const outcome = await saveCritique({
        id: critiqueId,
        designId,
        authorId: me,
        recipientId: owner.userId,
        focus: body.focus ?? "tutto",
        critique: check.critique,
      });
      if (outcome === "duplicate") {
        return c.json({ ok: false, errors: ["Hai già scritto una critica su questo lavoro."] }, 409);
      }
      if (outcome === "unavailable") {
        return c.json({ ok: false, errors: ["Tabella non ancora migrata."] }, 503);
      }

      // ── L'AVVISO AL PROPRIETARIO (13/8, voce 45) ──
      // Da qui in poi la critica è scritta e nulla la rimette in discussione:
      // ritentarla colpirebbe `critique_once_idx` e restituirebbe 409 a chi
      // l'ha invece salvata. Quindi se l'avviso non parte, si perde l'avviso,
      // **mai** la critica — ma non in silenzio: `notified` lo dice al client e
      // il log lo dice a noi. Il retry rientra dal 409 qui sopra e non arriva
      // mai a questa riga: una critica, al massimo una notifica.
      const destinatario = critiqueNotifyTarget({
        esito: outcome,
        authorId: me,
        ownerId: owner.userId,
      });
      let notified = false;
      if (destinatario) {
        const esito = await notify({
          userId: destinatario,
          type: "critique",
          actorId: me,
          targetId: owner.designId,
          meta: owner.title,
        });
        notified = esito === "inviata";
        // Solo identificatori: il testo della critica non finisce nei log.
        if (!notified) {
          console.error("[critica] avviso non recapitato", { critiqueId, designId, esito });
        }
      }

      const critiques = await getCritiques(designId);
      return c.json({
        ok: true,
        notified,
        critiqueId,
        critiques,
        summary: summarizeCritiques(critiques),
      });
    },
  )
  // Solo chi l'ha ricevuta può dire che una critica è stata utile.
  .post("/critiques/:critiqueId/helpful", verifyAuth(), async (c) => {
    const me = meOf(c);
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
    const muro = await frenoScrittura("portfolio", me, 60, getDbTx);
    if (muro) return c.json(muro, 429);
    const done = await markCritiqueHelpful(c.req.param("critiqueId"), me);
    return done
      ? c.json({ ok: true })
      : c.json({ ok: false, error: "Solo chi ha ricevuto la critica può segnarla utile." }, 403);
  })

  // ── Disponibilità e competenze dichiarate ──
  .get("/availability", verifyAuth(), async (c) => {
    const me = meOf(c);
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    return c.json({
      ok: true,
      profile: await getCreatorProfile(me),
      options: AVAILABILITY.map((value) => ({ value, label: AVAILABILITY_LABELS[value] })),
      skills: [...SKILLS],
    });
  })
  .post(
    "/availability",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        availability: z.string(),
        skills: z.array(z.string()).max(20),
        headline: z.string().max(140).optional(),
      }),
    ),
    async (c) => {
      const me = meOf(c);
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
      const muro = await frenoScrittura("portfolio", me, 60, getDbTx);
      if (muro) return c.json(muro, 429);
      const body = c.req.valid("json");
      if (!isAvailability(body.availability)) {
        return c.json({ ok: false, error: "Disponibilità sconosciuta." }, 400);
      }
      const skills = cleanSkills(body.skills);
      const saved = await saveCreatorProfile({
        userId: me,
        availability: body.availability,
        skills,
        headline: body.headline?.trim() || null,
      });
      return saved
        ? c.json({ ok: true, profile: { availability: body.availability, skills, headline: body.headline ?? null } })
        : c.json({ ok: false, error: "Tabella non ancora migrata." }, 503);
    },
  )

  // ── Richieste aperte e abbinamenti ──
  .get("/briefs", verifyAuth(), async (c) => {
    const me = meOf(c);
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const [briefs, profile] = await Promise.all([getOpenBriefs(), getCreatorProfile(me)]);
    // A ogni richiesta si affianca il motivo per cui riguarda (o no) chi guarda:
    // un elenco senza spiegazione sembra favoritismo.
    return c.json({
      ok: true,
      myProfile: profile,
      briefs: briefs.map((brief) => {
        const match = rankMatches(brief, [
          {
            userId: me,
            handle: null,
            skills: profile.skills,
            availability: profile.availability,
            reputationScore: 0,
            reputationLevel: "nuovo",
            lastActiveDays: 0,
          },
        ])[0];
        return {
          ...brief,
          fitsYou: Boolean(match),
          reasons: match?.reasons ?? [],
        };
      }),
    });
  })
  .post(
    "/briefs",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        title: z.string().min(5).max(120),
        description: z.string().max(2_000).optional(),
        skills: z.array(z.string()).max(10),
        deadlineDays: z.number().int().min(1).max(180),
      }),
    ),
    async (c) => {
      const me = meOf(c);
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
      const muro = await frenoScrittura("portfolio", me, 60, getDbTx);
      if (muro) return c.json(muro, 429);
      const body = c.req.valid("json");
      const skills = cleanSkills(body.skills);
      if (!skills.length) {
        return c.json({ ok: false, error: "Scegli almeno una competenza." }, 400);
      }
      const created = await createBrief({
        id: crypto.randomUUID(),
        authorId: me,
        title: body.title.trim(),
        description: (body.description ?? "").trim(),
        skills,
        deadlineDays: body.deadlineDays,
      });
      return created
        ? c.json({ ok: true, briefs: await getOpenBriefs() })
        : c.json({ ok: false, error: "Tabella non ancora migrata." }, 503);
    },
  )
  // Chi ha scritto la richiesta vede le persone adatte, con il perché.
  .get("/briefs/:briefId/matches", verifyAuth(), async (c) => {
    const me = meOf(c);
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const briefs = await getOpenBriefs();
    const brief = briefs.find((item) => item.id === c.req.param("briefId"));
    if (!brief) return c.json({ ok: false, error: "Richiesta non trovata." }, 404);
    if (brief.authorId !== me) {
      return c.json({ ok: false, error: "Solo chi ha scritto la richiesta vede gli abbinamenti." }, 403);
    }
    const candidates = (await getCandidateProfiles()).filter((profile) => profile.userId !== me);
    return c.json({ ok: true, brief, matches: rankMatches(brief, candidates).slice(0, 20) });
  });

export default app;
