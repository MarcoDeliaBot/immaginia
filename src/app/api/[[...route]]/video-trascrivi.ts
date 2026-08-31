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
import { verifyAuth } from "@hono/auth-js";

import { trascriviConServizio } from "@/lib/server/whisper-client";
import { quotaEsaurita } from "./ai";

/** Oltre questo il WAV non va: dieci minuti di montaggio mono a 16 kHz stanno
 * in ~19 MB, il tetto dice «montaggi brevi» con la voce chiara. */
const TETTO_AUDIO_BYTES = 60_000_000;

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

      // Il freno a raffica e la quota si leggono dal modulo AI: le stesse
      // risposte, le stesse intestazioni, un solo posto per la regola.
      const { enforceAiRateLimit } = await import("./ai");
      const blocked = enforceAiRateLimit(c, "trascrivi-audio", 6);
      if (blocked) return blocked;
      const fuoriQuota = await quotaEsaurita(c, "trascrivi-audio");
      if (fuoriQuota) return fuoriQuota;

      let form: FormData;
      try {
        form = await c.req.formData();
      } catch {
        return c.json({ error: "multipart-mancante" }, 400);
      }
      const file = form.get("audio");
      if (!(file instanceof File)) return c.json({ error: "audio-mancante" }, 400);
      if (file.size > TETTO_AUDIO_BYTES) {
        return c.json({ error: "audio-troppo-grande" }, 413);
      }
      const lingua = (form.get("lingua") as string | null) ?? "it";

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
