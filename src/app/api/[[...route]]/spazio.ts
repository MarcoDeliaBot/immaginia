// ─────────────────────────────────────────────────────────────────────────────
// QUANTO SPAZIO STO USANDO (v33, 31/7).
//
// Una rotta sola, che risponde a una domanda sola. Il totale si ricalcola dalle
// righe: nessun contatore da tenere allineato.
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";
import { verifyAuth } from "@hono/auth-js";

import { spazioDelPiano, statoSpazio } from "@/features/storage/quota";
import { spazioUsato } from "@/lib/server/spazio";
import { pianoDi } from "@/lib/server/abbonamento";

const app = new Hono().get("/", verifyAuth(), async (c) => {
  const me = c.get("authUser").token?.id;
  if (!me) return c.json({ error: "Unauthorized" }, 401);
  // ⚠️ Il PIANO, non un sì/no (voce 84). `pro` resta nella risposta perché il
  // riquadro dell'account lo legge già; accanto arriva `piano`, che è quello
  // che distingue davvero i tre livelli.
  const { piano } = await pianoDi(me, c.get("authUser").token?.email as string | undefined);
  const pro = piano === "pro" || piano === "ultra";
  return c.json({
    data: { ...statoSpazio(await spazioUsato(me), spazioDelPiano(piano)), pro, piano },
  });
});

export default app;
