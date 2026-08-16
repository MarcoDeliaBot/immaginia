// ─────────────────────────────────────────────────────────────────────────────
// I CONSUMI DELL'AI E L'INTERRUTTORE — le due rotte (blocco L9, 9/8).
//
// ── PERCHÉ IN UN FILE SUO E NON DENTRO `admin.ts` ──
// Perché `admin.ts` ha un tetto di righe, e questa consegna l'ha superato: 1.087
// contro 1.040. La regola del progetto è scritta e non si negozia — «quando una
// consegna sfora un budget, **si paga il posto**: il tetto resta dov'è». Questo
// file **è** il posto pagato, ed è anche la divisione giusta: leggere quanto si
// spende e girare un interruttore non c'entrano niente con i ruoli, il blog o
// le pagine.
//
// ⚠️ LEGGERE PUÒ UN ADMIN, SCRIVERE SOLO UN SUPERUSER. Spegnere l'AI la toglie
// a tutti in quel momento, e alzare il tetto autorizza una spesa: sono
// decisioni che costano soldi, come approvare una proposta o cambiare un ruolo.
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";

import { logActivity } from "@/lib/activity";
import {
  adminAuthUserId as authUserId,
  allowAdminRead as allow,
  allowAdminSuper as allowSuper,
  getAdminAuth as authOf,
  type AdminVariables,
} from "@/lib/server/admin-auth";

const app = new Hono<{ Variables: AdminVariables }>()
  .get("/", async (c) => {
    if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
    const [{ statoAiOra, configurazioneAi }, consumi, tenute] = await Promise.all([
      import("@/lib/server/interruttore-ai"),
      import("@/lib/server/consumo-ai"),
      // Voce 131: quante immagini generate non si è riusciti a conservare. Sta
      // qui e non in una rotta sua perché è la stessa domanda — che cosa
      // succede alle immagini che generiamo — e una rotta in più vorrebbe dire
      // una seconda andata e ritorno per riempire lo stesso pannello.
      import("@/lib/server/conservazione-telemetria"),
    ]);
    const [stato, config, globale, perOperazione, persone, conservazioni] =
      await Promise.all([
        statoAiOra(),
        configurazioneAi(),
        consumi.consumoGlobaleDelMese(),
        consumi.consumoPerOperazione(),
        consumi.consumiDelMese(new Date(), 10),
        tenute.conservazioniDelMese(),
      ]);
    return c.json({
      ok: true,
      stato,
      config,
      globale,
      perOperazione,
      persone,
      conservazioni,
    });
  })
  .post(
    "/",
    zValidator(
      "json",
      z.object({
        spenta: z.boolean().optional(),
        // Il tetto arriva come stringa: è così che lo tiene `app_setting`, e una
        // stringa storta la regola pura la riporta al predefinito invece di
        // aprire. Il controllo del verso è in `features/ai/interruttore.ts`.
        tetto: z.string().max(20).optional(),
      }),
    ),
    async (c) => {
      if (!(await allowSuper(c))) return c.json({ error: "Unauthorized" }, 401);
      const { scriviConfigurazioneAi, statoAiOra, configurazioneAi } = await import(
        "@/lib/server/interruttore-ai"
      );
      const chi = authUserId(await authOf(c)) ?? null;
      const valori = c.req.valid("json");
      const scritto = await scriviConfigurazioneAi(valori, chi);
      if (!scritto) return c.json({ ok: false, error: "tabella-assente" }, 503);
      await logActivity(chi ?? "admin", "consumi-ai", "config", JSON.stringify(valori));
      // ⚠️ Si RILEGGE e si torna lo stato vero: scrivere e leggere passano da due
      // query diverse, e finché non si è provata la seconda non si sa se
      // l'interruttore è davvero girato. È la lezione del pannello SMTP, scritta
      // in `app-settings.ts` il 26/7.
      return c.json({ ok: true, stato: await statoAiOra(), config: await configurazioneAi() });
    },
  );

export default app;
