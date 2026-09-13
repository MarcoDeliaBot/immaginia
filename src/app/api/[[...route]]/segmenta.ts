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
import {
  FAL_SEGMENT_MODEL,
  FAL_SEGMENT_POINT_MODEL,
  FalApiError,
  segmentaConFal,
  segmentaConPunto,
} from "@/lib/server/fal-client";

// ─────────────────────────────────────────────────────────────────────────────
// QUOTA DEL MESE COLLEGATA DAL 119; I NUMERI SONO NEL PANNELLO ADMIN
// (limiti-piani). Stessa sequenza di `ai.ts`: limite a raffica → quota del
// mese (con l'interruttore dentro, come lì) → chiamata → consumo segnato SOLO
// se la chiamata è andata bene. SAM 2 costa crediti fal.ai veri a ogni
// chiamata: la rotta era l'unica delle due fal senza NESSUN controllo di
// piano — un free poteva chiamarla dieci volte al minuto, tutto il giorno.
// «Solo Pro» lo ha detto Marco (4/9): il cancello hasPro sta nel gestore, a
// valle della sola autenticazione; la quota del piano resta come secondo freno.
//
// ── VOCE 250/306 (lettera 273): SAM 2 COL PUNTO, COME CANVA ──
// Con `punti` (o `box`) nel corpo la rotta chiama `fal-ai/sam2/image` col
// punto CLICCATO e torna UNA maschera: l'oggetto, non sedici pezzi. Senza
// punti resta l'automatico di prima. I LIMITI (decisi con Marco, 12/9):
// lato massimo dell'immagine inviata 2.048 px; massimo 8 oggetti per foto —
// lo applica il PANNELLO (la rotta non ha memoria della foto), qui c'è solo
// il documento. Coordinate in PIXEL dell'immagine inviata.
// ─────────────────────────────────────────────────────────────────────────────

const BODY_LIMIT = 16 * 1024 * 1024;
const LATO_MASSIMO = 2048;
const PUNTI_MASSIMI = 8;
const requestSchema = z.object({
  image: z.string().min(1).max(15_000_000),
  punti: z.array(
    z.object({
      x: z.number().int().min(0),
      y: z.number().int().min(0),
      label: z.union([z.literal(0), z.literal(1)]).optional(),
    }),
  ).min(1).max(PUNTI_MASSIMI).optional(),
  box: z.object({
    x_min: z.number().int().min(0),
    y_min: z.number().int().min(0),
    x_max: z.number().int().min(0),
    y_max: z.number().int().min(0),
  }).optional(),
  larghezza: z.number().int().min(1).optional(),
  altezza: z.number().int().min(1).optional(),
}).strict();

interface SegmentaRouteDependencies {
  authenticate?: MiddlewareHandler;
  hasPro?: (userId: string, email?: string | null) => Promise<boolean>;
  fetcher?: typeof fetch;
  consumeLimit?: (key: string, limit: number, windowMs: number) => RateLimitDecision;
  /** Il conto della quota, iniettabile per non toccare il database nelle prove. */
  statoQuota?: typeof statoQuota;
  /** La lettura piano+usate+usateOggi, iniettabile: nelle prove il database non c'è. */
  letturaQuota?: (userId: string) => Promise<{ piano: Piano; usate: number; usateOggi: number; override?: number }>;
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

        const { image, punti, box, larghezza, altezza } = c.req.valid("json");
        const colPunto = Boolean(punti?.length || box);

        // ── I LIMITI DELLA 273, prima di chiamare fal ──
        // Il lato massimo (2.048 px): chi manda punti dichiara le misure —
        // senza, non si possono verificare i bordi (400 misura-mancante).
        if (colPunto && (larghezza === undefined || altezza === undefined)) {
          return c.json({ error: "misura-mancante" }, 400);
        }
        if (larghezza !== undefined && larghezza > LATO_MASSIMO) {
          return c.json({ error: "immagine-troppo-grande" }, 400);
        }
        if (altezza !== undefined && altezza > LATO_MASSIMO) {
          return c.json({ error: "immagine-troppo-grande" }, 400);
        }
        if (punti && larghezza !== undefined && altezza !== undefined) {
          const fuori = punti.some((p) => p.x >= larghezza || p.y >= altezza);
          if (fuori) return c.json({ error: "punto-fuori-immagine" }, 400);
        }
        if (box) {
          const fuoriBox = box.x_max >= larghezza! || box.y_max >= altezza! ||
            box.x_min > box.x_max || box.y_min > box.y_max;
          if (fuoriBox) return c.json({ error: "punto-fuori-immagine" }, 400);
        }

        const rate = takeRate(
          `fal-segmenta:${userId}:${getClientIp(c.req.raw.headers)}`,
          10,
          60_000,
        );
        if (!rate.allowed) {
          c.header("Retry-After", String(rate.retryAfter));
          return c.json({ error: "segmenta-rate-limit" }, 429);
        }

        const fuoriQuota = await bloccoQuota(c, "segmenta", dependencies.letturaQuota
          ? { conto, lettura: conUsateOggi(dependencies.letturaQuota) }
          : { conto });
        if (fuoriQuota) return fuoriQuota;

        // 120: il tetto GLOBALE (voce 162) — la somma di tutti, non la quota per utente.
        const raggiunto = await tettoGlobaleRaggiunto(userId, dependencies.tetto);
        if (raggiunto) {
          return c.json({ data: null, error: "quota-ai", usate: raggiunto.usate, quota: raggiunto.tetto, piano: raggiunto.piano }, 429);
        }

        try {
          // ── DUE MODELLI, UN CONTRATTO ── col punto (273) taglia l'oggetto
          // cliccato e torna UNA maschera; senza punti resta l'automatico.
          const modello = colPunto ? FAL_SEGMENT_POINT_MODEL : FAL_SEGMENT_MODEL;
          const maschere = colPunto
            ? await (async () => {
                const risultato = await segmentaConPunto({
                  image_url: image,
                  prompts: (punti ?? []).map((p) => ({ x: p.x, y: p.y, label: p.label ?? 1 })),
                  ...(box ? { box_prompts: [box] } : {}),
                  output_format: "png",
                }, { fetcher });
                return [{ url: risultato.image.url, width: risultato.image.width, height: risultato.image.height }];
              })()
            : await (async () => {
                const risultato = await segmentaConFal({
                  image_url: image,
                  output_format: "png",
                  points_per_side: 16,
                  pred_iou_thresh: 0.9,
                  stability_score_thresh: 0.95,
                  min_mask_region_area: 1024,
                }, { fetcher });
                return (risultato.individual_masks ?? [])
                  .filter((mask) => Boolean(mask?.url))
                  .slice(0, 16)
                  .map((mask) => ({
                    url: mask.url,
                    width: mask.width,
                    height: mask.height,
                  }));
              })();
          if (!maschere.length) {
            throw new FalApiError("fal.ai non ha riconosciuto oggetti separabili.");
          }
          await registraGenerazione({
            userId,
            operazione: "segmenta",
            modello,
            opzioni: {},
            esito: "ok",
            dettaglio: colPunto ? "segmentazione col punto (1 maschera)" : "chiamata fal.ai riuscita",
          });
          // Il consumo si segna qui e solo qui: una chiamata fallita non
          // mangia la quota (stessa legge di remove-bg).
          await segna(userId, "segmenta");
          c.header("Cache-Control", "private, no-store, max-age=0");
          return c.json({ masks: maschere });
        } catch (error) {
          const message = error instanceof Error
            ? error.message
            : "Non sono riuscito a separare gli oggetti.";
          await registraGenerazione({
            userId,
            operazione: "segmenta",
            modello: colPunto ? FAL_SEGMENT_POINT_MODEL : FAL_SEGMENT_MODEL,
            opzioni: {},
            esito: "errore",
            dettaglio: (error instanceof Error ? error.message : "fal.ai non ha risposto").slice(0, 500),
          });
          return c.json({ error: "segmenta-failed", message }, 502);
        }
      },
    );
};

export default createSegmentaRoute();
