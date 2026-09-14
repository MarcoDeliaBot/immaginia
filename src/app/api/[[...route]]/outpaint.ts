import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";
import { Hono, type Context, type MiddlewareHandler } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";

import { statoQuota, type OperazioneAi } from "@/features/ai/quota";
import type { Piano } from "@/features/prezzi/listino";
import { bloccoQuota, conUsateOggi } from "@/lib/server/blocco-quota";
import { tettoGlobaleRaggiunto, type DipendenzeTetto } from "@/lib/server/tetto-ai";
import { consumeRateLimit, getClientIp, type RateLimitDecision } from "@/lib/rate-limit";
import { puoUsareIlPro } from "@/lib/server/abbonamento";
import { registraGenerazione } from "@/lib/server/registro-generazioni";
import { outpaintConReplicate, type ReplicateOutpaintResult } from "@/lib/server/replicate-outpaint";
import {
  preparaOutpaint,
  type OutpaintDirection,
  type PreparedOutpaint,
} from "@/lib/server/outpaint-image";

// ─────────────────────────────────────────────────────────────────────────────
// QUOTA DEL MESE COLLEGATA DAL 119; I NUMERI SONO NEL PANNELLO ADMIN
// (limiti-piani). Stessa sequenza di `ai.ts` per le operazioni care:
// interruttore → (piano Pro) → limite a raffica → quota del mese → chiamata
// → consumo segnato SOLO se la chiamata è andata bene.
// ── VOCE 254 (401): IL FORNITORE È REPLICATE (decisione del 30/8) ──
// FLUX.1 Fill [dev] su Replicate — 0,04 $ a immagine (docs/OUTPAINTING-SCELTA.md).
// Il 3/9 il merge a5f226d0 mise in produzione fal-ai/flux-pro/v1/fill a 0,05 $
// senza dichiararlo come cambio fornitore. Questa lettera riporta la produzione
// alla decisione del 30/8. Le altre rotte che usano fal (segmenta, SAM 2 col
// punto, ingrandisci, vettoriale) RESTANO SU FAL: questa lettera sposta una
// funzione, non il fornitore di tutta la casa.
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

type ChiamataOutpaint = (input: {
  image_url: string;
  mask_url: string;
  prompt: string;
}) => Promise<{ url: string; width?: number; height?: number }>;

interface OutpaintRouteDependencies {
  authenticate?: MiddlewareHandler;
  /** Il chiamata al fornitore: Replicate in produzione, finto nelle prove. */
  chiamata?: ChiamataOutpaint;
  hasPro?: (userId: string, email?: string | null) => Promise<boolean>;
  prepare?: PrepareOutpaint;
  consumeLimit?: (key: string, limit: number, windowMs: number) => RateLimitDecision;
  /** Il conto della quota, iniettabile per non toccare il database nelle prove. */
  statoQuota?: typeof statoQuota;
  /** La lettura piano+usate+usateOggi, iniettabile: nelle prove il database non c'è. */
  letturaQuota?: (userId: string) => Promise<{ piano: Piano; usate: number; usateOggi: number; override?: number }>;
  /** Il segna-consumo, iniettabile per le stesse prove. */
  segnaConsumo?: (userId: string, operazione: OperazioneAi) => Promise<void>;
  /** Le dipendenze del tetto globale, finte nelle prove. */
  tetto?: DipendenzeTetto;
  /** Il registro delle generazioni, iniettabile per le prove. */
  registra?: typeof registraGenerazione;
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


export const createOutpaintRoute = (dependencies: OutpaintRouteDependencies = {}) => {
  const authenticate = dependencies.authenticate ?? verifyAuth();
  const hasPro = dependencies.hasPro ?? puoUsareIlPro;
  const prepare = dependencies.prepare ?? preparaOutpaint;
  const chiamata = dependencies.chiamata ?? (async (input) => {
    const r = await outpaintConReplicate({
      image: input.image_url,
      mask: input.mask_url,
      prompt: input.prompt,
    });
    return r;
  });
  const registra = dependencies.registra ?? registraGenerazione;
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
          `outpaint:${user.id}:${getClientIp(c.req.raw.headers)}`,
          5,
          60_000,
        );
        if (!rate.allowed) {
          c.header("Retry-After", String(rate.retryAfter));
          return c.json({ error: "outpaint-rate-limit" }, 429);
        }

        const fuoriQuota = await bloccoQuota(c, "outpaint", dependencies.letturaQuota
          ? { conto, lettura: conUsateOggi(dependencies.letturaQuota) }
          : { conto });
        if (fuoriQuota) return fuoriQuota;

        // 120: il tetto GLOBALE (voce 162) — la somma di tutti, non la quota per utente.
        const raggiunto = await tettoGlobaleRaggiunto(user.id, dependencies.tetto);
        if (raggiunto) {
          return c.json({ data: null, error: "quota-ai", usate: raggiunto.usate, quota: raggiunto.tetto, piano: raggiunto.piano }, 429);
        }

        const input = c.req.valid("json");
        try {
          const prepared = await prepare(input.image, input.direzione, input.pixel);
          const image = await chiamata({
            image_url: prepared.imageDataUrl,
            mask_url: prepared.maskDataUrl,
            prompt: "Seamlessly extend the image into the masked area, preserving its subject, style, lighting, perspective, texture and colors. Do not add text or borders.",
          });
          if (!image?.url) {
            throw new Error("il fornitore non ha restituito l'immagine espansa.");
          }
          // Il consumo si segna qui e solo qui: una chiamata fallita non
          // mangia la quota (stessa legge di remove-bg).
          await segna(user.id, "outpaint");
          // VOCE 117/331: la cronologia completa — il successo col modello vero
          await registra({
            userId: user.id,
            operazione: "outpaint",
            modello: "black-forest-labs/flux-fill-dev",
            esito: "ok",
            opzioni: { direzione: input.direzione, pixel: input.pixel },
            dettaglio: "outpaint su Replicate riuscito",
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
          await registra({
            userId: user.id,
            operazione: "outpaint",
            modello: "black-forest-labs/flux-fill-dev",
            esito: "errore",
            opzioni: { direzione: input.direzione, pixel: input.pixel },
            dettaglio: (error instanceof Error ? error.message : "il fornitore non ha risposto").slice(0, 500),
          });
          return c.json({ error: "outpaint-failed", message }, 502);
        }
      },
    );
};

export default createOutpaintRoute();
