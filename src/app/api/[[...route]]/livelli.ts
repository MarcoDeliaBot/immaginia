import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";
import { Hono, type Context, type MiddlewareHandler } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";

import { statoQuota, type OperazioneAi } from "@/features/ai/quota";
import type { Piano } from "@/features/prezzi/listino";
import { tettoGlobaleRaggiunto, type DipendenzeTetto } from "@/lib/server/tetto-ai";
import { consumeRateLimit, getClientIp, type RateLimitDecision } from "@/lib/rate-limit";
import { puoUsareIlPro } from "@/lib/server/abbonamento";
import { registraGenerazione } from "@/lib/server/registro-generazioni";
import { FalApiError, outpaintConFal, FAL_OUTPAINT_MODEL } from "@/lib/server/fal-client";

// ─────────────────────────────────────────────────────────────────────────────
// I LIVELLI MAGICI GENERATIVI (voce 306, incarico 340): l'unione di TUTTE le
// maschere dei soggetti (SAM 2, rotta `segmenta`) va in FLUX Fill Pro e lo
// sfondo viene RICOSTRUITO davvero senza le sagome. UNA ricostruzione sola a
// scomposizione: il conto non scala col numero di oggetti (~0,06 €).
//
// Copia disciplinata di `voce.ts` (149) — stessi cancelli nello stesso ordine:
// interruttore → piano Pro → limite a raffica → quota del mese → tetto globale
// → chiamata → consumo segnato SOLO se la chiamata è andata bene. Il rate
// porta anche l'IP come in `ricostruisci.ts` (113): è la famiglia delle rotte
// immagine.
//
// ── PERCHÉ L'IMMAGINE TORNA NEL CORPO, E NON L'URL DI FAL ──
// Stessa legge del WAV della 338: il client non può contare su un URL di
// terzi (niente CORS garantito, un file su fal sparisce). Quindi il server
// SCARICA l'immagine (col fetcher iniettabile: la prova non esce mai sulla
// rete) e la restituisce nel corpo come `image/png`, senza cache. Oltre
// 16 MB → 502 `livelli-troppo-grande`.
//
// Il prompt del client è OPZIONALE (voce 340): se non arriva, vale la
// costante di casa — riempi il buco con solo sfondo, senza inventare oggetti.
// ─────────────────────────────────────────────────────────────────────────────

const BODY_LIMIT = 16 * 1024 * 1024;
const MASSIMO_IMMAGINE_BYTE = 16 * 1024 * 1024;

const PROMPT_COSTANTE =
  "Fill the white masked area with a plausible natural background that continues " +
  "the surrounding scene: same lighting, perspective, depth of field, texture and " +
  "colors. Fill with empty background only — do not draw new objects, people, " +
  "text or borders.";

const requestSchema = z.object({
  image: z.string().min(1).max(15_000_000),
  mask: z.string().min(1).max(5_000_000),
  prompt: z.string().trim().min(1).max(600).optional(),
}).strict();

interface LivelliRouteDependencies {
  authenticate?: MiddlewareHandler;
  hasPro?: (userId: string, email?: string | null) => Promise<boolean>;
  fetcher?: typeof fetch;
  consumeLimit?: (key: string, limit: number, windowMs: number) => RateLimitDecision;
  statoQuota?: typeof statoQuota;
  segnaConsumo?: (userId: string, operazione: OperazioneAi) => Promise<void>;
  tetto?: DipendenzeTetto;
  /** La lettura piano+usate, iniettabile: nelle prove il database non c'è. */
  letturaQuota?: (userId: string) => Promise<{ piano: Piano; usate: number; override?: number }>;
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
  lettura: (userId: string) => Promise<{ piano: Piano; usate: number; override?: number }>,
) => {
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
    const letta = await lettura(userId);
    const esito = conto(letta.usate, letta.piano, (letta as { override?: number }).override);
    if (!esito.esaurita) return null;
    return c.json(
      { data: null, error: "quota-ai", usate: esito.usate, quota: esito.quota, piano: letta.piano },
      429,
    );
  } catch {
    return null;
  }
};

export const createLivelliRoute = (dependencies: LivelliRouteDependencies = {}) => {
  const authenticate = dependencies.authenticate ?? verifyAuth();
  const hasPro = dependencies.hasPro ?? puoUsareIlPro;
  const fetcher = dependencies.fetcher ?? fetch;
  const takeRate = dependencies.consumeLimit ?? consumeRateLimit;
  const conto = dependencies.statoQuota ?? statoQuota;
  const lettura = dependencies.letturaQuota ?? (async (userId: string): Promise<{ piano: Piano; usate: number; override?: number }> => {
    const { pianoPerLeQuote } = await import("@/lib/server/abbonamento");
    const { consumoDelMese } = await import("@/lib/server/consumo-ai");
    const [piano, usate] = await Promise.all([
      pianoPerLeQuote(userId),
      consumoDelMese(userId),
    ]);
    // VOCE 161 (lettera 218): il lettore unico, base #133 più le righe persona.
    const { tettoAiDi } = await import("@/lib/server/quota-persona");
    return { piano: piano as Piano, usate, override: await tettoAiDi(userId, piano as Piano) };
  });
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
        result.success ? undefined : c.json({ error: "richiesta-livelli-non-valida" }, 400)
      )),
      async (c) => {
        const user = userOf(c);
        if (!user.id) return c.json({ error: "non-autenticato" }, 401);
        if (!(await hasPro(user.id, user.email))) {
          return c.json({ error: "premium-required", requiredPlan: "pro" }, 403);
        }

        // Stessi numeri della famiglia immagine (letti su ricostruisci.ts:
        // 5/min per utente+IP, come da lettera).
        const rate = takeRate(
          `fal-livelli:${user.id}:${getClientIp(c.req.raw.headers)}`,
          5,
          60_000,
        );
        if (!rate.allowed) {
          c.header("Retry-After", String(rate.retryAfter));
          return c.json({ error: "livelli-rate-limit" }, 429);
        }

        const fuoriQuota = await quotaEsaurita(c, "livelli", conto, lettura);
        if (fuoriQuota) return fuoriQuota;

        // 120: il tetto GLOBALE (voce 162) — la somma di tutti, non la quota per utente.
        const raggiunto = await tettoGlobaleRaggiunto(user.id, dependencies.tetto);
        if (raggiunto) {
          return c.json({ data: null, error: "quota-ai", usate: raggiunto.usate, quota: raggiunto.tetto, piano: raggiunto.piano }, 429);
        }

        const input = c.req.valid("json");
        try {
          const risultato = await outpaintConFal({
            image_url: input.image,
            mask_url: input.mask,
            prompt: input.prompt ?? PROMPT_COSTANTE,
            num_images: 1,
            output_format: "png",
          }, { fetcher });
          const image = risultato.images?.[0];
          if (!image?.url) {
            throw new FalApiError("fal.ai non ha restituito lo sfondo ricostruito.");
          }
          // Il server SCARICA l'immagine: niente URL di terzi al client.
          const risposta = await fetcher(image.url);
          if (!risposta.ok) {
            throw new FalApiError("fal.ai non ha consegnato il file immagine.");
          }
          const byte = new Uint8Array(await risposta.arrayBuffer());
          if (byte.byteLength > MASSIMO_IMMAGINE_BYTE) {
            await registraGenerazione({
              userId: user.id,
              operazione: "livelli",
              modello: FAL_OUTPAINT_MODEL,
              esito: "errore",
              dettaglio: `sfondo ricostruito oltre il tetto (${byte.byteLength} byte)`,
            });
            return c.json({ error: "livelli-troppo-grande" }, 502);
          }
          // Il consumo si segna qui e solo qui: una chiamata fallita non mangia
          // la quota (stessa legge della voce).
          await segna(user.id, "livelli");
          await registraGenerazione({
            userId: user.id,
            operazione: "livelli",
            modello: FAL_OUTPAINT_MODEL,
            esito: "ok",
            costoStimatoEuro: 0.06,
            dettaglio: "sfondo ricostruito con FLUX Fill Pro (una ricostruzione per N soggetti)",
          });
          c.header("Content-Type", "image/png");
          c.header("Content-Length", String(byte.byteLength));
          c.header("Cache-Control", "private, no-store, max-age=0");
          return c.body(byte);
        } catch (error) {
          const message = error instanceof Error
            ? error.message
            : "Non sono riuscito a ricostruire lo sfondo.";
          await registraGenerazione({
            userId: user.id,
            operazione: "livelli",
            modello: FAL_OUTPAINT_MODEL,
            esito: "errore",
            dettaglio: (error instanceof Error ? error.message : "fal.ai non ha risposto").slice(0, 500),
          });
          return c.json({ error: "livelli-failed", message }, 502);
        }
      },
    );
};

export default createLivelliRoute();
