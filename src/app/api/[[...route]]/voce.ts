import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";
import { Hono, type Context, type MiddlewareHandler } from "hono";
import { z } from "zod";

import { statoQuota, type OperazioneAi } from "@/features/ai/quota";
import type { Piano } from "@/features/prezzi/listino";
import { tettoGlobaleRaggiunto, type DipendenzeTetto } from "@/lib/server/tetto-ai";
import { consumeRateLimit, type RateLimitDecision } from "@/lib/rate-limit";
import { puoUsareIlPro } from "@/lib/server/abbonamento";
import { FalApiError, parlaConFal } from "@/lib/server/fal-client";

// ─────────────────────────────────────────────────────────────────────────────
// LA VOCE NARRANTE (voce 257, incarico 149): testo → WAV in italiano con
// Kokoro, a crediti fal. Copia disciplinata di `ingrandisci.ts` (147): stessi
// cancelli nello stesso ordine — interruttore → (piano Pro) → limite a
// raffica → quota del mese → tetto globale → chiamata → consumo segnato SOLO
// se la chiamata è andata bene.
//
// ── PERCHÉ IL WAV TORNA NEL CORPO, E NON L'URL DI FAL ──
// Il client non può contare su un URL di terzi: niente CORS garantito, e un
// file che vive solo su fal sparisce. Quindi il server SCARICA il WAV (col
// STESSO fetcher iniettabile: la prova non esce mai sulla rete) e lo
// restituisce come `audio/wav` con Content-Length, senza cache. Oltre 8 MB
// (valore di prodotto: ~7 minuti di voce) → 502 `audio-troppo-grande`.
// ─────────────────────────────────────────────────────────────────────────────

const MASSIMO_CARATTERI = 2_000; // valore di prodotto: 0,04 $ al peggio
const MASSIMO_WAV_BYTE = 8 * 1024 * 1024;

const requestSchema = z.object({
  testo: z.string().trim().min(1).max(MASSIMO_CARATTERI),
  voce: z.enum(["if_sara", "im_nicola"]),
}).strict();

interface VoceRouteDependencies {
  authenticate?: MiddlewareHandler;
  hasPro?: (userId: string, email?: string | null) => Promise<boolean>;
  fetcher?: typeof fetch;
  consumeLimit?: (key: string, limit: number, windowMs: number) => RateLimitDecision;
  statoQuota?: typeof statoQuota;
  segnaConsumo?: (userId: string, operazione: OperazioneAi) => Promise<void>;
  tetto?: DipendenzeTetto;
  /** La lettura piano+usate, iniettabile: nelle prove il database non c"è. */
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

export const createVoceRoute = (dependencies: VoceRouteDependencies = {}) => {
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

  return new Hono().post(
    "/",
    authenticate,
    zValidator("json", requestSchema, (result, c) => (
      result.success ? undefined : c.json({ error: "richiesta-voce-non-valida" }, 400)
    )),
    async (c) => {
      const user = userOf(c);
      if (!user.id) return c.json({ error: "non-autenticato" }, 401);
      if (!(await hasPro(user.id))) {
        return c.json({ error: "premium-required", requiredPlan: "pro" }, 403);
      }

      // Stessi numeri della catena fal (letti su ingrandisci.ts: 5/min per
      // utente, come da lettera).
      const rate = takeRate(`fal-voce:${user.id}`, 5, 60_000);
      if (!rate.allowed) {
        c.header("Retry-After", String(rate.retryAfter));
        return c.json({ error: "voce-rate-limit" }, 429);
      }

      const fuoriQuota = await quotaEsaurita(c, "voce", conto, lettura);
      if (fuoriQuota) return fuoriQuota;

      // 120: il tetto GLOBALE (voce 162) — la somma di tutti, non la quota per utente.
      const raggiunto = await tettoGlobaleRaggiunto(user.id, dependencies.tetto);
      if (raggiunto) {
        return c.json({ data: null, error: "quota-ai", usate: raggiunto.usate, quota: raggiunto.tetto, piano: raggiunto.piano }, 429);
      }

      const input = c.req.valid("json");
      try {
        const risultato = await parlaConFal({
          prompt: input.testo,
          voice: input.voce,
        }, { fetcher });
        if (!risultato.audio?.url) {
          throw new FalApiError("fal.ai non ha restituito l'audio.");
        }
        // Il server SCARICA il WAV col fetcher iniettabile: niente URL di
        // terzi al client, niente CORS, niente file che sparisce.
        const wav = await fetcher(risultato.audio.url);
        if (!wav.ok) {
          throw new FalApiError("fal.ai non ha consegnato il file audio.");
        }
        const byte = new Uint8Array(await wav.arrayBuffer());
        if (byte.byteLength > MASSIMO_WAV_BYTE) {
          return c.json({ error: "audio-troppo-grande" }, 502);
        }
        // Il consumo si segna qui e solo qui: una chiamata fallita non mangia
        // la quota (stessa legge di remove-bg).
        await segna(user.id, "voce");
        c.header("Content-Type", "audio/wav");
        c.header("Content-Length", String(byte.byteLength));
        c.header("Cache-Control", "private, no-store, max-age=0");
        return c.body(byte);
      } catch (error) {
        const message = error instanceof Error
          ? error.message
          : "Non sono riuscito a generare la voce.";
        return c.json({ error: "voce-failed", message }, 502);
      }
    },
  );
};

export default createVoceRoute();
