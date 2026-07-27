// ─────────────────────────────────────────────────────────────────────────────
// MANUTENZIONE — operazioni una-tantum sul database (27/7).
//
// ── PERCHE' UN MODULO SUO E NON DENTRO admin.ts ──
// `admin.ts` ha un budget bloccante ed era gia' al tetto: aggiungerci una rotta
// lo superava. La regola del progetto e' estrarre, non alzare il tetto — e qui
// l'estrazione ha anche un senso indipendente dal numero. Le rotte di admin
// sono lettura e amministrazione di tutti i giorni; questa e' una bonifica che
// si esegue una volta e non si tocca piu'. Sono due mestieri diversi, e il
// prossimo lavoro di manutenzione avra' dove andare.
//
// L'accesso e' lo stesso della migrate: chiave di bootstrap OPPURE sessione
// superuser. `allowAdminSuper` legge la sessione da se' e non dipende dal
// middleware di `admin.ts`, quindi qui funziona identico.
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";

import { allowAdminSuper, type AdminVariables } from "@/lib/server/admin-auth";
import { runOffloadSweep } from "@/lib/server/offload-sweep";

const app = new Hono<{ Variables: AdminVariables }>()
  // Bonifica delle immagini rimaste dentro Postgres. Il perche' e tutte le
  // regole stanno in `lib/server/offload-sweep.ts`: qui resta solo il controllo
  // d'accesso. Senza parametri e' una PROVA A VUOTO; `?scrivi=1` esegue.
  .get("/offload-sweep", async (c) => {
    if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
    try {
      const q = c.req.query();
      return c.json({
        ok: true,
        ...(await runOffloadSweep({
          scrivi: q.scrivi === "1",
          limite: q.limite ? Number(q.limite) : undefined,
        })),
      });
    } catch (e) {
      return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
    }
  });

export default app;
