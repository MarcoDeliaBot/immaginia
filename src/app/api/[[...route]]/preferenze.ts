import { Hono } from "hono";
import { z } from "zod";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import {
  CHIAVI_PREFERENZA,
  MAX_VALORE,
  eChiavePreferenza,
  leggiPreferenza,
  scriviPreferenza,
  valorePreferenzaValido,
} from "@/lib/server/preferenze-utente";

// ─────────────────────────────────────────────────────────────────────────────
// LE PREFERENZE SEGUONO L'ACCOUNT (9/8)
//
// Due domande sole: «che cosa avevo scelto?» e «segnati questa». Il perché sta
// tutto in `lib/server/preferenze-utente.ts`.
//
// ⚠️ LA CHIAVE È VALIDATA DUE VOLTE, e non è per distrazione. Qui dal
// validatore, che rifiuta la richiesta prima del codice; e dentro il modulo,
// che è quello che tocca il database. Il motivo è che il modulo lo chiamerà
// anche qualcun altro, un giorno, e la garanzia deve stare dove sta la query —
// non nella rotta che oggi è l'unica porta.
// ─────────────────────────────────────────────────────────────────────────────
const app = new Hono()
  .get("/:chiave", verifyAuth(), async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const chiave = c.req.param("chiave");
    if (!eChiavePreferenza(chiave)) return c.json({ error: "Chiave ignota" }, 400);
    return c.json({ data: await leggiPreferenza(me, chiave) });
  })
  .put(
    "/:chiave",
    verifyAuth(),
    zValidator("json", z.object({ valore: z.string().max(MAX_VALORE) })),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const chiave = c.req.param("chiave");
      if (!eChiavePreferenza(chiave)) {
        return c.json({ error: "Chiave ignota", ammesse: CHIAVI_PREFERENZA }, 400);
      }
      const valore = c.req.valid("json").valore;
      // ⚠️ 400 e non 503: un valore che non esiste è un errore di chi chiama, e
      // va detto così. Rispondere 503 (o peggio 200) a `nessunoo` vorrebbe dire
      // lasciar credere a qualcuno di aver spento i contatti quando in lettura
      // quel valore ripiega su `tutti`. Il motivo per cui il controllo è per
      // chiave sta in `preferenze-utente.ts`.
      if (!valorePreferenzaValido(chiave, valore)) {
        return c.json({ error: "Valore non ammesso per questa chiave" }, 400);
      }
      const fatto = await scriviPreferenza(me, chiave, valore);
      // ⚠️ 503 e non 500: non è la richiesta a essere sbagliata, è il database a
      // non aver risposto. Il client non deve riprovare all'infinito con lo
      // stesso corpo credendo di aver sbagliato lui.
      return fatto ? c.json({ data: true }) : c.json({ error: "Non salvata" }, 503);
    },
  );

export default app;
