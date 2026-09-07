// ─────────────────────────────────────────────────────────────────────────────
// BRAND KIT — l'API (28/7, blocco 1c).
//
// Leggi i tuoi kit, salvali, scegli quello attivo, cancellane uno. `userId`
// viene SEMPRE dalla sessione e non è mai un parametro: non esiste una
// richiesta che possa leggere o toccare il brand di un'altra persona — è la
// stessa regola delle note di progetto.
//
// ── PIÙ DI UN KIT (30/7, v26) ──
// Fino al 29/7 era uno per persona, perché `userId` era la chiave primaria.
// Adesso la chiave è `id`, `userId` è un campo di ricerca e `attivo` dice quale
// vince quando l'editor chiede «i colori del brand». Le rotte che c'erano
// continuano a funzionare: `GET /` torna il kit **attivo**, `PUT /` salva
// quello attivo. Chi non ha mai aperto la pagina nuova non si accorge di
// niente, ed è deliberato — una funzione nuova non deve cambiare il
// comportamento di chi non la usa.
//
// ── SE LA TABELLA NON C'È ANCORA ──
// GET torna un kit VUOTO (200), non un errore: chi apre la pagina prima che la
// migrazione sia passata vede il modulo da riempire invece di una schermata di
// guasto. PUT invece risponde 503 con un messaggio leggibile — perché lì la
// differenza conta: dire «salvato» senza aver salvato è la bugia peggiore che
// possa fare un modulo.
// ─────────────────────────────────────────────────────────────────────────────
import { z } from "zod";
import { Hono } from "hono";
import { and, eq } from "drizzle-orm";
import { verifyAuth } from "@hono/auth-js";
import { frenoScrittura } from "@/lib/server/freno-scritture";
import { getDbTx } from "@/db/drizzle-tx";

import { pianoDi } from "@/lib/server/abbonamento";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { brandKit } from "@/db/schema";
import {
  KIT_VUOTO,
  MAX_COLORI,
  MAX_KIT,
  kitDelPiano,
  daRiga,
  normalizzaKit,
  puoAggiungere,
  scegliAttivo,
} from "@/features/brand/brand-kit";

// Lo schema è largo di proposito: la pulizia vera la fa `normalizzaKit`, che è
// testata e vale sia per il modulo sia per il database. Qui si controlla solo
// che non arrivino megabyte.
const corpoKit = z.object({
  /** Quale kit si sta salvando (v26). Assente = quello attivo, come prima. */
  id: z.string().max(80).optional(),
  nome: z.string().max(200).optional(),
  logoUrl: z.string().max(1000).nullable().optional(),
  colori: z.array(z.string().max(60)).max(64).optional(),
  fontTitoli: z.string().max(200).nullable().optional(),
  fontTesto: z.string().max(200).nullable().optional(),
  email: z.string().max(300).nullable().optional(),
  telefono: z.string().max(100).nullable().optional(),
  sito: z.string().max(400).nullable().optional(),
});

const app = new Hono()
  .get("/", verifyAuth(), async (c) => {
    const auth = c.get("authUser");
    if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
    try {
      const righe = await db
        .select()
        .from(brandKit)
        .where(eq(brandKit.userId, auth.token.id))
        .limit(MAX_KIT);
      const elenco = righe as unknown as Record<string, unknown>[];
      // `data` resta il kit ATTIVO: le pagine che c'erano prima leggono quello
      // e non sanno niente dei kit multipli. `kit` e' l'elenco, per chi lo sa.
      const attiva = scegliAttivo(elenco);
      // ⚠️ IL TETTO VIAGGIA CON L'ELENCO (5/8). Senza, la pagina mostrerebbe
      // «crea un altro kit» a chi non puo' — un pulsante che porta a un 409 e'
      // peggio di un pulsante assente: promette e poi rifiuta. Il tetto vero
      // resta quello del server; questo serve a NON offrire cio' che verra'
      // negato.
      const { piano } = await pianoDi(auth.token.id, auth.token.email);
      return c.json({
        data: daRiga(attiva ?? undefined),
        kit: elenco.map((r) => ({ ...daRiga(r), id: String(r.id ?? ""), attivo: !!r.attivo })),
        max: kitDelPiano(piano),
        piano,
      });
    } catch {
      // Tabella non ancora migrata (o senza le colonne della v26): il modulo
      // vuoto, non un errore.
      return c.json({ data: KIT_VUOTO, kit: [] });
    }
  })
  .put("/", verifyAuth(), zValidator("json", corpoKit), async (c) => {
    const auth = c.get("authUser");
    if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
    // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
    const muro = await frenoScrittura("brand", auth.token.id, 60, getDbTx);
    if (muro) return c.json(muro, 429);
    const kit = normalizzaKit(c.req.valid("json"));
    const riga = {
      userId: auth.token.id,
      name: kit.nome,
      logoUrl: kit.logoUrl,
      colors: JSON.stringify(kit.colori.slice(0, MAX_COLORI)),
      fontHeading: kit.fontTitoli,
      fontBody: kit.fontTesto,
      contactEmail: kit.email,
      contactPhone: kit.telefono,
      contactSite: kit.sito,
      updatedAt: new Date(),
    };
    try {
      // ── QUALE RIGA SI SCRIVE (30/7, v26) ──
      // `id` puo' arrivare dal corpo: e' il kit che si sta modificando. Se non
      // arriva si scrive quello ATTIVO — cosi' la pagina di prima, che non sa
      // niente dei kit multipli, continua a funzionare identica.
      const idChiesto = c.req.valid("json").id;
      const righe = (await db
        .select()
        .from(brandKit)
        .where(eq(brandKit.userId, auth.token.id))
        .limit(MAX_KIT)) as unknown as Record<string, unknown>[];

      let id = idChiesto;
      if (id) {
        // Il kit dev'essere TUO. Senza questo controllo, un `id` altrui nel
        // corpo riscriverebbe il brand di un'altra persona: `userId` viene
        // dalla sessione, ma `id` no.
        if (!righe.some((r) => String(r.id) === id)) {
          return c.json({ error: "kit-non-trovato" }, 404);
        }
      } else {
        id = String(scegliAttivo(righe)?.id ?? "") || auth.token.id;
      }

      const nuovo = !righe.some((r) => String(r.id) === id);
      if (nuovo) {
        // ⚠️ IL TETTO E' PER PIANO, E SI LEGGE QUI (5/8, decisione di Marco).
        // Nasconderlo nell'interfaccia non e' un limite: questa rotta e'
        // raggiungibile da chiunque abbia una sessione. E' la stessa forma gia'
        // usata per i modelli riservati, che rispondono 402 dalla rotta.
        const { piano } = await pianoDi(auth.token.id, auth.token.email);
        // 133 t2: il tetto effettivo può arrivare dal pannello dei limiti
        const { limitiEffettiviDi } = await import("@/lib/server/limiti-piani");
        const max = (await limitiEffettiviDi(piano)).brandKit;
        if (!puoAggiungere(righe.length, max)) {
          return c.json({ error: "troppi-kit", max, piano }, 409);
        }
      }

      await db
        .insert(brandKit)
        .values({ ...riga, id, attivo: nuovo ? righe.length === 0 : undefined })
        .onConflictDoUpdate({ target: brandKit.id, set: riga });
      // Si restituisce il kit NORMALIZZATO, non quello inviato: se un colore è
      // stato scartato o riscritto, chi ha premuto «salva» lo vede subito
      // invece di scoprirlo alla prossima apertura.
      return c.json({ data: kit, id });
    } catch {
      return c.json({ error: "brand-kit-non-disponibile" }, 503);
    }
  })
  // ── UN KIT NUOVO, VUOTO ──
  // Separata dal PUT perche' «creane un altro» e «salva questo» sono due
  // intenzioni diverse, e confonderle vorrebbe dire che un salvataggio con un
  // `id` sbagliato crea un kit invece di dire che non l'ha trovato.
  .post("/nuovo", verifyAuth(), async (c) => {
    const auth = c.get("authUser");
    if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
    // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
    const muro = await frenoScrittura("brand", auth.token.id, 60, getDbTx);
    if (muro) return c.json(muro, 429);
    try {
      const righe = await db
        .select({ id: brandKit.id })
        .from(brandKit)
        .where(eq(brandKit.userId, auth.token.id))
        .limit(MAX_KIT);
      // Stesso tetto della PUT, letto allo stesso modo: due rotte che creano
      // un kit non possono avere due idee di quanti se ne possano avere.
      const { piano } = await pianoDi(auth.token.id, auth.token.email);
      const max = kitDelPiano(piano);
      if (!puoAggiungere(righe.length, max)) {
        return c.json({ error: "troppi-kit", max, piano }, 409);
      }
      const id = crypto.randomUUID();
      await db.insert(brandKit).values({
        id,
        userId: auth.token.id,
        name: "",
        colors: "[]",
        // Il primo kit in assoluto nasce attivo; gli altri no — cambiare il
        // brand attivo dev'essere un gesto, non un effetto collaterale.
        attivo: righe.length === 0,
        updatedAt: new Date(),
      });
      return c.json({ id });
    } catch {
      return c.json({ error: "brand-kit-non-disponibile" }, 503);
    }
  })
  // ── QUALE KIT VINCE ──
  .post("/attivo/:id", verifyAuth(), async (c) => {
    const auth = c.get("authUser");
    if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
    // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
    const muro = await frenoScrittura("brand", auth.token.id, 60, getDbTx);
    if (muro) return c.json(muro, 429);
    const id = c.req.param("id");
    try {
      // Due scritture, e l'ordine conta: prima si spengono tutti, poi si accende
      // quello scelto. Al contrario, un errore in mezzo lascerebbe DUE attivi —
      // e allora «quale vince» tornerebbe a essere una domanda senza risposta.
      await db
        .update(brandKit)
        .set({ attivo: false })
        .where(eq(brandKit.userId, auth.token.id));
      const fatte = await db
        .update(brandKit)
        .set({ attivo: true })
        .where(and(eq(brandKit.id, id), eq(brandKit.userId, auth.token.id)))
        .returning({ id: brandKit.id });
      if (!fatte.length) return c.json({ error: "kit-non-trovato" }, 404);
      return c.json({ ok: true, id });
    } catch {
      return c.json({ error: "brand-kit-non-disponibile" }, 503);
    }
  })
  .delete("/:id", verifyAuth(), async (c) => {
    const auth = c.get("authUser");
    if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
    // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
    const muro = await frenoScrittura("brand", auth.token.id, 60, getDbTx);
    if (muro) return c.json(muro, 429);
    const id = c.req.param("id");
    try {
      const fatte = await db
        .delete(brandKit)
        .where(and(eq(brandKit.id, id), eq(brandKit.userId, auth.token.id)))
        .returning({ id: brandKit.id });
      if (!fatte.length) return c.json({ error: "kit-non-trovato" }, 404);
      // Cancellando l'attivo si resta senza: si promuove il piu' recente,
      // altrimenti l'editor smetterebbe di mostrare i colori del brand senza
      // che nessuno abbia scelto di toglierli.
      const resto = (await db
        .select()
        .from(brandKit)
        .where(eq(brandKit.userId, auth.token.id))
        .limit(MAX_KIT)) as unknown as Record<string, unknown>[];
      if (resto.length && !resto.some((r) => r.attivo)) {
        const erede = scegliAttivo(resto);
        if (erede) {
          await db
            .update(brandKit)
            .set({ attivo: true })
            .where(eq(brandKit.id, String(erede.id)));
        }
      }
      return c.json({ ok: true });
    } catch {
      return c.json({ error: "brand-kit-non-disponibile" }, 503);
    }
  });

export default app;
