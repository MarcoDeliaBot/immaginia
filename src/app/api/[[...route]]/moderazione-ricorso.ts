// ─────────────────────────────────────────────────────────────────────────────
// VOCE 163 — IL RICORSO E LA MANO DEL MODERATORE, CON GLI OBBLIGHI EUROPEI.
//
// Tre porte, tutte davanti al registro append-only di `moderazione.ts`
// (le righe entrano, niente viene mai riscritto):
//
//   POST /:userId/ricorso     — chi è moderato CONTESTA: testo ≥ 30 caratteri.
//                               Entra come riga `ricorso`: non cambia lo stato
//                               (è il diritto di difesa, non una nuova misura).
//   POST /:userId/moderazione — il MODERATORE applica limita/sospendi/
//                               riabilita: la MOTIVAZIONE SCRITTA è obbligatoria
//                               (≥ 20 caratteri) — obbligo europeo, non dettaglio.
//   POST /:userId/esito       — il REVISORE chiude il ricorso: accoglie
//                               (scrive `riabilita` = annullamento sul registro)
//                               o respinge (riga `esito-ricorso` con motivazione).
//                               ⚠️ Il riesame è di una PERSONA DIVERSA da chi ha
//                               messo la misura: chi ha firmato l'ultima sanzione
//                               non può chiudere il proprio ricorso.
//   GET  /:userId             — la storia completa, ricorsi compresi.
//
//   ⚠️ VOCE 163 (lettera 219): NESSUNA porta fa eccezione per sé stessi —
//   il moderatore non si modera, e chi è moderato non chiude il proprio
//   ricorso nemmeno da revisore (403 «non si modera sé stessi»).
//
// ── LE DIPENDENZE ARRIVANO DA FUORI (il rito della 125) ──
// `creaRottaModerazioneRicorso` prende chi-sono-e-chi-può e il registro: le
// prove chiamano le rotte VERI con dipendenze finte, senza database e senza
// scherzare con la sessione. Il montaggio di produzione legge la sessione coi
// lettori veri di `admin-auth.ts` (getAdminAuth, come fa /admin/abbonamenti).
//
// ── FORMATO MINIMO DELLA MOTIVAZIONE (dichiarato, non uno standard legale) ──
// ricorso ≥ 30 caratteri (una frase che dica cosa contesti), motivazione della
// misura e dell'esito ≥ 20 caratteri (che dica perché). Più di questo non
// sappiamo scriverlo: è una scelta dichiarata, non una norma citata.
//
// I ruoli arrivano dalla colonna `role` (stringa libera) via `getAdminRole`:
// `moderatore` e `revisore` sono riconosciuti SOLO nelle porte qui — e per
// costruzione non passano nessuna rotta finanziaria, che guarda la tavola di
// `admin-auth.ts` dove loro non compariscono.
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";

import {
  adminAuthUserId,
  getAdminAuth,
  getAdminRole,
  ruoloDecideIRicorsi,
  ruoloModeraContenuti,
} from "@/lib/server/admin-auth";
import {
  applicaModerazione,
  statoModerazione,
  storicoModerazione,
} from "@/lib/server/moderazione";

const MOTIVAZIONE_MIN = 20;
const RICORSO_MIN = 30;

export interface DipendenzeRicorso {
  /** Chi è entrato: id e ruolo dalla sessione (iniettato: si prova senza DB). */
  chiSono: (c: unknown) => Promise<{ id: string | null; ruolo: string | null }>;
  registra: typeof applicaModerazione;
  stato: typeof statoModerazione;
  storico: typeof storicoModerazione;
}

export const creaRottaModerazioneRicorso = (dip: DipendenzeRicorso) => {
  return new Hono()
    // ── IL RICORSO DI CHI È MODERATO ──
    .post(
      "/:userId/ricorso",
      zValidator("json", z.object({ testo: z.string().trim().min(RICORSO_MIN).max(2000) })),
      async (c) => {
        const io = await dip.chiSono(c);
        const userId = c.req.param("userId");
        if (!io.id || io.id !== userId) {
          return c.json({ error: "il ricorso si scrive solo per se stessi" }, 403);
        }
        const { testo } = c.req.valid("json");
        const esito = await dip.registra({
          userId,
          azione: "ricorso",
          motivo: testo,
          attoreId: io.id,
          // VOCE 163 (residuo C): chi CONTESTA è il proponente della riga.
          propostoDa: io.id,
        });
        if (!esito.ok) return c.json({ ok: false, error: "registro non disponibile" }, 503);
        return c.json({ ok: true, registro: "append-only" }, 201);
      },
    )
    // ── LA MISURA DEL MODERATORE, CON MOTIVAZIONE OBBLIGATORIA ──
    .post(
      "/:userId/moderazione",
      zValidator(
        "json",
        z.object({
          azione: z.enum(["limita", "sospendi", "riabilita"]),
          motivo: z.string().trim().min(MOTIVAZIONE_MIN).max(2000),
          giorni: z.number().int().min(1).max(365).optional(),
        }),
      ),
      async (c) => {
        const io = await dip.chiSono(c);
        if (!io.id) return c.json({ error: "Unauthorized" }, 401);
        if (!ruoloModeraContenuti(io.ruolo)) {
          return c.json({ error: "servono il ruolo di moderatore" }, 403);
        }
        const userId = c.req.param("userId");
        // VOCE 163 (lettera 219, residuo B): «non può moderare un contenuto
        // proprio». Un account non applica la sanzione a sé stesso — né per
        // errore di selezione, né per una firma fatta a mano altrui.
        if (userId === io.id) {
          return c.json({ error: "non si modera sé stessi" }, 403);
        }
        const { azione, motivo, giorni } = c.req.valid("json");
        const esito = await dip.registra({
          userId,
          azione,
          motivo,
          giorni: giorni ?? null,
          attoreId: io.id,
        });
        if (!esito.ok) return c.json({ ok: false, error: "registro non disponibile" }, 503);
        return c.json({ ok: true, stato: esito.stato });
      },
    )
    // ── L'ESITO DEL RICORSO: SOLO IL REVISORE, MAI CHI HA MODERATO ──
    .post(
      "/:userId/esito",
      zValidator(
        "json",
        z.object({
          esito: z.enum(["accoglie", "respinge"]),
          motivazione: z.string().trim().min(MOTIVAZIONE_MIN).max(2000),
        }),
      ),
      async (c) => {
        const io = await dip.chiSono(c);
        if (!io.id) return c.json({ error: "Unauthorized" }, 401);
        if (!ruoloDecideIRicorsi(io.ruolo)) {
          return c.json({ error: "il ricorso lo chiude il revisore" }, 403);
        }
        const userId = c.req.param("userId");
        // VOCE 163 (lettera 219, residuo B): chi è moderato non chiude il
        // PROPrio ricorso, nemmeno da revisore — prima ancora del controllo
        // sul firmatario, che resta per il caso «sanzionato e revisore
        // coincidono senza auto-moderazione».
        if (userId === io.id) {
          return c.json({ error: "non si modera sé stessi" }, 403);
        }
        const { esito, motivazione } = c.req.valid("json");

        // separazione dei ruoli VIVA: chi ha firmato l'ultima sanzione non
        // giudica il ricorso contro la propria firma
        const stato = await dip.stato(userId);
        if (stato.attoreId && stato.attoreId === io.id) {
          return c.json({ error: "chi ha moderato non decide il proprio ricorso" }, 403);
        }

        const scritta = esito === "accoglie"
          ? `[ricorso accolto] ${motivazione}`
          : `[ricorso respinto] ${motivazione}`;
        const risultato = await dip.registra({
          userId,
          // accogliere = scrivere `riabilita`: l'annullamento è una riga del
          // registro, non una cancellazione
          azione: esito === "accoglie" ? "riabilita" : "esito-ricorso",
          motivo: scritta,
          attoreId: io.id,
        });
        if (!risultato.ok) return c.json({ ok: false, error: "registro non disponibile" }, 503);
        return c.json({ ok: true, stato: risultato.stato });
      },
    )
    // ── LA STORIA: chi è interessato e chi ha un ruolo la legge intera ──
    .get("/:userId", async (c) => {
      const io = await dip.chiSono(c);
      const userId = c.req.param("userId");
      if (!io.id) return c.json({ error: "Unauthorized" }, 401);
      if (io.id !== userId && !ruoloModeraContenuti(io.ruolo) && io.ruolo !== "admin" && io.ruolo !== "superuser") {
        return c.json({ error: "Unauthorized" }, 401);
      }
      return c.json({ storico: await dip.storico(userId) });
    });
};

/** Il montaggio di produzione: sessione e ruoli veri, registro vero. */
export const moderazioneRicorso = creaRottaModerazioneRicorso({
  chiSono: async (c) => {
    const auth = await getAdminAuth(c as Parameters<typeof getAdminAuth>[0]);
    const id = adminAuthUserId(auth) ?? null;
    return { id, ruolo: id ? await getAdminRole(c as Parameters<typeof getAdminRole>[0]) : null };
  },
  registra: applicaModerazione,
  stato: statoModerazione,
  storico: storicoModerazione,
});
