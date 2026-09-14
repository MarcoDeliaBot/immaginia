import { Hono } from "hono";
import { z } from "zod";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";
import { Context } from "hono";

import { statoQuota, type OperazioneAi } from "@/features/ai/quota";
import type { Piano } from "@/features/prezzi/listino";
import { bloccoQuota, conUsateOggi } from "@/lib/server/blocco-quota";
import { tettoGlobaleRaggiunto, type DipendenzeTetto } from "@/lib/server/tetto-ai";
import { puoUsareIlPro } from "@/lib/server/abbonamento";
import { enforceAiRateLimit } from "./ai";
import { FalApiError, vettorialeConFal } from "@/lib/server/fal-client";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 60 — VETTORIALE AI: testo → illustrazione vettoriale generata.
//
// Il gemello di `outpaint.ts`, stessa struttura e stesso rito:
//   autenticazione → quota Pro (403 premium-required) → freno condiviso →
//   quota del mese (con l'interruttore) → tetto globale 162 → fal.ai →
//   consumo segnato SOLO se la chiamata è riuscita.
//
// Il modello è `fal-ai/recraft/v3/text-to-image` con stile
// `vector_illustration` — 0,08 $/immagine (misurato sul catalogo fal il 6/9).
// Il freno è il binario condiviso di `ai.ts` (`enforceAiRateLimit`, che è la
// chiamata `consumeRateLimitCondiviso` col getDb giusto): nessun contatore o
// tetto parallelo, come ordinato.
// ─────────────────────────────────────────────────────────────────────────────

const requestSchema = z.object({
  prompt: z.string().trim().min(2).max(1_000),
}).strict();

interface VettorialeRouteDependencies {
  authenticate?: ReturnType<typeof verifyAuth>;
  hasPro?: (userId: string, email?: string | null) => Promise<boolean>;
  /** Il freno a raffica, iniettabile per le prove (idioma 387): il valore
   *  predefinito È il binario condiviso di `ai.ts` — nessuna strada parallela. */
  raffica?: (
    c: Context,
    nome: string,
    quante: number,
  ) => Promise<Response | null>;
  fetcher?: typeof fetch;
  conto?: typeof statoQuota;
  /** La lettura piano+usate+usateOggi, iniettabile: nelle prove il database non c'è. */
  letturaQuota?: (userId: string) => Promise<{ piano: Piano; usate: number; usateOggi: number; override?: number }>;
  tetto?: DipendenzeTetto;
  segna?: (userId: string, operazione: OperazioneAi) => Promise<void>;
}

const userOf = (c: {
  get: (key: "authUser") => { token?: { id?: unknown; email?: unknown } };
}) => {
  const token = c.get("authUser")?.token;
  return {
    id: typeof token?.id === "string" ? token.id : null,
    email: typeof token?.email === "string" ? token.email : null,
  };
};


export const createVettorialeRoute = (dependencies: VettorialeRouteDependencies = {}) => {
  const authenticate = dependencies.authenticate ?? verifyAuth();
  const hasPro = dependencies.hasPro ?? puoUsareIlPro;
  const freno = dependencies.raffica ?? enforceAiRateLimit;
  const fetcher = dependencies.fetcher ?? fetch;
  const conto = dependencies.conto ?? statoQuota;
  const segna = dependencies.segna ?? (async (userId: string, operazione: OperazioneAi) => {
    try {
      const { segnaConsumo } = await import("@/lib/server/consumo-ai");
      await segnaConsumo(userId, operazione);
    } catch {
      /* contare non deve poter rompere una generazione riuscita */
    }
  });

  return new Hono().post(
    "/",
    authenticate,
    zValidator("json", requestSchema, (result, c) => (
      result.success ? undefined : c.json({ error: "richiesta-vettoriale-non-valida" }, 400)
    )),
    async (c) => {
      const user = userOf(c);
      if (!user.id) return c.json({ error: "non-autenticato" }, 401);
      if (!(await hasPro(user.id, user.email))) {
        return c.json({ error: "premium-required", requiredPlan: "pro" }, 403);
      }

      const blocked = await freno(c, "vettoriale", 5);
      if (blocked) return blocked;

      const fuoriQuota = await bloccoQuota(c, "vettoriale", dependencies.letturaQuota
          ? { conto, lettura: conUsateOggi(dependencies.letturaQuota) }
          : { conto });
      if (fuoriQuota) return fuoriQuota;

      // 162: il tetto GLOBALE — la somma di tutti, non la quota per utente.
      const raggiunto = await tettoGlobaleRaggiunto(user.id, dependencies.tetto);
      if (raggiunto) {
        return c.json({ data: null, error: "quota-ai", usate: raggiunto.usate, quota: raggiunto.tetto, piano: raggiunto.piano }, 429);
      }

      const { prompt } = c.req.valid("json");
      try {
        const result = await vettorialeConFal({
          prompt,
          style: "vector_illustration",
          output_format: "png",
          num_images: 1,
        }, { fetcher });
        const image = result.images?.[0];
        if (!image?.url) {
          throw new FalApiError("fal.ai non ha restituito l'illustrazione.");
        }
        // Il consumo si segna qui e solo qui: una chiamata fallita non
        // mangia la quota (stessa legge di remove-bg e outpaint).
        await segna(user.id, "vettoriale");
        c.header("Cache-Control", "private, no-store, max-age=0");
        return c.json({
          url: image.url,
          width: image.width ?? null,
          height: image.height ?? null,
        });
      } catch (error) {
        const message = error instanceof Error
          ? error.message
          : "Non sono riuscito a generare l'illustrazione.";
        return c.json({ error: "vettoriale-failed", message }, 502);
      }
    },
  );
};

export default createVettorialeRoute();
