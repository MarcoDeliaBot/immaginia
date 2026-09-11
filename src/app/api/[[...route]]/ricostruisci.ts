import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";
import { Hono, type Context, type MiddlewareHandler } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";

import { statoQuota, type OperazioneAi } from "@/features/ai/quota";
import { tettoGlobaleRaggiunto, type DipendenzeTetto } from "@/lib/server/tetto-ai";
import { consumeRateLimit, getClientIp, type RateLimitDecision } from "@/lib/rate-limit";
import { puoUsareIlPro } from "@/lib/server/abbonamento";
import { registraGenerazione } from "@/lib/server/registro-generazioni";
import { FalApiError, outpaintConFal } from "@/lib/server/fal-client";

// ─────────────────────────────────────────────────────────────────────────────
// RICOSTRUISCI (voce 113, incarico 302): l'area pennellata della Gomma Magica
// viene RICOSTRUITA dal generativo. Lo stesso FLUX Fill dell'outpainting
// (fal-ai/flux-pro/v1/fill — già collegato in fal-client, nessun modello
// nuovo), qui con la maschera DEL pennello: nero resta, BIANCO si ricostruisce.
//
// Il prompt NON arriva dal client: è una costante di casa, pensata per
// continuare l'immagine senza inventare scritte o bordi.
//
// FLUX.1 Fill [dev] pesi non commerciali: SOLO via API, mai self-host
// (decisione voce 254). Costa crediti fal.ai veri a ogni chiamata: come
// l'outpaint, è SOLO Pro, con quota del mese, rate per utente+IP e tetto
// globale — la stessa sequenza, nello stesso ordine.
// ─────────────────────────────────────────────────────────────────────────────

const BODY_LIMIT = 16 * 1024 * 1024;
const PROMPT_COSTANTE =
  "Rebuild the masked area so it blends seamlessly with the rest of the image: " +
  "same subject, style, lighting, perspective, texture and colors. " +
  "Do not add text or borders.";

const requestSchema = z.object({
  image: z.string().min(1).max(15_000_000),
  mask: z.string().min(1).max(5_000_000),
}).strict();

interface RicostruisciRouteDependencies {
  authenticate?: MiddlewareHandler;
  hasPro?: (userId: string, email?: string | null) => Promise<boolean>;
  fetcher?: typeof fetch;
  consumeLimit?: (key: string, limit: number, windowMs: number) => RateLimitDecision;
  statoQuota?: typeof statoQuota;
  segnaConsumo?: (userId: string, operazione: OperazioneAi) => Promise<void>;
  tetto?: DipendenzeTetto;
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

/** La stessa risposta, lo stesso codice HTTP e lo stesso ordine di `ai.ts`. */
const quotaEsaurita = async (
  c: Context,
  operazione: OperazioneAi,
  conto: typeof statoQuota,
) => {
  // ── PRIMA L'INTERRUTTORE, POI LA QUOTA (stessa legge di `ai.ts`) ──────────
  try {
    const { statoAiOra } = await import("@/lib/server/interruttore-ai");
    const stato = await statoAiOra();
    if (!stato.acceso) {
      return c.json({ data: null, error: "ai-spenta", motivo: stato.motivo }, 503);
    }
  } catch {
    /* se non si riesce a leggere l'interruttore, l'AI resta accesa */
  }
  const userId = userOf(c).id;
  if (!userId) return null;
  try {
    const { pianoPerLeQuote } = await import("@/lib/server/abbonamento");
    const { consumoDelMese } = await import("@/lib/server/consumo-ai");
    const [piano, usate] = await Promise.all([
      pianoPerLeQuote(userId),
      consumoDelMese(userId),
    ]);
    // VOCE 161 (lettera 218): il tetto lo legge il LETTORE UNICO — base #133
    // più le righe per persona (regali del superuser, freno dell'admin).
    const { tettoAiDi } = await import("@/lib/server/quota-persona");
    const esito = conto(usate, piano, await tettoAiDi(userId, piano));
    c.header("X-Quota-AI-Restanti", String(esito.restanti));
    if (!esito.esaurita) return null;
    return c.json(
      { data: null, error: "quota-ai", usate: esito.usate, quota: esito.quota, piano },
      429,
    );
  } catch {
    /* se il conto non si può fare, si passa: bloccare per un difetto nostro
       farebbe pagare l'utente — il verso opposto a quello giusto */
    return null;
  }
};

export const createRicostruisciRoute = (
  dependencies: RicostruisciRouteDependencies = {},
) => {
  const authenticate = dependencies.authenticate ?? verifyAuth();
  const hasPro = dependencies.hasPro ?? puoUsareIlPro;
  const fetcher = dependencies.fetcher ?? fetch;
  const takeRate = dependencies.consumeLimit ?? consumeRateLimit;
  const conto = dependencies.statoQuota ?? statoQuota;
  const segna = dependencies.segnaConsumo ?? (async (userId: string, operazione: OperazioneAi) => {
    try {
      const { segnaConsumo } = await import("@/lib/server/consumo-ai");
      await segnaConsumo(userId, operazione);
    } catch {
      /* contare non deve poter rompere una ricostruzione riuscita */
    }
  });

  return new Hono()
    .use("*", bodyLimit({
      maxSize: BODY_LIMIT,
      onError: (c) => c.json({ error: "request-too-large" }, 413),
    }))
    .post(
      "/",
      authenticate,
      zValidator("json", requestSchema, (result, c) => (
        result.success ? undefined : c.json({ error: "richiesta-ricostruisci-non-valida" }, 400)
      )),
      async (c) => {
        const user = userOf(c);
        if (!user.id) return c.json({ error: "non-autenticato" }, 401);
        if (!(await hasPro(user.id, user.email))) {
          return c.json({ error: "premium-required", requiredPlan: "pro" }, 403);
        }

        const rate = takeRate(
          `ricostruisci:${user.id}:${getClientIp(c.req.raw.headers)}`,
          5,
          60_000,
        );
        if (!rate.allowed) {
          c.header("Retry-After", String(rate.retryAfter));
          return c.json({ error: "ricostruisci-rate-limit" }, 429);
        }

        const fuoriQuota = await quotaEsaurita(c, "outpaint", conto);
        if (fuoriQuota) return fuoriQuota;

        const raggiunto = await tettoGlobaleRaggiunto(user.id, dependencies.tetto);
        if (raggiunto) {
          return c.json({ data: null, error: "quota-ai", usate: raggiunto.usate, quota: raggiunto.tetto, piano: raggiunto.piano }, 429);
        }

        const input = c.req.valid("json");
        try {
          const result = await outpaintConFal({
            image_url: input.image,
            mask_url: input.mask,
            prompt: PROMPT_COSTANTE,
            num_images: 1,
            output_format: "png",
            safety_tolerance: "2",
          }, { fetcher });
          const image = result.images?.[0];
          if (!image?.url) {
            throw new FalApiError("fal.ai non ha restituito l'immagine ricostruita.");
          }
          await segna(user.id, "outpaint");
          await registraGenerazione({
            userId: user.id,
            operazione: "outpaint",
            modello: "fal-ai/flux-pro/v1/fill",
            esito: "ok",
            dettaglio: "chiamata fal.ai riuscita",
          });
          c.header("Cache-Control", "private, no-store, max-age=0");
          return c.json({
            url: image.url,
            width: image.width ?? 0,
            height: image.height ?? 0,
          });
        } catch (error) {
          const message = error instanceof Error
            ? error.message
            : "Non sono riuscito a ricostruire l'area.";
          await registraGenerazione({
            userId: user.id,
            operazione: "outpaint",
            modello: "fal-ai/flux-pro/v1/fill",
            esito: "errore",
            dettaglio: (error instanceof Error ? error.message : "fal.ai non ha risposto").slice(0, 500),
          });
          return c.json({ error: "ricostruisci-failed", message }, 502);
        }
      },
    );
};

export default createRicostruisciRoute();
