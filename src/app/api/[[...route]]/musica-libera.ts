// ─────────────────────────────────────────────────────────────────────────────
// MUSICHE LIBERE — le due rotte (voce 238).
//
// `ricerca` parla con Openverse Audio (senza chiave: l'anonimo sta a 20
// richieste al minuto e 200 al giorno, misurate il 29/8) e ne restituisce la
// lista pulita; `scarica` porta i byte del brano same-origin, così
// l'inserimento nello Studio Video non dipende dal CORS delle sorgenti.
//
// ── LA SUPERFICIE SSRF È CHIUSA A MONTE ──
// Come il proxy delle immagini: la ricerca firma OGNI url che restituisce
// (HMAC, lo stesso segreto di `signImageUrl`) e `scarica` verifica la firma
// PRIMA di uscire. Solo gli url passati da Openverse attraverso la nostra
// lista pulita possono essere scaricati: un url inventato non ha firma.
//
// ── LA CACHE NON È UN OPTIMIZATION, È PARTE DELLA CORTESIA ──
// Ventì richieste al minuto valgono per TUTTA l'istanza: senza cache, tre
// persone che cercano la stessa cosa spendono tre richieste. La chiave è
// query+pagina, la vita dieci minuti: una ricerca che «non trova niente di
// nuovo» costa zero. Il limite che sale all'utente è comunque onesto: se
// Openverse risponde 429, la rotta dice `limite-openverse` e l'interfaccia
// lo dice con parole sue.
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";
import type { Context } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";

import { getClientIp } from "@/lib/rate-limit";
import { consumeRateLimitCondiviso } from "@/lib/rate-limit-condiviso";
import { getDbTx } from "@/db/drizzle-tx";
import { signImageUrl, verifyImageSig } from "@/features/images/providers";
import {
  costruisciUrlRicerca,
  contentTypeAudio,
  pulisciRisposta,
  PAGINA_MAX,
} from "@/features/musica/musica-libera";

const VITA_CACHE_MS = 10 * 60_000;
const CACHE_MAX = 100;
const PESO_BRANO_MAX = 30_000_000;

const cache = new Map<string, { quando: number; corpi: unknown }>();

const freno = async (c: Context, nome: string, quante: number): Promise<number | null> => {
  const ip = getClientIp(c.req.raw.headers);
  const rate = await consumeRateLimitCondiviso(`musica-libera:${nome}:${ip}`, quante, 5 * 60_000, getDbTx);
  c.header("X-RateLimit-Remaining", String(rate.remaining));
  if (rate.allowed) return null;
  c.header("Retry-After", String(rate.retryAfter));
  return rate.retryAfter;
};

/** Solo https e niente host di rete privata: la firma chiude SSRF a monte,
 *  questo chiude il redirect che smaschera. La lista è testuale apposta —
 *  le sorgenti di Openverse sono decine e crescono.
 *
 *  ⚠️ VOCE 272, M2 — i due buchi chiusi (revisione sicurezza, 30/8):
 *  · `172.16-31.x.x` è DICCIOTTOREDECI reti private Docker/azienda: la vecchia
 *    regex bloccava solo `10.` e `192.168.` e lasciava passare tutto il
 *    172.16/12;
 *  · `[::ffff:127.0.0.1]` e sorelle sono il loopback e le reti private in
 *    FORMA IPv6-mappata: la vecchia regex conosceva solo `[::1]`.
 *  Ora una qualunque forma mappata è rifiutata di principio (le sorgenti
 *  Openverse sono https pubbliche: non hanno nessun motivo di avere un host
 *  che comincia per `::ffff:`), e il 172.16–31 è coperto per esteso. */
export const hostRispettabile = (u: URL): boolean =>
  u.protocol === "https:" &&
  !/^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.|\[::1\]|\[fc|\[fd|\[fe80|\[::ffff:)/i.test(u.hostname) &&
  !/^172\.(1[6-9]|2\d|3[01])\./.test(u.hostname) &&
  !/\.local$/i.test(u.hostname);

/** Quanti salti di redirect seguiamo al massimo. Cinque è più di quanti ne
 * usino le CDN reali; oltre, qualcosa non va. */
export const MAX_SALTI = 5;

/**
 * IL SEGUIMENTO SICURO DEI REDIRECT (voce 272, M2). Prima: `redirect: "follow"`
 * lasciava che fetch raggiungesse CHIUNQUE anche in mezzo ai salti, e il
 * ricontrollo dell'host girava DOPO — la richiesta all'host interno era già
 * partita. Ora ogni salto è una richiesta nuova con `redirect: "manual"`, e
 * l'host del Location viene VALIDATO PRIMA di emettere la richiesta seguente:
 * a un host non rispettabile non arriva nemmeno un pacchetto.
 *
 * `fetchImpl` entra come parametro: è ciò che rende la funzione provabile
 * senza rete (le sonde della revisione sono test unitari).
 */
export const seguiRedirectSicuro = async (
  url: string,
  fetchImpl: typeof fetch,
  segnale: AbortSignal,
): Promise<Response> => {
  let corrente = new URL(url);
  for (let salto = 0; ; salto++) {
    if (salto > MAX_SALTI) throw new Error("troppi-redirect");
    // La validazione sta PRIMA della richiesta, a ogni salto: è questo il
    // punto che la revisione ha segnato.
    if (!hostRispettabile(corrente)) throw new Error("host-not-allowed");
    const risposta = await fetchImpl(corrente.toString(), {
      redirect: "manual",
      headers: { "User-Agent": "Immaginia/1.0 (musica libera per lo Studio Video)" },
      signal: segnale,
    });
    if ([301, 302, 303, 307, 308].includes(risposta.status)) {
      const destinazione = risposta.headers.get("location");
      if (!destinazione) return risposta; // 3xx senza dove andare: si consegna e il chiamante la valuta
      corrente = new URL(destinazione, corrente);
      continue;
    }
    return risposta;
  }
};

const app = new Hono()
  .get(
    "/ricerca",
    zValidator(
      "query",
      z.object({
        q: z.string().min(1).max(120),
        pagina: z.coerce.number().int().min(1).max(PAGINA_MAX).optional(),
      }),
    ),
    async (c) => {
      const attesa = await freno(c, "ricerca", 20);
      if (attesa !== null) return c.json({ error: "rate-limit", retryAfter: attesa }, 429);
      const { q, pagina } = c.req.valid("query");

      const chiave = `${q.trim().toLowerCase()}|${pagina ?? 1}`;
      const inCache = cache.get(chiave);
      if (inCache && Date.now() - inCache.quando < VITA_CACHE_MS) {
        return c.json({ data: inCache.corpi, cache: true });
      }

      let upstream: Response;
      try {
        upstream = await fetch(costruisciUrlRicerca(q, pagina ?? 1), {
          headers: {
            // Openverse chiede un User-Agent che si presenti; la chiave, se un
            // giorno la mettiamo in env, alza i tetti senza toccare il codice.
            "User-Agent": "Immaginia/1.0 (musica libera per lo Studio Video)",
            ...(process.env.OPENVERSE_API_KEY
              ? { Authorization: `Bearer ${process.env.OPENVERSE_API_KEY}` }
              : {}),
          },
          signal: AbortSignal.timeout(10_000),
        });
      } catch {
        return c.json({ error: "openverse-irraggiungibile" }, 502);
      }
      if (upstream.status === 429) return c.json({ error: "limite-openverse" }, 429);
      if (!upstream.ok) return c.json({ error: "openverse" }, 502);

      const grezza = (await upstream.json().catch(() => null)) as unknown;
      if (grezza === null) return c.json({ error: "openverse" }, 502);
      const brani = pulisciRisposta(grezza, signImageUrl);
      cache.set(chiave, { quando: Date.now(), corpi: { brani } });
      if (cache.size > CACHE_MAX) {
        const prima = cache.keys().next().value;
        if (prima !== undefined) cache.delete(prima);
      }
      return c.json({ data: { brani }, cache: false });
    },
  )
  .get(
    "/scarica",
    zValidator(
      "query",
      z.object({ u: z.string().url(), s: z.string().min(8) }),
    ),
    async (c) => {
      const attesa = await freno(c, "scarica", 12);
      if (attesa !== null) return c.json({ error: "rate-limit", retryAfter: attesa }, 429);
      const { u, s } = c.req.valid("query");

      // La firma vale per QUELLO url: la verifica è la prima cosa, e il
      // confronto è a tempo costante come nel proxy delle immagini.
      if (!verifyImageSig(u, s)) return c.json({ error: "bad-signature" }, 403);

      let destino: URL;
      try {
        destino = new URL(u);
      } catch {
        return c.json({ error: "bad-url" }, 400);
      }
      if (!hostRispettabile(destino)) return c.json({ error: "host-not-allowed" }, 403);

      // VOCE 272, M2: i redirect si seguono a mano, validando l'host di OGNI
      // salto prima di emettere la richiesta — più la stessa sveglia di prima.
      let upstream: Response;
      try {
        upstream = await seguiRedirectSicuro(
          u,
          fetch,
          AbortSignal.timeout(20_000),
        );
      } catch (e) {
        const motivo = String((e as Error)?.message ?? e);
        if (motivo === "host-not-allowed") return c.json({ error: "redirect-host" }, 403);
        if (motivo === "troppi-redirect") return c.json({ error: "redirect-troppi" }, 508);
        return c.json({ error: "sorgente-irraggiungibile" }, 502);
      }
      if (!upstream.ok) return c.json({ error: "sorgente" }, 502);
      // Il controllo finale resta: `seguiRedirectSicuro` ha già validato ogni
      // hop, ma l'URL FINALE si riverifica qui — due chiavi della stessa porta,
      // perché è la porta che non deve dipendere da una sola riga.
      try {
        if (!hostRispettabile(new URL(upstream.url))) {
          return c.json({ error: "redirect-host" }, 403);
        }
      } catch {
        return c.json({ error: "bad-final-url" }, 502);
      }
      const ct = upstream.headers.get("content-type") || "";
      if (!contentTypeAudio(ct)) return c.json({ error: "not-audio" }, 415);

      const buf = Buffer.from(await upstream.arrayBuffer());
      if (buf.length === 0) return c.json({ error: "vuoto" }, 502);
      if (buf.length > PESO_BRANO_MAX) return c.json({ error: "too-large" }, 413);
      return new Response(buf, {
        status: 200,
        headers: { "content-type": ct || "audio/mpeg" },
      });
    },
  );

export default app;
