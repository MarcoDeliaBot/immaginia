import { z } from "zod";
import { HTTPException } from "hono/http-exception";
import { Hono } from "hono";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { enforceAiRateLimit } from "./ai";
import { openrouterChat } from "@/lib/server/openrouter";
import { tettoGlobaleRaggiunto } from "@/lib/server/tetto-ai";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 156 — LA ROTTA DEL PONTE: molte scritte → una sola chiamata di traduzione.
//
// Il servizio NON è nuovo: è il gateway che l'app ha già (`lib/server/openrouter.ts`,
// voce 107, modelli :free — zero costo, stessa chiave di /api/ai/translate). Quel
// gateway però traduce UN testo per chiamata (così lo usa Magic Switch): un poster
// con dieci scritte farebbe dieci giri di freno. Questa rotta porta l'intero
// quaderno di caselle in UNA chiamata, con le stesse protezioni della /translate
// (freno condiviso 166 + tetto globale 162).
//
// Il mancato servizio NON è un errore: se il gateway non risponde la rotta torna
// `servizioAssente: true` e traduzioni vuote — è il nucleo (`ricomponi`) che a
// quel punto mostra le scritte ORIGINALI come caselle modificabili, perché «se un
// passaggio fallisce si mostra l'ORIGINALE, mai una traduzione inventata».
// ─────────────────────────────────────────────────────────────────────────────

const MAX_CASELLE = 40;

const corpoSchema = z.object({
  testi: z
    .record(z.string().min(1).max(64), z.string().min(1).max(2000))
    .refine((t) => Object.keys(t).length <= MAX_CASELLE, {
      message: `troppe caselle (massimo ${MAX_CASELLE})`,
    }),
  // il nome della lingua in italiano, com'è già per /api/ai/translate («inglese»)
  lingua: z.string().trim().min(2).max(40),
});

/** Il primo blocco {...} della risposta: i modelli free amano il preambolo. */
const estraiJson = (testo: string): unknown | null => {
  const inizio = testo.indexOf("{");
  const fine = testo.lastIndexOf("}");
  if (inizio < 0 || fine <= inizio) return null;
  try {
    return JSON.parse(testo.slice(inizio, fine + 1));
  } catch {
    return null;
  }
};

const app = new Hono()
  .use("*", verifyAuth())
  .post(
    "/",
    zValidator("json", corpoSchema),
    async (c) => {
      const blocked = await enforceAiRateLimit(c, "traduzione-immagine", 20);
      if (blocked) return blocked;
      // 166/162: le stesse regole della /translate — il tetto globale conta qui pure.
      const utenteId = c.get("authUser")?.token?.id;
      const tettoGlobale =
        typeof utenteId === "string" ? await tettoGlobaleRaggiunto(utenteId) : null;
      if (tettoGlobale) {
        return c.json(
          { data: null, error: "quota-ai", usate: tettoGlobale.usate, quota: tettoGlobale.tetto, piano: tettoGlobale.piano },
          429,
        );
      }

      const { testi, lingua } = c.req.valid("json");
      const voci = Object.entries(testi);
      if (voci.length === 0) return c.json({ traduzioni: {}, servizioAssente: true });

      // Il quaderno: righe numerate, una casella per riga. La numerazione
      // torna indietro identica — nessun id si insegna al modello.
      const quaderno = voci
        .map(([id, testo], i) => `${i + 1}. ${testo.replace(/\s+/g, " ").slice(0, 500)}`)
        .join("\n");
      const sistema = [
        "Sei un traduttore professionista di testi per immagini: cartelli, poster, volantini, grafiche.",
        `Traduci ogni riga in: ${lingua}.`,
        "REGOLE FERREE: i nomi propri restano identici; i numeri (prezzi, date, quantità) restano identici; il senso delle negazioni si conserva sempre; la traduzione resta breve come l'originale, perché deve stare nello stesso spazio; se una riga è già nella lingua richiesta, copiala identica.",
        'Rispondi SOLO con JSON, nessun testo fuori dal JSON: {"traduzioni":[{"n":1,"testo":"…"},{"n":2,"testo":"…"}]} dove n è il numero della riga.',
      ].join(" ");

      const risposta = await openrouterChat(quaderno, sistema);
      if (!risposta) return c.json({ traduzioni: {}, servizioAssente: true });

      const parsed = estraiJson(risposta) as
        | { traduzioni?: { n?: number | string; testo?: string }[] }
        | null;
      const righe = Array.isArray(parsed?.traduzioni) ? parsed!.traduzioni! : [];
      const traduzioni: Record<string, string> = {};
      for (const r of righe) {
        const i = Number(r?.n);
        if (!Number.isInteger(i) || i < 1 || i > voci.length) continue;
        if (typeof r?.testo !== "string" || r.testo.trim().length === 0) continue;
        const [id] = voci[i - 1]!;
        traduzioni[id] = r.testo.trim().slice(0, 2000);
      }
      return c.json({ traduzioni, servizioAssente: false });
    },
  );

export default app;
