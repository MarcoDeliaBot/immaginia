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
import {
  preparaOutpaint,
  type OutpaintDirection,
  type PreparedOutpaint,
} from "@/lib/server/outpaint-image";

// ─────────────────────────────────────────────────────────────────────────────
// QUOTA DEL MESE COLLEGATA DAL 119; I NUMERI SONO NEL PANNELLO ADMIN
// (limiti-piani). Stessa sequenza di `ai.ts` per le operazioni care:
// interruttore → (piano Pro) → limite a raffica → quota del mese → chiamata
// → consumo segnato SOLO se la chiamata è andata bene. L'outpaint costano
// crediti veri di fal.ai a ogni chiamata: senza quota, un free poteva chiamare
// FLUX Fill cinque volte al minuto, tutto il giorno, col conto di Marco.
// ─────────────────────────────────────────────────────────────────────────────

const BODY_LIMIT = 16 * 1024 * 1024;
const requestSchema = z.object({
  image: z.string().min(1).max(15_000_000),
  direzione: z.enum(["sinistra", "destra", "alto", "basso"]),
  pixel: z.number().int().min(32).max(2048),
}).strict();

type PrepareOutpaint = (
  source: string,
  direction: OutpaintDirection,
  pixels: number,
) => Promise<PreparedOutpaint>;

interface OutpaintRouteDependencies {
  authenticate?: MiddlewareHandler;
  hasPro?: (userId: string, email?: string | null) => Promise<boolean>;
  prepare?: PrepareOutpaint;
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

export const createOutpaintRoute = (dependencies: OutpaintRouteDependencies = {}) => {
  const authenticate = dependencies.authenticate ?? verifyAuth();
  const hasPro = dependencies.hasPro ?? puoUsareIlPro;
  const prepare = dependencies.prepare ?? preparaOutpaint;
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
        result.success ? undefined : c.json({ error: "richiesta-outpaint-non-valida" }, 400)
      )),
      async (c) => {
        const user = userOf(c);
        if (!user.id) return c.json({ error: "non-autenticato" }, 401);
        if (!(await hasPro(user.id, user.email))) {
          return c.json({ error: "premium-required", requiredPlan: "pro" }, 403);
        }

        const rate = takeRate(
          `fal-outpaint:${user.id}:${getClientIp(c.req.raw.headers)}`,
          5,
          60_000,
        );
        if (!rate.allowed) {
          c.header("Retry-After", String(rate.retryAfter));
          return c.json({ error: "outpaint-rate-limit" }, 429);
        }

        const fuoriQuota = await quotaEsaurita(c, "outpaint", conto);
        if (fuoriQuota) return fuoriQuota;

        // 120: il tetto GLOBALE (voce 162) — la somma di tutti, non la quota per utente.
        const raggiunto = await tettoGlobaleRaggiunto(user.id, dependencies.tetto);
        if (raggiunto) {
          return c.json({ data: null, error: "quota-ai", usate: raggiunto.usate, quota: raggiunto.tetto, piano: raggiunto.piano }, 429);
        }

        const input = c.req.valid("json");
        try {
          const prepared = await prepare(input.image, input.direzione, input.pixel);
          const result = await outpaintConFal({
            image_url: prepared.imageDataUrl,
            mask_url: prepared.maskDataUrl,
            prompt: "Seamlessly extend the image into the masked area, preserving its subject, style, lighting, perspective, texture and colors. Do not add text or borders.",
            num_images: 1,
            output_format: "png",
            safety_tolerance: "2",
          }, { fetcher });
          const image = result.images?.[0];
          if (!image?.url) {
            throw new FalApiError("fal.ai non ha restituito l'immagine espansa.");
          }
          // Il consumo si segna qui e solo qui: una chiamata fallita non
          // mangia la quota (stessa legge di remove-bg).
          await segna(user.id, "outpaint");
          // VOCE 117/331: la cronologia completa — il successo col modello vero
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
            width: image.width ?? prepared.width,
            height: image.height ?? prepared.height,
          });
        } catch (error) {
          const message = error instanceof Error
            ? error.message
            : "Non sono riuscito a espandere l'immagine.";
          await registraGenerazione({
            userId: user.id,
            operazione: "outpaint",
            modello: "fal-ai/flux-pro/v1/fill",
            esito: "errore",
            dettaglio: (error instanceof Error ? error.message : "fal.ai non ha risposto").slice(0, 500),
          });
          return c.json({ error: "outpaint-failed", message }, 502);
        }
      },
    );
};

export default createOutpaintRoute();
