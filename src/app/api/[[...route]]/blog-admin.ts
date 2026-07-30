// ─────────────────────────────────────────────────────────────────────────────
// SCRIVERE IL BLOG DAL PANNELLO — l'API (30/7).
//
// ── PERCHÉ È UN MODULO A PARTE E NON DENTRO `admin.ts` ──
// `admin.ts` è a **1191 righe su un tetto di 1191**: zero margine. La risposta
// prevista dal budget è estrarre, non alzare il tetto — ed è anche la scelta
// giusta di suo, perché queste rotte parlano di articoli, non di
// amministrazione del sistema.
//
// ── CHI PUÒ ──
// Solo il superuser, come per l'editor delle pagine: un articolo è una pagina
// pubblica firmata Immaginia, non un contenuto di comunità.
//
// ── NESSUNA TABELLA NUOVA ──
// Le righe vivono in `page_content` con chiave `blog:<slug>` (vedi
// `lib/server/blog-store.ts`), quindi non c'è nessun «Esegui la migrazione» da
// premere in produzione.
// ─────────────────────────────────────────────────────────────────────────────
import { z } from "zod";
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";

import { sanificaArticolo } from "@/lib/blog-sanitize";
import { ARTICOLI } from "@/lib/blog";
import {
  type AdminVariables,
  allowAdminSuper as allowSuper,
  adminAuthUserId as authUserId,
  getAdminAuth as authOf,
} from "@/lib/server/admin-auth";
import { logActivity } from "@/lib/activity";
import { salvaArticolo, tuttiGliArticoli } from "@/lib/server/blog-store";

const app = new Hono<{ Variables: AdminVariables }>()
  // L'elenco per il pannello: gli articoli veri, quelli che il sito mostra —
  // seme del modulo dati compreso. Mostrarne solo i salvati farebbe credere che
  // il primo articolo non esista.
  .get("/", async (c) => {
    if (!(await allowSuper(c))) return c.json({ error: "Unauthorized" }, 401);
    const articoli = await tuttiGliArticoli();
    const semi = new Set(ARTICOLI.map((a) => a.slug));
    return c.json({
      data: articoli.map((a) => ({
        ...a,
        // Chi legge il pannello deve sapere quali può modificare senza
        // sorprese: un articolo del seme si può sovrascrivere, ma il modulo
        // dati resta — e a database muto tornerebbe quello.
        seme: semi.has(a.slug),
      })),
    });
  })
  .post(
    "/",
    zValidator("json", z.object({ articolo: z.unknown() })),
    async (c) => {
      if (!(await allowSuper(c))) return c.json({ error: "Unauthorized" }, 401);
      // Si sanifica QUI, prima di toccare il database: la regola del progetto è
      // «niente markup libero salvato», e un filtro che gira solo in lettura
      // lascerebbe comunque spazzatura nella tabella.
      const articolo = sanificaArticolo(c.req.valid("json").articolo);
      if (!articolo) {
        // Il motivo è nominato: «non valido» non dice a nessuno cosa cambiare.
        // Le quattro cose obbligatorie sono slug, titolo, descrizione e almeno
        // un blocco riconosciuto.
        return c.json({ error: "articolo-incompleto" }, 400);
      }
      const autore = authUserId(await authOf(c)) ?? null;
      if (!(await salvaArticolo(articolo, autore))) {
        // 503 e non 200: dire «pubblicato» senza aver pubblicato è la bugia
        // peggiore che possa fare un modulo.
        return c.json({ error: "blog-non-disponibile" }, 503);
      }
      await logActivity(autore ?? "admin", "blog_publish", articolo.slug);
      // Si restituisce l'articolo RIPULITO: se un blocco è stato scartato o un
      // testo tagliato, chi ha premuto «pubblica» lo vede subito invece di
      // scoprirlo aprendo la pagina.
      return c.json({ ok: true, data: articolo });
    },
  );

export default app;
