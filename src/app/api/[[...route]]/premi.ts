// ─────────────────────────────────────────────────────────────────────────────
// L'API DEI PREMI (30/7).
//
// Modulo a parte e non dentro `subscriptions.ts`: quello parla di *pagamenti*,
// questo di *meriti*. Si toccano in un punto solo — il webhook che segna
// «ha pagato» — e tenerli insieme vorrebbe dire un file dove la logica dei
// soldi e quella dei premi si confondono.
// ─────────────────────────────────────────────────────────────────────────────
import { z } from "zod";
import { Hono } from "hono";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import {
  MOTIVO_INVITO,
  mesiBeta,
  mesiDisponibili,
  mesiInviti,
  mesiTotali,
  normalizzaCodice,
  prossimoScalino,
  puoUsareCodice,
} from "@/features/premi/premi";
import {
  proprietarioDiCodice,
  registraUso,
  statoPremi,
} from "@/lib/server/premi";
import { statoAbbonamento } from "@/features/subscriptions/lib";
import { db } from "@/db/drizzle";
import { sql } from "drizzle-orm";
import { rowsOf } from "@/lib/server/sql-rows";

const chi = (c: { get: (k: "authUser") => { token?: { id?: string } } }) =>
  c.get("authUser").token?.id ?? null;

/** Ha gia' un abbonamento? Un cliente non e' un invito: ci costa un mese. */
const haAbbonamento = async (userId: string): Promise<boolean> => {
  try {
    const r = await db.execute(sql`
      SELECT "priceId", "currentPeriodEnd", "status", "updatedAt"
      FROM "subscription" WHERE "userId" = ${userId} LIMIT 1
    `);
    const x = rowsOf(r)[0];
    if (!x) return false;
    return (
      statoAbbonamento({
        priceId: x.priceId ? String(x.priceId) : null,
        currentPeriodEnd: x.currentPeriodEnd ? new Date(String(x.currentPeriodEnd)) : null,
        status: x.status ? String(x.status) : null,
        updatedAt: x.updatedAt ? new Date(String(x.updatedAt)) : null,
      }) !== "scaduto"
    );
  } catch {
    return false;
  }
};

const app = new Hono()
  .get("/", verifyAuth(), async (c) => {
    const me = chi(c);
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const stato = await statoPremi(me);
    return c.json({
      data: {
        ...stato,
        // I mesi si RICALCOLANO a ogni lettura dalle righe: un contatore che
        // si incrementa prima o poi diverge, e quando diverge non c'e' modo di
        // sapere di quanto.
        mesiInviti: mesiInviti(stato.invitatiPaganti),
        mesiBeta: mesiBeta(stato.segnalazioniAccettate),
        mesiTotali: mesiTotali(stato.invitatiPaganti, stato.segnalazioniAccettate),
        // ── ⚠️ E SI MANDA ANCHE QUELLO CHE RESTA (9/8) ─────────────────────
        // `mesiTotali` e' quanto hai **meritato**, e non cala mai: e' la storia
        // di quello che hai fatto. Ma dopo che un buono e' stato incassato la
        // pagina non deve piu' promettere quei mesi — chi legge «hai 3 mesi» e
        // alla cassa non vede nessuno sconto pensa che glieli abbiamo tolti.
        // Il saldo e' l'unico numero che risponde alla domanda vera: quanto
        // posso spendere adesso.
        mesiDisponibili: mesiDisponibili(
          stato.invitatiPaganti,
          stato.segnalazioniAccettate,
          stato.mesiSpesi,
        ),
        prossimo: prossimoScalino(stato.segnalazioniAccettate),
      },
    });
  })
  .post(
    "/usa",
    verifyAuth(),
    zValidator("json", z.object({ codice: z.string() })),
    async (c) => {
      const me = chi(c);
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const codice = normalizzaCodice(c.req.valid("json").codice);
      const proprietario = await proprietarioDiCodice(codice);
      const stato = await statoPremi(me);

      const esito = puoUsareCodice({
        codice,
        proprietarioCodice: proprietario,
        chiLoUsa: me,
        haGiaUsatoUnCodice: stato.haUsatoUnCodice,
        eNuovo: !(await haAbbonamento(me)),
      });
      if (esito !== "ok") {
        // Il motivo arriva dritto all'interfaccia: «non ha funzionato» farebbe
        // riprovare con lo stesso codice all'infinito.
        return c.json({ error: esito, motivo: MOTIVO_INVITO[esito] }, 400);
      }
      if (!(await registraUso(codice, me))) {
        return c.json({ error: "premi-non-disponibili" }, 503);
      }
      return c.json({ ok: true });
    },
  );

export default app;
