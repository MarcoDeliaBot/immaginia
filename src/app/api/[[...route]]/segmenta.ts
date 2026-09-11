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
import { FalApiError, segmentaConFal } from "@/lib/server/fal-client";

// ─────────────────────────────────────────────────────────────────────────────
// QUOTA DEL MESE COLLEGATA DAL 119; I NUMERI SONO NEL PANNELLO ADMIN
// (limiti-piani). Stessa sequenza di `ai.ts`: limite a raffica → quota del
// mese (con l'interruttore dentro, come lì) → chiamata → consumo segnato SOLO
// se la chiamata è andata bene. SAM 2 costa crediti fal.ai veri a ogni
// chiamata: la rotta era l'unica delle due fal senza NESSUN controllo di
// piano — un free poteva chiamarla dieci volte al minuto, tutto il giorno.
// «Solo Pro» lo ha detto Marco (4/9): il cancello hasPro sta nel gestore, a
// valle della sola autenticazione; la quota del piano resta come secondo freno.
// ─────────────────────────────────────────────────────────────────────────────

const BODY_LIMIT = 16 * 1024 * 1024;
const requestSchema = z.object({
  image: z.string().min(1).max(15_000_000),
}).strict();

interface SegmentaRouteDependencies {
  authenticate?: MiddlewareHandler;
  hasPro?: (userId: string, email?: string | null) => Promise<boolean>;
  fetcher?: typeof fetch;
  consumeLimit?: (key: string, limit: number, windowMs: number) => RateLimitDecision;
  /** Il conto della quota, iniettabile per non toccare il database nelle prove. */
  statoQuota?: typeof statoQuota;
  /** Il segna-consumo, iniettabile per le stesse prove. */
  segnaConsumo?: (userId: string, operazione: OperazioneAi) => Promise<void>;
  /** Le dipendenze del tetto globale, finte nelle prove. */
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

export const createSegmentaRoute = (dependencies: SegmentaRouteDependencies = {}) => {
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
      /* contare non deve poter rompere una generazione riuscita */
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
        result.success ? undefined : c.json({ error: "richiesta-segmentazione-non-valida" }, 400)
      )),
      async (c) => {
        const user = userOf(c);
        if (!user.id) return c.json({ error: "non-autenticato" }, 401);
        // La separazione oggetti è un motorino Pro, come l'outpaint: il gate
        // sta qui al server, prima anche del conteggio dei colpi.
        if (!(await hasPro(user.id, user.email))) {
          return c.json({ error: "premium-required", requiredPlan: "pro" }, 403);
        }
        const userId = user.id;

        const rate = takeRate(
          `fal-segmenta:${userId}:${getClientIp(c.req.raw.headers)}`,
          10,
          60_000,
        );
        if (!rate.allowed) {
          c.header("Retry-After", String(rate.retryAfter));
          return c.json({ error: "segmenta-rate-limit" }, 429);
        }

        const fuoriQuota = await quotaEsaurita(c, "segmenta", conto);
        if (fuoriQuota) return fuoriQuota;

        // 120: il tetto GLOBALE (voce 162) — la somma di tutti, non la quota per utente.
        const raggiunto = await tettoGlobaleRaggiunto(userId, dependencies.tetto);
        if (raggiunto) {
          return c.json({ data: null, error: "quota-ai", usate: raggiunto.usate, quota: raggiunto.tetto, piano: raggiunto.piano }, 429);
        }

        try {
          const result = await segmentaConFal({
            image_url: c.req.valid("json").image,
            output_format: "png",
            points_per_side: 16,
            pred_iou_thresh: 0.9,
            stability_score_thresh: 0.95,
            min_mask_region_area: 1024,
          }, { fetcher });
          await registraGenerazione({
            userId,
            operazione: "segmenta",
            modello: "fal-ai/sam2/auto-segment",
            esito: "ok",
            dettaglio: "chiamata fal.ai riuscita",
          });
          const masks = (result.individual_masks ?? [])
            .filter((mask) => Boolean(mask?.url))
            .slice(0, 16)
            .map((mask) => ({
              url: mask.url,
              width: mask.width,
              height: mask.height,
            }));
          if (!masks.length) {
            throw new FalApiError("fal.ai non ha riconosciuto oggetti separabili.");
          }
          // Il consumo si segna qui e solo qui: una chiamata fallita non
          // mangia la quota (stessa legge di remove-bg).
          await segna(userId, "segmenta");
          c.header("Cache-Control", "private, no-store, max-age=0");
          return c.json({ masks });
        } catch (error) {
          const message = error instanceof Error
            ? error.message
            : "Non sono riuscito a separare gli oggetti.";
          await registraGenerazione({
            userId,
            operazione: "segmenta",
            modello: "fal-ai/sam2/auto-segment",
            esito: "errore",
            dettaglio: (error instanceof Error ? error.message : "fal.ai non ha risposto").slice(0, 500),
          });
          return c.json({ error: "segmenta-failed", message }, 502);
        }
      },
    );
};

export default createSegmentaRoute();
