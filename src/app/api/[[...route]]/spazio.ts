// ─────────────────────────────────────────────────────────────────────────────
// QUANTO SPAZIO STO USANDO (v33, 31/7).
//
// Una rotta sola, che risponde a una domanda sola. Il totale si ricalcola dalle
// righe: nessun contatore da tenere allineato.
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";
import { verifyAuth } from "@hono/auth-js";

import { spazioDelPiano, statoSpazio } from "@/features/storage/quota";
import { haPro, spazioUsato } from "@/lib/server/spazio";

const app = new Hono().get("/", verifyAuth(), async (c) => {
  const me = c.get("authUser").token?.id;
  if (!me) return c.json({ error: "Unauthorized" }, 401);
  const pro = await haPro(me);
  return c.json({ data: { ...statoSpazio(await spazioUsato(me), spazioDelPiano(pro)), pro } });
});

export default app;
