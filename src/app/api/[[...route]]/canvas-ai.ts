import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";
import { Hono, type MiddlewareHandler } from "hono";
import { z } from "zod";

import { suggerisciPer, type LivelloProposto, type SuggerimentoAI, type TelaAI } from "@/features/editor/utils/ai-canvas";
import {
  estraiPrimoJson,
  rispostaCanvasSchema,
  PROMPT_SISTEMA_CANVAS,
  TEMPERATURA_CANVAS,
  TOKEN_MASSIMI_CANVAS,
} from "@/lib/server/prompt-italiani";
import { bloccoQuota } from "@/lib/server/blocco-quota";
import { openrouterChat } from "@/lib/server/openrouter";
import { consumeRateLimit, getClientIp, type RateLimitDecision } from "@/lib/rate-limit";
import { registraGenerazione } from "@/lib/server/registro-generazioni";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 153→148, LETTERA 387 — LA ROTTA DEL CANVAS AI, CON I FRENI (piano §3/§4).
//
// La rotta chiede al modello SOLO JSON conforme a `RispostaCanvas` (strict):
// la validazione la fa lo schema, la bordatura la fa qui. QUALSIASI difetto —
// motore assente, JSON rotto, schema violato — NON è un errore per l'utente:
// la risposta è la proposta LOCALE deterministica (`suggerisciPer`) con
// `origine: "deterministica"`, e il pannello lo dirà onestamente.
//
// ── I FRENI, NELL'ORDINE (piano §4.2) ──
//   autenticazione → raffica 10/60 s → `bloccoQuota(c, "canvas-ai")`
//   (interruttore → quota mese → quota giorno: l'interruttore `aiGiorno`
//   dell'admin la spegne come tutte le altre rotte care, 269).
//   «canvas-ai» è in OPERAZIONI_CARE con costo stimato 0 € (catena gratuita
//   OpenRouter, precedente la 286) e il consumo si segna SOLO a chiamata
//   riuscita, come da legge comune delle rotte AI.
//
// La factory è iniettabile (idioma `createSegmentaRoute`/273 e la 286): le
// prove guidano l'app senza rete, senza database, senza chiavi.
// ─────────────────────────────────────────────────────────────────────────────

const corpoSchema = z.object({
  prompt: z.string().trim().min(2).max(300),
  larghezza: z.number().int().min(16).max(20_000),
  altezza: z.number().int().min(16).max(20_000),
  pagina: z.string().max(200).optional(),
}).strict();

export interface CanvasAiRouteDependencies {
  authenticate?: MiddlewareHandler;
  /** Il freno di raffica: 10 richieste / 60 s per utente+indirizzo (piano §3.3). */
  raffica?: (key: string, limit: number, windowMs: number) => RateLimitDecision;
  /** Il freno condiviso: interruttore → mese → giorno. */
  blocco?: typeof bloccoQuota;
  /** Il motore: la catena gratuita di OpenRouter. Iniettabile per le prove. */
  llm?: (
    prompt: string,
    system: string,
    opzioni?: { temperature?: number; maxTokens?: number },
  ) => Promise<string | null>;
  /** Il registro delle generazioni (idioma 288: opzioni con il prompt). */
  registra?: typeof registraGenerazione;
  /** Il segna-consumo: SOLO a chiamata riuscita, come da legge comune. */
  segna?: (userId: string, operazione: "canvas-ai") => Promise<void>;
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

/**
 * La proposta del modello diventa livelli della tela: coordinate BORDATE nel
 * foglio (il clamp, non il rifiuto — piano §3.2), testi già limitati dallo
 * schema, un id per livello. Qui non si giudica il gusto: si aggiusta la
 * geometria.
 */
export const livelliDaRisposta = (
  oggetti: readonly {
    tipo: LivelloProposto["tipo"];
    testo?: string;
    x: number;
    y: number;
    larghezza: number;
    altezza: number;
  }[],
  larghezzaFoglio: number,
  altezzaFoglio: number,
): LivelloProposto[] =>
  oggetti.map((o, i) => {
    const larghezza = Math.min(o.larghezza, larghezzaFoglio);
    const altezza = Math.min(o.altezza, altezzaFoglio);
    return {
      id: `canvas-ai-${i + 1}`,
      tipo: o.tipo,
      ...(o.testo !== undefined ? { testo: o.testo } : {}),
      x: Math.round(Math.min(Math.max(0, o.x), larghezzaFoglio - larghezza)),
      y: Math.round(Math.min(Math.max(0, o.y), altezzaFoglio - altezza)),
      larghezza: Math.round(larghezza),
      altezza: Math.round(altezza),
    };
  });

export const createCanvasAiRoute = (dipendenze: CanvasAiRouteDependencies = {}) => {
  const authenticate = dipendenze.authenticate ?? verifyAuth();
  const raffica = dipendenze.raffica ?? consumeRateLimit;
  const blocco = dipendenze.blocco ?? bloccoQuota;
  const llm = dipendenze.llm ?? openrouterChat;
  const registra = dipendenze.registra ?? registraGenerazione;
  const segna = dipendenze.segna ?? (async (userId: string) => {
    try {
      const { segnaConsumo } = await import("@/lib/server/consumo-ai");
      await segnaConsumo(userId, "canvas-ai");
    } catch {
      /* contare non deve poter rompere una generazione riuscita */
    }
  });

  return new Hono().post(
    "/",
    authenticate,
    zValidator("json", corpoSchema, (result, c) => (
      result.success ? undefined : c.json({ error: "richiesta-canvas-non-valida" }, 400)
    )),
    async (c) => {
      const user = userOf(c);
      if (!user.id) return c.json({ error: "non-autenticato" }, 401);
      const userId = user.id;

      // ── FRENO 1: la raffica (10/60 s) ──
      const rate = raffica(
        `canvas-ai:${userId}:${getClientIp(c.req.raw.headers)}`,
        10,
        60_000,
      );
      if (!rate.allowed) {
        c.header("Retry-After", String(rate.retryAfter));
        return c.json({ error: "canvas-ai-rate-limit" }, 429);
      }

      // ── FRENO 2: il freno condiviso (interruttore → mese → giorno) ──
      const fuoriQuota = await blocco(c, "canvas-ai");
      if (fuoriQuota) return fuoriQuota;

      const { prompt, larghezza, altezza, pagina } = c.req.valid("json");
      const tela: TelaAI = { formato: { larghezza, altezza }, oggetti: [] };
      const richiestoUtente =
        `Formato del foglio: ${larghezza}×${altezza} px.` +
        (pagina ? ` Pagina: ${pagina}.` : "") +
        ` L'utente vuole: ${prompt}`;

      const propostaLocale = () =>
        c.json({ origine: "deterministica", suggerimenti: suggerisciPer(tela) });

      try {
        const grezzo = await llm(richiestoUtente, PROMPT_SISTEMA_CANVAS, {
          temperature: TEMPERATURA_CANVAS,
          maxTokens: TOKEN_MASSIMI_CANVAS,
        });
        if (!grezzo) throw new Error("il motore non ha risposto");
        const risposta = rispostaCanvasSchema.parse(estraiPrimoJson(grezzo));
        const livelli = livelliDaRisposta(risposta.oggetti, larghezza, altezza);
        if (!livelli.length) throw new Error("la risposta non ha oggetti utilizzabili");

        const proposta: SuggerimentoAI = {
          id: `canvas-ai-${Date.now()}`,
          // 398: la descrizione è una CHIAVE con parametri — la proposta porta
          // N livelli dentro il formato, il prompt vive nel registro (idioma 288).
          descrizione: "aiCanvas.sugDentroMolti",
          parametri: { n: String(livelli.length) },
          gesto: "aggiungi",
          livelli,
          costo: 0,
          confermato: false,
        };
        // La chiamata È riuscita: si registra (idioma 288, il prompt nelle
        // opzioni) e si segna il consumo — mai prima, mai sul ripiego locale.
        await registra({
          userId,
          operazione: "canvas-ai",
          modello: "openrouter:free",
          opzioni: { prompt },
          esito: "ok",
          dettaglio: `proposta canvas: ${livelli.length} livelli`,
        });
        await segna(userId, "canvas-ai");
        c.header("Cache-Control", "private, no-store, max-age=0");
        return c.json({ origine: "ai", suggerimenti: [proposta] });
      } catch {
        // QUALSIASI difetto → proposta locale, 200: l'utente non deve pagare
        // un nostro guasto con un errore (piano §3.2).
        return propostaLocale();
      }
    },
  );
};

export default createCanvasAiRoute();
