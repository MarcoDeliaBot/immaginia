// ─────────────────────────────────────────────────────────────────────────────
// LE CANZONI DELL'ULTRA (voce 65 / blocco L10, 9/8).
//
// Due rotte: una dice quante ne restano, l'altra ne fa una. La regola di quante
// ne spettano sta in `features/musica/motore.ts`, pura e provata; il modello e
// la chiamata in `lib/server/musica.ts`.
//
// ── L'ORDINE DEI CONTROLLI NON È CASUALE ──
// 1. sessione   → chi non è entrato non ha una quota da consumare;
// 2. **piano**  → la musica è dell'Ultra, e il piano è quello che PAGA, non
//                 quello generoso della beta: durante la beta `puoUsareIlPro`
//                 dice sì a chiunque, e regalare canzoni a due centesimi l'una
//                 a tutti gli iscritti è una bolletta, non marketing;
// 3. **interruttore globale** → se l'AI è spenta o il tetto di spesa è stato
//                 raggiunto, non si genera niente, musica compresa: il tetto
//                 protegge il conto, e una canzone costa più di un'immagine;
// 4. quota      → e per ultima la sua, che è quella che gli abbiamo venduto.
//
// Ogni rifiuto porta un **motivo**, mai un errore generico: «non ha
// funzionato» fa riprovare all'infinito e scrivere all'assistenza.
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";
import { z } from "zod";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { descrizioneValida, statoCanzoni } from "@/features/musica/motore";
import { limitiEffettiviDi } from "@/lib/server/limiti-piani";
import { canzoniDelMese, generaCanzone, segnaCanzone } from "@/lib/server/musica";
import { pianoPerLeQuote } from "@/lib/server/abbonamento";

const app = new Hono()
  .get("/", verifyAuth(), async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const piano = await pianoPerLeQuote(me, c.get("authUser").token?.email);
    const limiti = await limitiEffettiviDi(piano);
    return c.json({
      data: {
        ...statoCanzoni(await canzoniDelMese(me), piano, {
          base: limiti.canzoniMese,
          bonus: limiti.canzoniBonus,
        }),
        piano,
      },
    });
  })
  .post(
    "/",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        descrizione: z.string().min(1).max(1_000),
        durata: z.number().optional(),
      }),
    ),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);

      const descrizione = descrizioneValida(c.req.valid("json").descrizione);
      if (!descrizione) return c.json({ error: "descrizione-corta" }, 400);

      const piano = await pianoPerLeQuote(me, c.get("authUser").token?.email);
      const limitiMusica = await limitiEffettiviDi(piano);
      const prima = statoCanzoni(await canzoniDelMese(me), piano, {
          base: limitiMusica.canzoniMese,
          bonus: limitiMusica.canzoniBonus,
        });
      if (prima.fuoriPiano) return c.json({ error: "fuori-piano", piano }, 402);

      // L'interruttore globale vale anche qui: una canzone costa dieci volte
      // un'immagine, quindi se il tetto di spesa ha spento l'AI, spegne pure
      // questa. Se non si riesce a leggerlo, si passa — stesso verso di sempre.
      try {
        const { statoAiOra } = await import("@/lib/server/interruttore-ai");
        const stato = await statoAiOra();
        if (!stato.acceso) {
          return c.json({ error: "ai-spenta", motivo: stato.motivo }, 503);
        }
      } catch {}

      if (prima.esaurite) {
        return c.json(
          { error: "quota-canzoni", usate: prima.usate, disponibili: prima.disponibili },
          429,
        );
      }

      const esito = await generaCanzone(descrizione, c.req.valid("json").durata);
      if (esito.stato === "non-configurato") {
        // Non è un guasto: è una chiave che non c'è ancora. Chi legge deve
        // poter distinguere, altrimenti va a cercare un difetto che non esiste.
        return c.json({ error: "non-configurato" }, 503);
      }
      // ⚠️ Nemmeno questo è un guasto, ed è il caso più probabile dei tre: la
      // GPU gratuita ha una quota, e il 9/8 è bastata mezza giornata di prove
      // per finirla. Torna da sé, quindi la risposta lo deve dire — «riprova»
      // e basta manderebbe a ripremere contro un muro.
      if (esito.stato === "senza-capacita") {
        return c.json({ error: "senza-capacita" }, 503);
      }
      if (esito.stato === "errore") {
        return c.json({ error: "generazione-fallita", motivo: esito.motivo }, 502);
      }

      // ⚠️ Si conta DOPO, e solo qui: una canzone non ricevuta non si paga.
      await segnaCanzone(me);
      const limitiMusicaDopo = limitiMusica;
      const dopo = statoCanzoni(await canzoniDelMese(me), piano, {
          base: limitiMusicaDopo.canzoniMese,
          bonus: limitiMusica.canzoniBonus,
        });
      return c.json({ data: { audio: esito.dataUrl, secondi: esito.secondi, quota: dopo } });
    },
  );

export default app;
