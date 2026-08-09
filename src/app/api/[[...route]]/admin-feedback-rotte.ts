// ─────────────────────────────────────────────────────────────────────────────
// LE ROTTE DEI FEEDBACK, FUORI DA `admin.ts` (9/8)
//
// L'estrazione non è ordine: l'ha imposta il budget di qualità, come già il
// 30/7 per l'SQL. Aggiungere la rotta della **decisione** — quella che mantiene
// la promessa dei Termini «ti diciamo quale delle tre condizioni manca» —
// portava `admin.ts` a 1077 righe contro un tetto di 1040. La regola del
// progetto è che una funzione nuova **paga il suo posto** invece di alzare il
// limite, e queste quattro rotte sono il pezzo che si stacca meglio: parlano
// tutte della stessa tabella e non condividono niente con le altre.
//
// Il controllo d'accesso resta identico (`allowAdminRead`, cioè la chiave
// nell'intestazione **oppure** una sessione admin/superuser): montare un
// sotto-applicativo non allenta nulla, perché ogni rotta continua a chiamarlo
// per conto suo. ⚠️ Non è una guardia sola messa davanti al gruppo, ed è
// voluto: una guardia unica sembra più pulita finché qualcuno aggiunge una
// rotta fuori dal suo raggio.
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";
import { desc } from "drizzle-orm";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { feedback } from "@/db/schema";
import {
  decidiSegnalazione,
  leggiFeedback,
  segnaAccettata,
  segnaLetto,
} from "@/lib/server/admin-feedback";
import {
  ESITI_SEGNALAZIONE,
  IDS_CONDIZIONE,
} from "@/features/premi/segnalazioni";
import {
  allowAdminRead as allow,
  type AdminVariables,
} from "@/lib/server/admin-auth";

const feedbackRoutes = new Hono<{ Variables: AdminVariables }>()
  .get("/", async (c) => {
    if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
    try {
      return c.json({ ok: true, data: await leggiFeedback() });
    } catch {
      // fallback pre-migrazione: stessa risposta di prima, senza le colonne
      try {
        const data = await db
          .select()
          .from(feedback)
          .orderBy(desc(feedback.createdAt))
          .limit(200);
        return c.json({ ok: true, data });
      } catch (e) {
        return c.json({ ok: false, data: [], error: String(e).slice(0, 200) });
      }
    }
  })
  // segna un feedback come LETTO (?on=0 per riportarlo «da leggere»).
  // Volutamente senza body JSON: immune per costruzione al bug
  // «getAuthUser dopo zValidator(json)» bonificato il 22/7.
  .post(
    "/:id/read",
    zValidator("param", z.object({ id: z.string().min(1).max(100) })),
    async (c) => {
      if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
      const { id } = c.req.valid("param");
      const on = c.req.query("on") !== "0";
      try {
        if (!(await segnaLetto(id, on))) return c.json({ error: "not-found" }, 404);
        return c.json({ ok: true, id, read: on });
      } catch (e) {
        return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
      }
    },
  )
  // ── ACCETTARE UNA SEGNALAZIONE (30/7, punto 2) ────────────────────────────
  // La scala dei beta tester (2 accettate → 3 mesi, 5 → 12) conta le
  // segnalazioni ACCETTATE, non quelle mandate. Senza un posto dove accettarle,
  // quel numero resta zero per tutti e la scala e' una promessa che non paga
  // mai — cioe' peggio che non averla.
  //
  // «Accettata» non e' «letta»: leggere e' un gesto di archiviazione, accettare
  // e' un giudizio che vale dei soldi. Due pulsanti diversi, apposta.
  .post(
    "/:id/accetta",
    zValidator("param", z.object({ id: z.string().min(1).max(100) })),
    async (c) => {
      if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
      const { id } = c.req.valid("param");
      const on = c.req.query("on") !== "0";
      try {
        if (!(await segnaAccettata(id, on))) return c.json({ error: "not-found" }, 404);
        return c.json({ ok: true, id, accettato: on });
      } catch (e) {
        return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
      }
    },
  )
  // ── LA DECISIONE, COL MOTIVO (9/8) ────────────────────────────────────────
  // I Termini (sez. 23) promettono: «se non accogliamo una segnalazione ti
  // diciamo quale delle tre condizioni manca». Il pulsante «Accetta» qui sopra
  // non poteva mantenerla — non ha un posto dove mettere un motivo, e il suo
  // «off» rimette la segnalazione nello stesso stato di quelle **non ancora
  // guardate**. Questa rotta e' la promessa messa in pratica.
  //
  // ⚠️ **Un rifiuto SENZA condizione viene respinto con un 400.** E' la riga
  // che rende la promessa vera invece che scritta: se si potesse rifiutare in
  // bianco, il pannello lo farebbe al primo giorno di fretta e la persona
  // riceverebbe un no muto — cioe' esattamente cio' che il contratto esclude.
  .post(
    "/:id/decidi",
    zValidator("param", z.object({ id: z.string().min(1).max(100) })),
    zValidator(
      "json",
      z.object({
        esito: z.enum(ESITI_SEGNALAZIONE),
        condizione: z.enum(IDS_CONDIZIONE).nullish(),
      }),
    ),
    async (c) => {
      if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
      const { id } = c.req.valid("param");
      const { esito, condizione } = c.req.valid("json");
      if (esito === "non-accolta" && !condizione) {
        return c.json({ error: "condizione-mancante" }, 400);
      }
      try {
        const fatto = await decidiSegnalazione(id, esito, condizione ?? null);
        if (!fatto) return c.json({ error: "not-found" }, 404);
        return c.json({ ok: true, id, esito, condizione: condizione ?? null });
      } catch (e) {
        return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
      }
    },
  );

export default feedbackRoutes;
