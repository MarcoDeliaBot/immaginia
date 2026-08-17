// ─────────────────────────────────────────────────────────────────────────────
// RIPETERE SOLO IL SALVATAGGIO, E SOLO CON UNA RICEVUTA (voce 131, 15/8).
//
// ── ⚠️ CHE COSA E' CAMBIATO, E PERCHE' LA ROTTA E' USCITA DA `ai.ts` ──
// La prima stesura si fidava di due cose che arrivavano dal browser: una chiave
// UUID e dei byte. Chiedeva che la chiave AVESSE LA FORMA di un UUID e che i
// byte fossero leggibili da `sharp`, e non chiedeva altro. Cioe' chiunque
// avesse un account pagante poteva inventare una chiave e depositare
// un'immagine qualunque: il prefisso `generate/<utente>/` gli impediva di
// toccare i file altrui, non di riempire i propri.
//
// Adesso l'unica cosa che autorizza e' una RICEVUTA FIRMATA, e la chiave si
// prende **da dentro la ricevuta**: dal browser non arriva piu' niente che
// decida un nome di file.
//
// La rotta sta in un file suo, con le dipendenze iniettabili come
// `createPlannerExportRoute`, per una ragione precisa: dentro `ai.ts` non era
// eseguibile da nessuna prova, e infatti non la eseguiva nessuno — la prova in
// browser la sostituiva con una finta. Un gestore che nessuna prova esegue e'
// un gestore su cui nessuna prova dice niente.
//
// ── LE TRE COSE CHE QUI NON POSSONO SUCCEDERE ──
//   1. nessuna seconda generazione: non c'e' nessun fornitore in questo file;
//   2. nessun secondo addebito: non si chiama `segnaOperazione`, e l'oggetto
//      delle dipendenze non ha un contatore;
//   3. nessun deposito arbitrario: senza ricevuta valida non si arriva a
//      `conserva`, e il controesempio sta in `tests/riprova-tenuta-rotta.test.ts`.
// ─────────────────────────────────────────────────────────────────────────────
import { createHash } from "node:crypto";

import { zValidator } from "@hono/zod-validator";
import { Hono, type Context, type MiddlewareHandler } from "hono";
import { verifyAuth } from "@hono/auth-js";
import { z } from "zod";

import { tipoImmagineReale, type EsitoConservazione } from "@/lib/conservazione-generata";
import { consumeRateLimit, getClientIp } from "@/lib/rate-limit";
import { conservaConNota } from "@/lib/server/conserva-con-nota";
import { verificaRicevuta } from "@/lib/server/ricevuta-conservazione";

/**
 * I byte di un data URL, con il tipo dichiarato.
 *
 * ⚠️ Si accettano solo le immagini: questa stringa arriva dal browser e diventa
 * il contenuto di un file nostro. Il tipo dichiarato serve solo come ripiego
 * per l'annusata: quello che conta e' `tipoImmagineReale`, e poi il confronto
 * con la ricevuta.
 */
const DATA_URL_IMMAGINE = /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i;

const byteDelDataUrl = (grezzo: string): { dati: Buffer; contentType: string } | null => {
  const pezzi = DATA_URL_IMMAGINE.exec(grezzo.trim());
  if (!pezzi) return null;
  try {
    const dati = Buffer.from(pezzi[2], "base64");
    if (dati.byteLength === 0) return null;
    return { dati, contentType: pezzi[1].toLowerCase() };
  } catch {
    return null;
  }
};

const sha256Esa = (dati: Buffer | string) =>
  createHash("sha256").update(dati).digest("hex");

export interface RichiestaConserva {
  readonly userId: string;
  readonly chiave: string;
  readonly dati: Buffer;
  readonly contentType: string;
  readonly prompt: string;
  readonly misura: { readonly width: number; readonly height: number };
}

export interface DipendenzeRiprovaTenuta {
  readonly authenticate?: MiddlewareHandler;
  readonly consumeLimit?: typeof consumeRateLimit;
  readonly segreto?: () => string;
  readonly adesso?: () => number;
  readonly misura?: (dati: Buffer) => Promise<{ width: number; height: number } | null>;
  readonly conserva?: (r: RichiestaConserva) => Promise<EsitoConservazione>;
  readonly annota?: (userId: string) => Promise<void>;
}

const corpoAtteso = z.object({
  // ⚠️ `ricevuta`, e NON piu' `chiave`: il nome dice che cosa autorizza. Una
  // richiesta col vecchio campo non e' piu' valida, e non lo e' per costruzione.
  ricevuta: z.string().min(1).max(4_096),
  data: z.string().min(1).max(15_000_000),
  prompt: z.string().max(2_000).optional(),
});

const misuraPredefinita = async (bytes: Buffer) =>
  import("@/lib/server/misura-immagine")
    .then((modulo) => modulo.misuraImmagine(bytes))
    .catch((errore) => {
      console.error("[immagini] misura non riuscita", errore);
      return null;
    });

const annotaPredefinita = async (userId: string) => {
  const { conEsitoIntatto } = await import("@/lib/conservazione-generata");
  await conEsitoIntatto(null, () =>
    import("@/lib/server/conservazione-telemetria").then((m) =>
      m.registraConservazioneRecuperata(userId),
    ),
  );
};

export const creaRottaRiprovaTenuta = (dipendenze: DipendenzeRiprovaTenuta = {}) => {
  const authenticate = dipendenze.authenticate ?? verifyAuth();
  const consumeLimit = dipendenze.consumeLimit ?? consumeRateLimit;
  const misura = dipendenze.misura ?? misuraPredefinita;
  const annota = dipendenze.annota ?? annotaPredefinita;
  const conserva =
    dipendenze.conserva ??
    ((r: RichiestaConserva) =>
      conservaConNota(
        r.userId,
        {
          dati: r.dati,
          contentType: r.contentType,
          prompt: r.prompt,
          misura: r.misura,
          chiave: r.chiave,
        },
        "riprova",
      ));

  const limite = (c: Context) => {
    const ip = getClientIp(c.req.raw.headers);
    const esito = consumeLimit(`ai:riprova-tenuta:${ip}`, 20, 15 * 60_000);
    c.header("X-RateLimit-Remaining", String(esito.remaining));
    if (esito.allowed) return null;
    c.header("Retry-After", String(esito.retryAfter));
    return c.json({ ok: false, error: "rate-limit", retryAfter: esito.retryAfter }, 429);
  };

  return new Hono().post("/", authenticate, zValidator("json", corpoAtteso), async (c) => {
    const bloccato = limite(c);
    if (bloccato) return bloccato;

    const userId = c.get("authUser")?.token?.id;
    if (!userId) return c.json({ ok: false, error: "non-autorizzato" }, 401);

    const { ricevuta, data, prompt } = c.req.valid("json");

    // ── 1. LA RICEVUTA, PRIMA DI TUTTO ────────────────────────────────────
    const letta = verificaRicevuta(ricevuta, {
      ...(dipendenze.segreto ? { segreto: dipendenze.segreto } : {}),
      ...(dipendenze.adesso ? { adesso: dipendenze.adesso } : {}),
    });
    if (!letta.ok) {
      return c.json({ ok: false, error: "ricevuta-non-valida", motivo: letta.motivo }, 400);
    }

    // ⚠️ La ricevuta e' di CHI CHIEDE. Senza, una ricevuta legittima sarebbe
    // spendibile da chiunque altro l'avesse intercettata.
    if (letta.dati.userId !== String(userId)) {
      return c.json({ ok: false, error: "ricevuta-di-un-altro" }, 403);
    }

    // ── 2. I BYTE SONO QUELLI FIRMATI ─────────────────────────────────────
    const immagine = byteDelDataUrl(data);
    if (!immagine) return c.json({ ok: false, error: "immagine-non-valida" }, 400);
    if (sha256Esa(immagine.dati) !== letta.dati.sha256) {
      // E' l'attacco principale: una ricevuta vera riusata per altri byte.
      return c.json({ ok: false, error: "immagine-non-corrisponde" }, 400);
    }

    // ── 3. IL TIPO SI RILEGGE SUI BYTE E DEVE COMBACIARE ──────────────────
    // ⚠️ Il tipo dichiarato dal data URL non decide piu' niente: serve solo da
    // ripiego per i formati che non sappiamo annusare, e comunque deve
    // coincidere con quello firmato.
    const tipoVero = tipoImmagineReale(immagine.dati, immagine.contentType);
    if (tipoVero !== letta.dati.contentType) {
      return c.json({ ok: false, error: "tipo-non-corrisponde" }, 400);
    }

    // ── 4. LE MISURE SI RIMISURANO, NON SI CREDONO ────────────────────────
    const vera = await misura(immagine.dati);
    if (!vera) return c.json({ ok: false, error: "non-misurabile" }, 422);
    if (vera.width !== letta.dati.width || vera.height !== letta.dati.height) {
      return c.json({ ok: false, error: "misure-non-corrispondono" }, 400);
    }

    // ── 5. IL PROMPT E' QUELLO FIRMATO ────────────────────────────────────
    // Finisce nella riga che la persona rilegge nella sua pagina: se non fosse
    // legato, si potrebbe riscrivere la didascalia di una conservazione.
    const testo = prompt ?? "";
    if (sha256Esa(testo) !== letta.dati.promptSha256) {
      return c.json({ ok: false, error: "prompt-non-corrisponde" }, 400);
    }

    // ── 6. SOLO ADESSO SI SCRIVE ──────────────────────────────────────────
    // ⚠️ Ogni cosa che decide un nome di file viene dalla RICEVUTA: la chiave e
    // il tipo. Dal browser sono arrivati solo byte, gia' confrontati con la
    // loro impronta.
    const esito = await conserva({
      userId: String(userId),
      chiave: letta.dati.chiave,
      dati: immagine.dati,
      contentType: letta.dati.contentType,
      prompt: testo,
      misura: { width: vera.width, height: vera.height },
    });

    if (esito.stato === "conservata") {
      // Il lieto fine si registra come il guasto, e non puo' rompere niente:
      // l'immagine E' STATA CONSERVATA, e un 500 qui manderebbe a premere di
      // nuovo un pulsante che aveva gia' funzionato.
      await annota(String(userId));
      return c.json({ ok: true, tenuta: esito.indirizzo }, 200);
    }
    if (esito.stato === "fallita") {
      // 503 e non 200: «non ce l'ho fatta» deve vedersi anche nei registri.
      return c.json(
        { ok: false, error: "conservazione-fallita", motivo: esito.motivo },
        503,
      );
    }
    // «Non prevista» e «non autorizzata» arrivano qui insieme: per chi guarda
    // sono la stessa frase, e non sono un errore.
    return c.json({ ok: false, error: "non-prevista" }, 200);
  });
};

export default creaRottaRiprovaTenuta();
