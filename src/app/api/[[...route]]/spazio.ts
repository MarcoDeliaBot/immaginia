// ─────────────────────────────────────────────────────────────────────────────
// QUANTO SPAZIO STO USANDO (v33, 31/7).
//
// Una rotta sola, che risponde a una domanda sola. Il totale si ricalcola dalle
// righe: nessun contatore da tenere allineato.
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";
import { verifyAuth } from "@hono/auth-js";

import { MB, statoSpazio } from "@/features/storage/quota";
import { limitiEffettiviDi } from "@/lib/server/limiti-piani";
import { dettaglioSpazio } from "@/lib/server/spazio";
import { pianoPerLeQuote } from "@/lib/server/abbonamento";

const app = new Hono().get("/", verifyAuth(), async (c) => {
  const me = c.get("authUser").token?.id;
  if (!me) return c.json({ error: "Unauthorized" }, 401);
  // ⚠️ Il PIANO, non un sì/no (voce 84) — e il piano che conta per lo spazio è
  // quello che PAGA: `pianoPerLeQuote` parte dal risolutore unico e ne toglie
  // solo la beta, che altrimenti mostrerebbe 100 GB di quota a ogni iscritto.
  // Il riquadro dell'account legge questo numero: dirgli 100 GB e poi
  // rifiutare il caricamento a 500 MB sarebbe la peggiore delle due bugie.
  const piano = await pianoPerLeQuote(me, c.get("authUser").token?.email);
  // `pro` resta nella risposta perché il riquadro dell'account lo legge già;
  // adesso però è **derivato** dal piano invece di essere una seconda verità.
  // ⚠️ Si espone anche la parte IMPEGNATA (9/8): sono byte occupati da
  // scritture in corso, che il tetto conta ma che **non si possono cancellare**
  // per fare posto. Senza questo numero, il riquadro direbbe «usati X su 500»
  // e un rifiuto sembrerebbe arbitrario.
  const d = await dettaglioSpazio(me);
  // 133 t2: il totale è quello EFFETTIVO — se il pannello ha dato più spazio
  // a un piano, il riquadro dell'account deve mostrarlo, non promettere il
  // listino e applicare altro.
  const totale = (await limitiEffettiviDi(piano)).spazioMB * MB;
  return c.json({
    data: {
      ...statoSpazio(d.usato, totale),
      confermati: d.confermati,
      impegnati: d.impegnati,
      pro: piano !== "gratis",
      piano,
    },
  });
});

export default app;
