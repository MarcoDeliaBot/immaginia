import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";
import { Hono, type Context, type MiddlewareHandler } from "hono";
import { z } from "zod";

import { statoQuota, type OperazioneAi } from "@/features/ai/quota";
import type { Piano } from "@/features/prezzi/listino";
import { tettoGlobaleRaggiunto, type DipendenzeTetto } from "@/lib/server/tetto-ai";
import { consumeRateLimit, type RateLimitDecision } from "@/lib/rate-limit";
import { puoUsareIlPro } from "@/lib/server/abbonamento";
import { FalApiError, vettorializzaConFal } from "@/lib/server/fal-client";

// ─────────────────────────────────────────────────────────────────────────────
// IL VETTORIALE AI (voce 60, incarico 150): una frase → un file vettoriale
// con Recraft V3, a crediti fal. Copia disciplinata della catena
// ingrandisci/voce: stessi cancelli nello stesso ordine.
//
// ── LE DUE FORME DI RISPOSTA ──
// La pagina di fal NON dichiara se, con `style: vector_illustration`, il file
// sia `image/svg+xml` o una bitmap. Quindi il server SCARICA il file col
// STESSO fetcher iniettabile (la prova non esce mai sulla rete) e guarda il
// content-type che arriva: svg → testo (max 2 MB) e il client lo mette sul
// foglio in forme MODIFICABILI; bitmap → data URL (max 8 MB) e il client
// propone la vectorizzazione col motore che c'è già. Nessuna prova può
// verificare il vero content-type senza spendere (0.8): per questo la cura
// regge in entrambi i casi.
// ─────────────────────────────────────────────────────────────────────────────

const MASSIMO_SVG_BYTE = 2 * 1024 * 1024;
const MASSIMO_BITMAP_BYTE = 8 * 1024 * 1024;

const SIZE_PER_FORMATO: Record<string, string> = {
  quadrato: "square_hd",
  orizzontale: "landscape_4_3",
  verticale: "portrait_4_3",
};

const requestSchema = z.object({
  prompt: z.string().trim().min(3).max(400),
  formato: z.enum(["quadrato", "orizzontale", "verticale"]),
  colori: z.array(z.string().regex(/^#[0-9a-fA-F]{6}$/)).max(5).optional(),
}).strict();

interface VettorialeRouteDependencies {
  authenticate?: MiddlewareHandler;
  hasPro?: (userId: string, email?: string | null) => Promise<boolean>;
  fetcher?: typeof fetch;
  consumeLimit?: (key: string, limit: number, windowMs: number) => RateLimitDecision;
  statoQuota?: typeof statoQuota;
  segnaConsumo?: (userId: string, operazione: OperazioneAi) => Promise<void>;
  tetto?: DipendenzeTetto;
  letturaQuota?: (userId: string) => Promise<{ piano: Piano; usate: number; override?: number }>;
}

const userOf = (c: {
  get: (key: "authUser") => { token?: { id?: unknown; email?: unknown } };
}) => {
  const token = c.get("authUser")?.token;
  return { id: typeof token?.id === "string" ? token.id : null };
};

/** La stessa risposta, lo stesso codice HTTP e lo stesso ordine di `ai.ts`. */
const quotaEsaurita = async (
  c: Context,
  operazione: OperazioneAi,
  conto: typeof statoQuota,
  lettura: (userId: string) => Promise<{ piano: Parameters<typeof conto>[1]; usate: number; override?: number }>,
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
    const esito = conto(letta.usate, letta.piano, letta.override);
    c.header("X-Quota-AI-Restanti", String(esito.restanti));
    if (!esito.esaurita) return null;
    return c.json(
      { data: null, error: "quota-ai", usate: esito.usate, quota: esito.quota, piano: letta.piano },
      429,
    );
  } catch {
    return null;
  }
};

export const createVettorialeRoute = (dependencies: VettorialeRouteDependencies = {}) => {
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
  const lettura = dependencies.letturaQuota ?? (async (userId: string) => {
    const { pianoPerLeQuote } = await import("@/lib/server/abbonamento");
    const { consumoDelMese } = await import("@/lib/server/consumo-ai");
    const [piano, usate] = await Promise.all([
      pianoPerLeQuote(userId),
      consumoDelMese(userId),
    ]);
    const { leggiLimiti } = await import("@/lib/server/limiti-piani");
    const limiti = await leggiLimiti().catch(() => null);
    return { piano, usate, override: limiti?.effettivi[piano]?.aiMese } as {
      piano: Piano;
      usate: number;
      override?: number;
    };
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
      if (!(await hasPro(user.id))) {
        return c.json({ error: "premium-required", requiredPlan: "pro" }, 403);
      }

      const rate = takeRate(`fal-vettoriale:${user.id}`, 5, 60_000);
      if (!rate.allowed) {
        c.header("Retry-After", String(rate.retryAfter));
        return c.json({ error: "vettoriale-rate-limit" }, 429);
      }

      const fuoriQuota = await quotaEsaurita(c, "vettoriale", conto, lettura);
      if (fuoriQuota) return fuoriQuota;

      // 120: il tetto GLOBALE (voce 162) — la somma di tutti, non la quota per utente.
      const raggiunto = await tettoGlobaleRaggiunto(user.id, dependencies.tetto);
      if (raggiunto) {
        return c.json({ data: null, error: "quota-ai", usate: raggiunto.usate, quota: raggiunto.tetto, piano: raggiunto.piano }, 429);
      }

      const input = c.req.valid("json");
      try {
        const risultato = await vettorializzaConFal({
          prompt: input.prompt,
          style: "vector_illustration" as const,
          size: SIZE_PER_FORMATO[input.formato],
          ...(input.colori?.length ? { colors: input.colori } : {}),
        }, { fetcher });
        const url = risultato.images?.[0]?.url;
        if (!url) {
          throw new FalApiError("fal.ai non ha restituito nessun file.");
        }
        // Il server SCARICA il file col fetcher iniettabile: niente URL di
        // terzi al client, e il content-type VERO decide la forma.
        const file = await fetcher(url);
        if (!file.ok) {
          throw new FalApiError("fal.ai non ha consegnato il file.");
        }
        const tipoMime = file.headers.get("content-type") ?? "";
        if (tipoMime.includes("svg")) {
          const svg = await file.text();
          if (svg.length > MASSIMO_SVG_BYTE) {
            return c.json({ error: "file-troppo-grande" }, 502);
          }
          // Il consumo si segna qui e solo qui: la generazione è avvenuta.
          await segna(user.id, "vettoriale");
          return c.json({ data: { tipo: "svg", svg } });
        }
        const byte = new Uint8Array(await file.arrayBuffer());
        if (byte.byteLength > MASSIMO_BITMAP_BYTE) {
          return c.json({ error: "file-troppo-grande" }, 502);
        }
        await segna(user.id, "vettoriale");
        return c.json({
          data: {
            tipo: "immagine",
            dataUrl: `data:${tipoMime || "image/png"};base64,${Buffer.from(byte).toString("base64")}`,
          },
        });
      } catch (error) {
        const message = error instanceof Error
          ? error.message
          : "Non sono riuscito a generare il vettoriale.";
        return c.json({ error: "vettoriale-failed", message }, 502);
      }
    },
  );
};

export default createVettorialeRoute();
