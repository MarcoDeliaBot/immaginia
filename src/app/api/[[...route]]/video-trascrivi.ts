// ─────────────────────────────────────────────────────────────────────────────
// SOTTOTITOLI AUTOMATICI DAL SERVIZIO SELF-HOSTED (voce 256, tranche 1).
//
// La strada: lo Studio Video prepara il WAV del montaggio (ffmpeg, già lì),
// lo manda QUI, e qui va al servizio faster-whisper dichiarato in
// `WHISPER_ENDPOINT`. La rotta esiste per DUE sole cose, che sono le uniche
// cose che una rotta deve sapere:
//   1. CHI chiede (sessione + freno a raffica + quota AI — decisione chiusa:
//      la trascrizione conta, e passa dal conteggio esistente);
//   2. il servizio c'è o non c'è — e se non c'è, o non risponde, il messaggio
//      è onesto e l'addebito ZERO. Far pagare una quota per una trascrizione
//      non ricevuta è il difetto peggiore che questa rotta possa produrre.
//
// ⚠️ PRIVACY (decisione 4): qui l'audio non tocca né disco né database. Passa
// dalla richiesta al servizio e la risposta torna al browser — e il servizio
// è nostro: non persiste audio né trascrizioni. È la frase che la UI dice,
// e qui resta vera.
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";
import { z } from "zod";
import { verifyAuth } from "@hono/auth-js";

import { trascriviConServizio } from "@/lib/server/whisper-client";
import { consumeRateLimitCondiviso } from "@/lib/rate-limit-condiviso";
import { getDbTx } from "@/db/drizzle-tx";
import { getClientIp } from "@/lib/rate-limit";
import { RITMO_GENERAZIONE } from "@/lib/image-prompt";
import { quotaEsaurita } from "./ai";

/** Oltre questo il WAV non va: dieci minuti di montaggio mono a 16 kHz stanno
 * in ~19 MB, il tetto dice «montaggi brevi» con la voce chiara. */
const TETTO_AUDIO_BYTES = 60_000_000;

/** Il codice lingua per il servizio (il contratto dice «lingua (it)»): due-tre
 * lettere, paese opzionale. Oggi nessun client lo manda — è la porta chiusa
 * a chi vorrebbe far passare qualunque stringa al servizio. */
const schemaLingua = z.string().regex(/^[a-zA-Z]{2,3}(-[a-zA-Z]{2,4})?$/);

const app = new Hono()
  .post(
    "/",
    verifyAuth(),
    async (c) => {
      const userId = c.get("authUser")?.token?.id;
      if (!userId) return c.json({ error: "Unauthorized" }, 401);

      const endpoint = process.env.WHISPER_ENDPOINT?.trim();
      if (!endpoint) {
        return c.json({ error: "servizio-assente" }, 503);
      }

      // 157: il corpo si valida PRIMA di freno, quota e fornitore — un corpo
      // storto non consuma il freno condiviso, la quota di nessuno e non
      // arriva mai al servizio.
      let form: FormData;
      try {
        form = await c.req.formData();
      } catch {
        return c.json({ error: "multipart-mancante" }, 400);
      }
      const file = form.get("audio");
      if (!(file instanceof File)) return c.json({ error: "audio-mancante" }, 400);
      const linguaLetta = form.get("lingua");
      const linguaValida = schemaLingua.safeParse(
        linguaLetta === null ? undefined : String(linguaLetta),
      );
      if (!linguaValida.success) {
        return c.json({ error: "lingua-non-valida" }, 400);
      }
      if (file.size > TETTO_AUDIO_BYTES) {
        return c.json({ error: "audio-troppo-grande" }, 413);
      }
      const lingua = linguaValida.data ?? "it";

      // 157: il freno passa allo store condiviso (voce 10) — stesse chiavi,
      // stessi numeri e stesse intestazioni di `enforceAiRateLimit` di ai.ts,
      // che qui non serve più chiamare (il commento 152 su ai.ts lo documenta).
      const ip = getClientIp(c.req.raw.headers);
      const limite = await consumeRateLimitCondiviso(
        `ai:trascrivi-audio:${ip}`,
        6,
        RITMO_GENERAZIONE.ogniMinuti * 60_000,
        getDbTx,
      );
      c.header("X-RateLimit-Remaining", String(limite.remaining));
      if (!limite.allowed) {
        c.header("Retry-After", String(limite.retryAfter));
        return c.json(
          { data: null, error: "rate-limit", retryAfter: limite.retryAfter },
          429,
        );
      }
      const fuoriQuota = await quotaEsaurita(c, "trascrivi-audio");
      if (fuoriQuota) return fuoriQuota;

      const bytes = new Uint8Array(await file.arrayBuffer());
      const esito = await trascriviConServizio({
        endpoint,
        audio: bytes,
        lingua,
      });
      if (!esito.ok) {
        // Zero addebito: la quota si segna SOLO dopo una trascrizione ricevuta.
        const stato = esito.motivo === "http" ? 502 : 503;
        return c.json({ error: `servizio-${esito.motivo}` }, stato);
      }

      // Il successo si segna qui e solo qui (stessa legge di remove-bg).
      const { segnaOperazione } = await import("./ai");
      await segnaOperazione(c, "trascrivi-audio");
      return c.json({ ok: true, segmenti: esito.segmenti });
    },
  );

export default app;
