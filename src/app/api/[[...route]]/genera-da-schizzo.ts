import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";
import { Hono, type Context, type MiddlewareHandler } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";

import { statoQuota, type OperazioneAi } from "@/features/ai/quota";
import { tettoGlobaleRaggiunto, type DipendenzeTetto } from "@/lib/server/tetto-ai";
import { puoUsareIlPro } from "@/lib/server/abbonamento";
import { enforceAiRateLimit } from "./ai";

// ─────────────────────────────────────────────────────────────────────────────
// GENERA DA SCHIZZO (voce 295, registrata dopo la collisione con la 294
// «pagina dell'onestà»): lo schizzo disegnato a mano libera sul foglio
// (strumenti penna/forme già presenti) diventa un'illustrazione generata.
//
// ⚠️ PARTE A — LA CHIAMATA AL MODELLO È STUBBATA. Il modello non è ancora
// scelto: i candidati misurati sul catalogo fal il 7/9 sono nella ricevuta
// della lettera e la scelta spetta a Marco (costi e licenze dichiarati lì).
// Finché non arriva il sì, questa rotta esegue TUTTE LE GUARDIE nello stesso
// ordine di `ricostruisci.ts` e risponde con `modello-non-scelto`.
//
// Sequenza delle guardie (ordinata dalla lettera 294, mai un ordine diverso):
//   interruttore-ai → quota Pro → quota del mese → rate condiviso → tetto globale.
//
// DOMANDA APERTA PER MARCO (ricevuta): il prompt che guida lo stile è una
// costante fissa di casa (come PROMPT_COSTANTE in ricostruisci.ts) oppure
// l'utente sceglie uno stile (acquerello, flat design…)? Non deciso qui.
// ─────────────────────────────────────────────────────────────────────────────

const BODY_LIMIT = 16 * 1024 * 1024;

const requestSchema = z.object({
  schizzo: z
    .string()
    .min(1)
    .max(15_000_000)
    .refine((v) => v.startsWith("data:image/png;base64,"), {
      message: "lo schizzo deve essere un PNG in data URL",
    }),
}).strict();

interface SchizzoRouteDependencies {
  authenticate?: MiddlewareHandler;
  hasPro?: (userId: string, email?: string | null) => Promise<boolean>;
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

/** La stessa risposta, lo stesso codice HTTP e lo stesso ordine di `outpaint.ts`. */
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

export const createSchizzoRoute = (dependencies: SchizzoRouteDependencies = {}) => {
  const authenticate = dependencies.authenticate ?? verifyAuth();
  const hasPro = dependencies.hasPro ?? puoUsareIlPro;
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
        result.success ? undefined : c.json({ error: "richiesta-schizzo-non-valida" }, 400)
      )),
      async (c) => {
        // ── 1. INTERRUTTORE-ai (kill switch) ──
        try {
          const { statoAiOra } = await import("@/lib/server/interruttore-ai");
          const stato = await statoAiOra();
          if (!stato.acceso) {
            return c.json({ data: null, error: "ai-spenta", motivo: stato.motivo }, 503);
          }
        } catch {
          /* se non si riesce a leggere l'interruttore, l'AI resta accesa */
        }

        const user = userOf(c);
        if (!user.id) return c.json({ error: "non-autenticato" }, 401);

        // ── 2. QUOTA PRO (stesso schema dell'outpaint) ──
        if (!(await hasPro(user.id, user.email))) {
          return c.json({ error: "premium-required", requiredPlan: "pro" }, 403);
        }

        // ── 3. QUOTA DEL MESE ──
        const fuoriQuota = await quotaEsaurita(c, "schizzo", conto);
        if (fuoriQuota) return fuoriQuota;

        // ── 4. RATE-LIMIT CONDIVISO (il binario di `ai.ts`, scope dedicato) ──
        const blocked = await enforceAiRateLimit(c, "schizzo", 5);
        if (blocked) return blocked;

        // ── 5. TETTO GLOBALE (voce 162) ──
        const raggiunto = await tettoGlobaleRaggiunto(user.id, dependencies.tetto);
        if (raggiunto) {
          return c.json({ data: null, error: "quota-ai", usate: raggiunto.usate, quota: raggiunto.tetto, piano: raggiunto.piano }, 429);
        }

        // ── 6. LA CHIAMATA AL MODELLO: STUBBATA IN ATTESA DELLA SCELTA ──
        // Quando Marco sceglie, qui entra la funzione dedicata di
        // `fal-client.ts` (es. `schizzoConFal`, sul calco di `outpaintConFal`)
        // con il modello deciso, e il consumo si segna SOLO se riuscito:
        //   await segna(user.id, "schizzo");
        //   return c.json({ url: image.url, ... });
        void segna;
        const input = c.req.valid("json");
        return c.json({
          data: null,
          error: "modello-non-scelto",
          schizzoRicevuto: input.schizzo.length,
          messaggio:
            "Parte A: le guardie sono passate. Il modello non è ancora scelto — decisione di Marco (candidati e costi nella ricevuta della lettera).",
        }, 200);
      },
    );
};

export default createSchizzoRoute();
