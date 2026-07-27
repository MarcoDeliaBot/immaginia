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
import { Hono, type Context } from "hono";

import { allowAdminSuper, type AdminVariables } from "@/lib/server/admin-auth";
import { runOffloadSweep } from "@/lib/server/offload-sweep";

type Ctx = Context<{ Variables: AdminVariables }>;

const esegui = async (c: Ctx, scrivi: boolean) => {
  if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
  // Mai in cache: il conteggio deve dire com'e' ADESSO, non com'era.
  c.header("Cache-Control", "no-store");
  try {
    const limite = c.req.query("limite");
    return c.json({
      ok: true,
      ...(await runOffloadSweep({ scrivi, limite: limite ? Number(limite) : undefined })),
    });
  } catch (e) {
    return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
  }
};

const app = new Hono<{ Variables: AdminVariables }>()
  // ── LA PROVA A VUOTO E' UNA GET, LA SCRITTURA E' UNA POST (27/7) ──
  // La prima versione faceva scrivere anche la GET, con `?scrivi=1`. Sbagliato,
  // e me ne sono accorto usandola: il browser ha SERVITO DALLA CACHE il corpo
  // della richiesta precedente, e la risposta diceva `scritto:false` mentre la
  // scrittura era appena avvenuta davvero. Ho creduto che non fosse partita.
  //
  // Una GET deve poter essere ripetuta, messa in cache e precaricata senza che
  // succeda niente. Questa cambiava i dati. Che sia idempotente non basta:
  // significa solo che il danno era limitato, non che fosse giusta.
  .get("/offload-sweep", (c) => esegui(c, false))
  .post("/offload-sweep", (c) => esegui(c, true));

export default app;
