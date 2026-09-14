import { z } from "zod";
import { Hono } from "hono";
import { eq, and, desc, asc, isNull, isNotNull, sql } from "drizzle-orm";
import { getAuthUser, verifyAuth } from "@hono/auth-js";
import { frenoScrittura } from "@/lib/server/freno-scritture";
import { violazioniPro } from "@/lib/server/rifiuto-pro";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { projectVersions, projects, projectsInsertSchema } from "@/db/schema";
import { intenzioneDi } from "@/lib/server/versioni-intenzione";
import { consumeRateLimitCondiviso } from "@/lib/rate-limit-condiviso";
import { getDbTx } from "@/db/drizzle-tx";
import { logActivity } from "@/lib/activity";
import { sorgenteTemplate } from "@/lib/server/template-sorgente";
import { puoUsareIlPro } from "@/lib/server/abbonamento";
import { rowsOf } from "@/lib/server/sql-rows";
import { createHash } from "node:crypto";

import { getStorage } from "@/lib/storage";
import { scriviConTetto, tieniSoloUltima, sha256Di } from "@/lib/server/storage-guard";
import { chiaveAsset, chiaveMiniatura } from "@/features/storage/prenotazione-logica";
import { spazioDelPiano } from "@/features/storage/quota";
import { pianoPerLeQuote } from "@/lib/server/abbonamento";
import {
  descriviConflitto,
  riferimentoInMillisecondi,
} from "@/features/editor/utils/salvataggio-concorrente";
import {
  findInlineImages,
  inlineMime,
  replaceInlineImages,
} from "@/lib/inline-assets";
import { recordProductEvent } from "@/lib/server/product-events";
import { interpretaMiniaturaServita, miniaturaAccettabile } from "@/lib/miniatura";

// Miniatura → STORAGE A OGGETTI (Marco 23/7, taglio egress Neon). Se lo storage
// è configurato e arriva una miniatura base64, la carichiamo su R2 e nel DB
// salviamo un URL BREVE (alla route cacheabile) invece di ~200KB di base64: così
// la dashboard e le liste non tirano più megabyte da Postgres. RETE DI
// SICUREZZA: qualsiasi errore → si tiene il base64 (comportamento attuale), il
// salvataggio non fallisce MAI.
const offloadThumbnail = async (
  id: string,
  thumbnailUrl: string,
  userId: string,
  quotaUtente: number,
): Promise<string> => {
  if (!thumbnailUrl.startsWith("data:")) return thumbnailUrl;
  const storage = getStorage();
  if (!storage.isConfigured()) return thumbnailUrl;
  const m = thumbnailUrl.match(
    /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/,
  );
  if (!m) return thumbnailUrl;
  const ext = m[1] === "jpeg" ? "jpg" : m[1];
  const contentType = ext === "jpg" ? "image/jpeg" : `image/${ext}`;
  try {
    const bytes = Buffer.from(m[2], "base64");
    // ⚠️ CHIAVE IMMUTABILE (8/8): la miniatura non si sovrascrive piu'. Il nome
    // contiene il checksum, quindi una miniatura IDENTICA ha la stessa chiave e
    // `scriviConTetto` salta il PUT — zero operazioni su un salvataggio che non
    // cambia niente. Prima ogni autosave era un PUT, e la chiave stabile
    // costringeva a `?v=${Date.now()}` per aggirare la cache: adesso un
    // contenuto nuovo produce da se' un indirizzo nuovo.
    const chiave = chiaveMiniatura(id, sha256Di(bytes), ext);
    await scriviConTetto({ chiave, userId, dati: bytes, contentType, quotaUtente });
    // ⚠️ E LE MINIATURE VECCHIE SE NE VANNO (9/8). La chiave e' derivata dal
    // contenuto, quindi ogni salvataggio che cambia qualcosa ne produce una
    // nuova — e fino a stasera nessuno toglieva la precedente. L'editor salva
    // con mezzo secondo di ritardo e la rigenera ogni volta: cento salvataggi
    // in un'ora erano ~3 MB per progetto, per sempre.
    // Non costa niente: l'elenco lo da' Postgres (zero operazioni Class A) e su
    // R2 la cancellazione non e' fatturata. E non puo' far fallire il
    // salvataggio: `tieniSoloUltima` non lancia mai.
    await tieniSoloUltima({ prefisso: `thumbs/${id}/`, chiaveDaTenere: chiave, userId });
    return `/api/files/${chiave}`;
  } catch (e) {
    // R2 non disponibile → resta il base64, nessun blocco. MA lasciamo una
    // traccia nei log funzione (Vercel): senza questo, un errore di scrittura
    // R2 restava invisibile e il bucket sembrava vuoto "senza motivo".
    console.error(
      "[offloadThumbnail] scrittura R2 fallita, fallback a base64:",
      e instanceof Error ? `${e.name}: ${e.message}` : String(e),
    );
    return thumbnailUrl;
  }
};


// ─────────────────────────────────────────────────────────────────────────────
// IMMAGINI FUORI DAL PROGETTO (26/7, dopo l'esaurimento della quota Neon).
//
// La miniatura era gia' stata spostata su storage il 23/7. Restava il pezzo piu'
// grosso: le immagini DENTRO il disegno. Ogni foto incollata, ogni ritocco del
// timbro, ogni pagina creata in blocco finisce nel JSON come base64 — e quel
// JSON viaggia per intero a ogni apertura E a ogni salvataggio automatico.
//
// Si fa QUI, sul server, e non nell'editor, per tre ragioni:
//   · vale per tutti quelli che scrivono un progetto, non solo per l'editor;
//   · non aggiunge un giro di rete al client prima di ogni salvataggio;
//   · un progetto vecchio si ripulisce da solo al primo salvataggio, senza che
//     nessuno debba lanciare una migrazione.
//
// RETE DI SICUREZZA, come per le miniature: qualunque cosa vada storta, si
// tiene il JSON com'era. Un progetto pesante e' un problema di costi; un
// progetto con un buco al posto della foto e' un lavoro perso.
// ─────────────────────────────────────────────────────────────────────────────
const offloadInlineImages = async (
  id: string,
  json: string,
  userId: string,
  quotaUtente: number,
): Promise<string> => {
  const storage = getStorage();
  if (!storage.isConfigured() || !json.includes("data:image/")) return json;

  let albero: unknown;
  try {
    albero = JSON.parse(json);
  } catch {
    return json;
  }

  const trovate = findInlineImages(albero);
  if (!trovate.length) return json;

  const mappa: Record<string, string> = {};
  for (const dataUrl of trovate) {
    const mime = inlineMime(dataUrl);
    const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
    if (!mime || !base64) continue;
    const ext = mime === "image/jpeg" ? "jpg" : mime.replace("image/", "");
    try {
      const bytes = Buffer.from(base64, "base64");
      // Il nome deriva dal CONTENUTO: la stessa foto usata in duecento pagine
      // create in blocco diventa un file solo, e riaprire lo stesso progetto non
      // ne crea un altro a ogni salvataggio.
      // ⚠️ Il checksum INTERO, non i primi 32 caratteri: e' la stessa impronta
      // che la prenotazione confronta, e troncarla renderebbe due contenuti
      // diversi indistinguibili per il raccoglitore.
      const chiave = chiaveAsset(id, sha256Di(bytes), ext);
      const esito = await scriviConTetto({
        chiave, userId, dati: bytes, contentType: mime, quotaUtente,
      });
      mappa[dataUrl] = `/api/files/${esito.chiave}`;
    } catch (e) {
      // Una che fallisce non ferma le altre, e resta in linea: meglio pesante
      // che mancante.
      console.error(
        "[offloadInlineImages] caricamento fallito, resta in linea:",
        e instanceof Error ? `${e.name}: ${e.message}` : String(e),
      );
    }
  }

  if (!Object.keys(mappa).length) return json;
  replaceInlineImages(albero, mappa);
  try {
    return JSON.stringify(albero);
  } catch {
    return json;
  }
};

const app = new Hono()
  // Miniature dei soli template pubblicati. Se il DB contiene una data URL
  // (autosave editor), la serviamo come immagine separata e cacheabile invece
  // di gonfiare l'HTML della landing con megabyte di base64.
  .get(
    "/template-previews/:id",
    zValidator("param", z.object({ id: z.string().min(1).max(100) })),
    async (c) => {
      const { id } = c.req.valid("param");
      try {
        const rows = await db
          .select({ thumbnailUrl: projects.thumbnailUrl })
          .from(projects)
          .where(
            and(
              eq(projects.id, id),
              eq(projects.isTemplate, true),
              isNull(projects.deletedAt),
            ),
          )
          .limit(1);
        const thumbnail = rows[0]?.thumbnailUrl?.trim();
        if (!thumbnail) return c.json({ error: "not-found" }, 404);
        // La regola di che cosa si può servire sta in UN posto
        // (`lib/miniatura`, voci 191/228): era la seconda copia scritta a
        // mano, e le due copie non erano nemmeno d'accordo fra loro.
        const esito = interpretaMiniaturaServita(thumbnail);
        if (esito.esito === "redirect") {
          return c.redirect(new URL(esito.url, c.req.url).toString(), 302);
        }
        if (esito.esito === "invalida") {
          return c.json({ error: "invalid-thumbnail" }, 422);
        }
        const bytes = Buffer.from(esito.base64, "base64");
        return new Response(bytes, {
          headers: {
            "Content-Type": esito.contentType,
            // Cache lunga (22/7): la miniatura di un template ha id stabile e
            // cambia rarissimamente → 7 giorni sull'edge con revalidate in
            // background, invece di rileggere i byte da Neon ogni volta (era
            // 1h). `CDN-Cache-Control` mira alla cache di Vercel a parte, che
            // la onora anche quando il framework tende a "no-store".
            "Cache-Control":
              "public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800",
            "CDN-Cache-Control":
              "public, s-maxage=604800, stale-while-revalidate=604800",
            "X-Content-Type-Options": "nosniff",
          },
        });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  .get(
    "/templates",
    verifyAuth(),
    zValidator(
      "query",
      z.object({
        page: z.coerce.number().int().min(1),
        limit: z.coerce.number().int().min(1).max(100),
      }),
    ),
    async (c) => {
      const { page, limit } = c.req.valid("query");

      // EGRESS NEON (22/7): il consumo di rete di Neon dipende da quali COLONNE
      // la query legge, non da cosa l'API restituisce. La lista template NON
      // legge più `json` (il disegno Fabric, spesso megabyte con immagini
      // base64 incorporate) né il thumbnail base64 — solo metadati leggeri. La
      // miniatura arriva come URL alla route DEDICATA e cacheabile
      // /api/img/template/:id (FUORI dalla catch-all force-dynamic → servita
      // dall'edge, non riletta da Neon a ogni apertura del pannello), e il json
      // del singolo template si carica su clic da GET /templates/:id.
      const rows = await db
        .select({
          id: projects.id,
          name: projects.name,
          width: projects.width,
          height: projects.height,
          isPro: projects.isPro,
          isTemplate: projects.isTemplate,
          updatedAt: projects.updatedAt,
        })
        .from(projects)
        .where(and(eq(projects.isTemplate, true), isNull(projects.deletedAt)))
        .limit(limit)
        .offset((page - 1) * limit)
        .orderBy(asc(projects.isPro), desc(projects.updatedAt));

      const data = rows.map((r) => ({
        ...r,
        thumbnailUrl: `/api/img/template/${r.id}`,
      }));

      return c.json({ data });
    },
  )
  // Il JSON di UN solo template, caricato su clic. È l'altra metà del taglio
  // egress: la lista qui sopra non tira più i disegni da Neon; il disegno
  // vero viene letto una sola volta, quando l'utente sceglie quel template.
  // ⚠️ QUESTA ROTTA ERA APERTA (chiusa il 2/8, su richiesta di Marco «modelli
  // per abbonati»). Misurata con una chiamata vera, non dedotta: senza alcuna
  // sessione `GET /templates` rispondeva 401 — giusto — e questa rispondeva
  // **200 con 23 KB di disegno Fabric**. Il badge PRO sulla scheda e il blocco
  // nel pannello esistevano dal 21/7, ma erano un cartello su una porta aperta:
  // bastava l'id per prendersi il modello, abbonato o no.
  //
  // Adesso serve la sessione. Non rompe niente di vivo, ed è verificato: i due
  // soli chiamanti sono la Dashboard e il pannello Modelli dell'editor, tutti
  // e due dietro il login, e i modelli PREDEFINITI non passano di qui perché
  // portano il disegno con sé nel pacchetto del browser (`resolveJson` in
  // `template-sidebar.tsx` usa `tpl.json` quando c'è). Per questo la demo
  // senza account continua a funzionare.
  .get(
    "/templates/:id",
    zValidator("param", z.object({ id: z.string().min(1).max(100) })),
    async (c) => {
      // ⚠️ `getAuthUser` e NON `verifyAuth()` come middleware. Provato: col
      // middleware due suite del browser (`smoke-brand-template`,
      // `test-cockpit`) diventano rosse pur avendo la rotta MOCKATA — quindi
      // il difetto non era la risposta, era il montaggio. Qui la sessione si
      // legge dentro il gestore e il rifiuto lo scriviamo noi: stesso 401,
      // nessun effetto sul resto della catena.
      let userId: string | undefined;
      try {
        userId = (await getAuthUser(c))?.token?.id as string | undefined;
      } catch {
        userId = undefined;
      }
      if (!userId) return c.json({ error: "Unauthorized" }, 401);
      const { id } = c.req.valid("param");
      // ── VOCE 192, TRANCHE 2 (lettera 221): LA RIGA GOVERNA ANCHE L'APERTURA ──
      // Gratis finché la riga non dice Pro: la riga governa (voce 192). Il
      // lettore unico risponde «riga se c'è, file come ripiego»: un
      // predefinito riservato dal pannello NON resta gratis per chi ne
      // conosce l'id, uno tolto non si apre più, e uno modificato nell'editor
      // si apre NELLA SUA versione (D1: il json della riga).
      const sorgente = await sorgenteTemplate(id);
      if (!sorgente || sorgente.esito === "tolto") {
        return c.json({ error: "not-found" }, 404);
      }
      // 402 e non 403: «ti manca l'abbonamento» è una cosa diversa da «non
      // sei autorizzato», e il client deve poter aprire il paywall invece
      // di mostrare un errore. Il corpo lo dice a parole, perché uno stato
      // numerico da solo non ha mai spiegato niente a nessuno. ⚠️ Vale anche
      // per i predefiniti: la riserva del pannello si applica a tutti.
      if (sorgente.isPro === true && !(await puoUsareIlPro(userId))) {
        return c.json({ error: "pro-required", modello: id }, 402);
      }
      return c.json({ data: { json: sorgente.json } });
    },
  )
  // ── APRI EDITOR DA UN TEMPLATE (LEVA 1 SEO, 22/7) ────────────────────
  // La CTA "Modifica gratis" delle pagine /modelli crea un nuovo progetto
  // dal JSON del template (built-in o dinamico del DB) senza portarsi il
  // json sul client, e restituisce l'id per navigare a /editor/:id.
  .post(
    "/from-template",
    verifyAuth(),
    zValidator("json", z.object({ templateId: z.string().min(1).max(100) })),
    async (c) => {
      const auth = c.get("authUser");
      const userId = auth.token?.id;
      if (!userId) return c.json({ error: "Unauthorized" }, 401);
      // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
      const muro = await frenoScrittura("projects", userId, 300, getDbTx);
      if (muro) return c.json(muro, 429);
      const { templateId } = c.req.valid("json");

      // ── VOCE 192, TRANCHE 2 (lettera 221): STESSA FONTE DELLA PRIMA PORTA ──
      // Nome, json e dimensioni arrivano dal LETTORE UNICO (riga se c'è, file
      // come ripiego): una modifica fatta nell'editor sulla riga si copia
      // NELLA SUA versione, e un predefinito riservato non si prende dal file.
      const sorgente = await sorgenteTemplate(templateId);
      if (!sorgente || sorgente.esito === "tolto") {
        return c.json({ error: "template-not-found" }, 404);
      }
      // ⚠️ LA SECONDA PORTA (2/8). Chiudere solo `GET /templates/:id` non
      // sarebbe servito a niente: questa rotta non restituisce il disegno,
      // lo COPIA in un progetto nuovo dell'utente — che poi lo apre come
      // suo. Senza il controllo qui, un modello «riservato agli abbonati»
      // si prendeva lo stesso, con un passaggio in più e nessun avviso.
      // Una porta chiusa e una aperta sulla stessa stanza fanno una stanza
      // aperta.
      if (sorgente.isPro === true && !(await puoUsareIlPro(userId, auth.token?.email))) {
        return c.json({ error: "pro-required", modello: templateId }, 402);
      }
      const src = { name: sorgente.name, json: sorgente.json, width: sorgente.width, height: sorgente.height };

      let id: string | undefined;
      try {
        const inserted = await db
          .insert(projects)
          .values({
            name: src.name,
            userId,
            json: src.json,
            width: src.width,
            height: src.height,
            createdAt: new Date(),
            updatedAt: new Date(),
          })
          .returning({ id: projects.id });
        id = inserted[0]?.id;
      } catch {
        // database giù: errore pulito — «si apre dal file, si copia quando il
        // database torna» è meglio di un 500 grezzo senza nome.
        return c.json({ error: "unavailable" }, 503);
      }
      if (!id) return c.json({ error: "unavailable" }, 503);
      logActivity(userId, "template.use", templateId, src.name);
      await recordProductEvent({
        name: "project_create",
        userId,
        entityType: "project",
        entityId: id,
        source: "template",
        properties: { templateId },
      });
      return c.json({ data: { id } });
    },
  )
  // Cestino (Fase 2b): sposta nel cestino / ripristina (soft-delete)
  .post(
    "/:id/trash",
    verifyAuth(),
    zValidator("param", z.object({ id: z.string() })),
    async (c) => {
      const auth = c.get("authUser");
      const { id } = c.req.valid("param");
      if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
      // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
      const muro = await frenoScrittura("projects", auth.token.id, 300, getDbTx);
      if (muro) return c.json(muro, 429);
      const data = await db
        .update(projects)
        .set({ deletedAt: new Date() })
        .where(and(eq(projects.id, id), eq(projects.userId, auth.token.id)))
        .returning({ id: projects.id });
      if (!data.length) return c.json({ error: "Not found" }, 404);
      // ── L'AUTOMATISMO DELLA VOCE 79 (7/8) ────────────────────────────────
      // Marco: «automatizzi tutto con questa regola». Il momento giusto e'
      // questo — qualcuno sta usando il cestino — e il perimetro e' il SUO:
      // si ripuliscono solo i suoi progetti scaduti, mai quelli di estranei.
      //
      // ⚠️ NON SI ASPETTA, e non e' pigrizia: la risposta a chi ha appena
      // premuto «elimina» non deve dipendere da una pulizia che riguarda altre
      // righe. Se fallisce, il giro dopo riprova.
      //
      // ⚠️ E fino al 6 ottobre 2026 questa riga NON CANCELLA NIENTE per
      // costruzione: il conto parte dal giorno in cui l'avviso e' andato
      // online. Sta qui adesso perche' quando comincera' a mordere sia gia'
      // stata provata, non aggiunta di corsa.
      void import("@/lib/server/cestino-pota")
        .then((m) => m.potaCestino(auth.token!.id!, auth.token!.id!))
        .catch(() => {});
      return c.json({ data: { id } });
    },
  )
  .post(
    "/:id/restore",
    verifyAuth(),
    zValidator("param", z.object({ id: z.string() })),
    async (c) => {
      const auth = c.get("authUser");
      const { id } = c.req.valid("param");
      if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
      // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
      const muro = await frenoScrittura("projects", auth.token.id, 300, getDbTx);
      if (muro) return c.json(muro, 429);
      // ⚠️ NON SI RIPRISTINA UN PROGETTO CHE SI STA GIA' DISTRUGGENDO (10/8).
      //
      // Fra il momento in cui la potatura sceglie un progetto scaduto e quello
      // in cui lo cancella passa tempo — togliere i file da R2 sono chiamate di
      // rete — e in quel tempo questo pulsante poteva riportarlo in vita.
      // Risultato: un progetto **vivo nella dashboard e senza piu' i suoi
      // file**, senza nessun errore e senza nessuna traccia.
      //
      // La colonna `in_distruzione_dal` e' una presa atomica scritta prima che
      // venga toccato un solo file. Se c'e', qui si rifiuta — e il rifiuto e'
      // definitivo, non un'attesa: quando i file sono spariti, ridare indietro
      // il progetto vuoto e' una bugia peggiore di un progetto che non torna.
      //
      // ⚠️ SQL grezza e non `db.update(projects)` perche' la colonna sta FUORI
      // dallo schema drizzle: e' la regola di questo progetto per le colonne
      // aggiunte a tabelle esistenti.
      // ⚠️ E LA FINESTRA FRA IL DEPLOY E LA MIGRAZIONE VA GESTITA (10/8).
      // Vercel pubblica al push; la colonna nasce quando qualcuno preme «Esegui
      // la migrazione» in `/admin`. In mezzo la query qui sotto fallirebbe con
      // «colonna inesistente», e chi preme «Ripristina» vedrebbe un errore del
      // server senza capire niente. Si risponde invece «riprova fra poco», che
      // e' vero. ⚠️ E si fallisce CHIUSO: non si ripiega sulla vecchia query
      // senza la condizione, perche' quella riaprirebbe in silenzio proprio la
      // corsa che questa colonna esiste per chiudere.
      let ripristinate: unknown[];
      try {
        ripristinate = rowsOf(
          await db.execute(sql`
            UPDATE "project" SET "deletedAt" = NULL
             WHERE "id" = ${id} AND "userId" = ${auth.token.id}
               AND "in_distruzione_dal" IS NULL
            RETURNING "id"
          `),
        );
      } catch (errore) {
        const messaggio = errore instanceof Error ? errore.message : "";
        if (messaggio.includes("in_distruzione_dal")) {
          return c.json(
            {
              error: "migrazione-mancante",
              messaggio:
                "Il sistema si sta aggiornando: riprova fra qualche minuto. Il progetto e' ancora nel cestino.",
            },
            503,
          );
        }
        throw errore;
      }
      if (!ripristinate.length) {
        // Due motivi diversi, due messaggi diversi: «non esiste» e «si sta
        // cancellando proprio adesso» non sono la stessa cosa per chi legge.
        const inCorso = rowsOf(
          await db.execute(sql`
            SELECT 1 FROM "project"
             WHERE "id" = ${id} AND "userId" = ${auth.token.id}
               AND "in_distruzione_dal" IS NOT NULL
          `),
        );
        if (inCorso.length) {
          return c.json(
            {
              error: "in-cancellazione",
              messaggio:
                "Questo progetto si sta cancellando definitivamente: i suoi file sono gia' stati tolti e non si puo' piu' recuperare.",
            },
            409,
          );
        }
        return c.json({ error: "Not found" }, 404);
      }
      return c.json({ data: { id } });
    },
  )
  // eliminazione DEFINITIVA (dal cestino)
  .delete(
    "/:id",
    verifyAuth(),
    zValidator("param", z.object({ id: z.string() })),
    async (c) => {
      const auth = c.get("authUser");
      const { id } = c.req.valid("param");

      if (!auth.token?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
      const muro = await frenoScrittura("projects", auth.token.id, 300, getDbTx);
      if (muro) return c.json(muro, 429);

      // ⚠️ SI CONTROLLA LA PROPRIETA' PRIMA, POI SI DISTRUGGE (9/8).
      // Fino a oggi qui c'era una sola `DELETE FROM project`: la proprieta'
      // stava nella `WHERE`, il che andava bene, ma **spariva solo quella
      // riga**. Gli oggetti restavano su R2 pagati per sempre, le righe di
      // `user_file` continuavano a togliere quota a quella persona, e la corsa
      // notturna non li avrebbe mai raggiunti — parte da `project`, e quella
      // riga era appena stata distrutta.
      //
      // Adesso la lettura e la distruzione sono due passi: prima si accerta
      // **di chi e'**, poi si chiama la stessa funzione che usa la corsa
      // notturna. Una porta sola per una cosa sola.
      const suo = await db
        .select({ id: projects.id, name: projects.name })
        .from(projects)
        .where(and(eq(projects.id, id), eq(projects.userId, auth.token.id)))
        .limit(1);

      if (suo.length === 0) {
        return c.json({ error: "Not found" }, 404);
      }

      const { distruggiProgetto, ProgettoNonPreso } = await import("@/lib/server/cestino-pota");
      let f: { quanti: number; byte: number };
      try {
        f = await distruggiProgetto(id);
      } catch (errore) {
        // ⚠️ La presa puo' essere gia' di qualcun altro: la corsa notturna sta
        // distruggendo lo stesso progetto. Non e' un guasto del server, e
        // rispondere 500 manderebbe a cercare un difetto che non c'e'.
        if (errore instanceof ProgettoNonPreso) {
          return c.json({ error: "in-cancellazione", messaggio: errore.message }, 409);
        }
        // Lo spazio non ha confermato la cancellazione: il progetto resta, ed e'
        // la scelta giusta. Ma va detto, o chi ha premuto crede di aver fatto.
        return c.json(
          {
            error: "spazio-non-confermato",
            messaggio:
              errore instanceof Error ? errore.message : "La cancellazione non e' riuscita.",
          },
          503,
        );
      }

      logActivity(auth.token.id, "project.delete", id, suo[0]?.name ?? undefined);
      return c.json({ data: { id, file: f.quanti, byte: f.byte } });
    },
  )
  .post(
    "/:id/duplicate",
    verifyAuth(),
    zValidator("param", z.object({ id: z.string() })),
    async (c) => {
      const auth = c.get("authUser");
      const { id } = c.req.valid("param");

      if (!auth.token?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
      const muro = await frenoScrittura("projects", auth.token.id, 300, getDbTx);
      if (muro) return c.json(muro, 429);

      // solo le colonne necessarie a copiare (niente thumbnail base64 né altre
      // colonne inutili trascinate da Neon)
      const data = await db
        .select({
          name: projects.name,
          json: projects.json,
          width: projects.width,
          height: projects.height,
        })
        .from(projects)
        .where(
          and(
            eq(projects.id, id),
            eq(projects.userId, auth.token.id),
          ),
        );

      if (data.length === 0) {
        return c.json({ error:" Not found" }, 404);
      }

      const project = data[0];

      const duplicateData = await db
        .insert(projects)
        .values({
          name: `Copy of ${project.name}`,
          json: project.json,
          width: project.width,
          height: project.height,
          userId: auth.token.id,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning({ id: projects.id });

      logActivity(auth.token.id, "project.duplicate", duplicateData[0]?.id, project.name);
      await recordProductEvent({
        name: "project_create",
        userId: auth.token.id,
        entityType: "project",
        entityId: duplicateData[0]?.id,
        source: "duplicate",
      });
      return c.json({ data: duplicateData[0] });
    },
  )
  .get(
    "/",
    verifyAuth(),
    zValidator(
      "query",
      z.object({
        page: z.coerce.number(),
        limit: z.coerce.number(),
        // Dashboard V2: ordinamento + archivio
        sort: z.enum(["recent", "oldest", "name"]).optional(),
        archived: z.enum(["0", "1"]).optional(),
        // Fase 2: filtro per cartella (id cartella; assente = tutti)
        folder: z.string().optional(),
        // Fase 2b: solo preferiti · cestino
        starred: z.enum(["0", "1"]).optional(),
        trash: z.enum(["0", "1"]).optional(),
      }),
    ),
    async (c) => {
      const auth = c.get("authUser");
      const { page, limit, sort, archived, folder, starred, trash } =
        c.req.valid("query");

      if (!auth.token?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const order =
        sort === "name"
          ? asc(projects.name)
          : sort === "oldest"
            ? asc(projects.updatedAt)
            : desc(projects.updatedAt);

      // Lista Dashboard leggera: il JSON Fabric e i byte della miniatura non
      // attraversano più Neon. Il conteggio pagine viene calcolato nel DB e la
      // miniatura privata caricata soltanto quando il browser la richiede.
      const data = await db
        .select({
          id: projects.id,
          name: projects.name,
          width: projects.width,
          height: projects.height,
          isTemplate: projects.isTemplate,
          isPro: projects.isPro,
          archived: projects.archived,
          folderId: projects.folderId,
          starred: projects.starred,
          deletedAt: projects.deletedAt,
          createdAt: projects.createdAt,
          updatedAt: projects.updatedAt,
          // Un progetto appena creato usa legittimamente `json: ""` finché
          // l'editor non esegue il primo salvataggio. Inoltre alcuni documenti
          // beta storici possono contenere JSON troncato. Un cast diretto a
          // jsonb faceva fallire l'INTERA lista con PostgreSQL 22P02. Prima
          // validiamo l'input e analizziamo soltanto i documenti sani; tutti
          // gli altri restano apribili e vengono rappresentati come 1 pagina.
          pageCount: sql<number>`
            CASE
              WHEN pg_input_is_valid(${projects.json}, 'jsonb') THEN
                CASE
                  WHEN jsonb_typeof((${projects.json})::jsonb -> 'pages') = 'array'
                    THEN GREATEST(1, jsonb_array_length((${projects.json})::jsonb -> 'pages'))
                  ELSE 1
                END
              ELSE 1
            END
          `,
        })
        .from(projects)
        .where(
          and(
            eq(projects.userId, auth.token.id),
            ...(trash === "1"
              ? [isNotNull(projects.deletedAt)]
              : [
                  isNull(projects.deletedAt),
                  eq(projects.archived, archived === "1"),
                ]),
            ...(folder ? [eq(projects.folderId, folder)] : []),
            ...(starred === "1" ? [eq(projects.starred, true)] : []),
          ),
        )
        .limit(limit)
        .offset((page - 1) * limit)
        .orderBy(order)

      return c.json({
        data: data.map((project) => ({
          ...project,
          thumbnailUrl: `/api/projects/${encodeURIComponent(project.id)}/thumbnail?v=${project.updatedAt.getTime()}`,
        })),
        nextPage: data.length === limit ? page + 1 : null,
      });
    },
  )
  // ── LE VERSIONI (voce nuova, abilita la 141): lista, lettura, istantanea ──
  // La tavola `project_version` esisteva già ed era scritta solo dal flusso
  // di collaborazione; qui nascono le tre rotte che la rendono leggibile.
  // ⚠️ La lista NON porta il `json`: è il campo pesante (la lezione
  // dell'egress del 26/7 sta scritta sopra `projectOps`), e a un elenco non
  // serve. ⚠️ Le guardie sono la clausola di proprietà COPIATA TESTUALMENTE
  // da PATCH/DELETE (non esiste una funzione riusabile in questo file:
  // doppione dichiarato, come da lettera).
  .get(
    "/:id/versioni",
    verifyAuth(),
    zValidator("param", z.object({ id: z.string() })),
    async (c) => {
      const auth = c.get("authUser");
      const { id } = c.req.valid("param");
      if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);

      const suo = await db
        .select({ id: projects.id })
        .from(projects)
        .where(and(eq(projects.id, id), eq(projects.userId, auth.token.id)))
        .limit(1);
      if (suo.length === 0) return c.json({ error: "Not found" }, 404);

      const data = await db
        .select({
          id: projectVersions.id,
          name: projectVersions.name,
          createdAt: projectVersions.createdAt,
          thumbnailUrl: projectVersions.thumbnailUrl,
          width: projectVersions.width,
          height: projectVersions.height,
        })
        .from(projectVersions)
        .where(eq(projectVersions.projectId, id))
        .orderBy(desc(projectVersions.createdAt))
        .limit(50);
      return c.json({ data });
    },
  )
  .get(
    "/:id/versioni/:vid",
    verifyAuth(),
    zValidator(
      "param",
      z.object({ id: z.string(), vid: z.string() }),
    ),
    async (c) => {
      const auth = c.get("authUser");
      const { id, vid } = c.req.valid("param");
      if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);

      const suo = await db
        .select({ id: projects.id })
        .from(projects)
        .where(and(eq(projects.id, id), eq(projects.userId, auth.token.id)))
        .limit(1);
      if (suo.length === 0) return c.json({ error: "Not found" }, 404);

      // ⚠️ Il where controlla ENTRAMBI gli id: una versione di un altro
      // progetto non esiste qui, anche se qualcuno ne indovina l'id.
      // Selezione esplicita colonna per colonna (stesse nove del tavolo): la
      // lettura è una riga sola, ma il contratto del payload lo vuole scritto.
      const riga = await db
        .select({
          id: projectVersions.id,
          projectId: projectVersions.projectId,
          userId: projectVersions.userId,
          name: projectVersions.name,
          json: projectVersions.json,
          width: projectVersions.width,
          height: projectVersions.height,
          thumbnailUrl: projectVersions.thumbnailUrl,
          // 394: l'intenzione REGISTRATA nella versione, se c'è
          unitaMisura: projectVersions.unitaMisura,
          dpi: projectVersions.dpi,
          createdAt: projectVersions.createdAt,
        })
        .from(projectVersions)
        .where(
          and(eq(projectVersions.id, vid), eq(projectVersions.projectId, id)),
        )
        .limit(1);
      if (riga.length === 0) return c.json({ error: "Not found" }, 404);
      // 394: le versioni vecchie (NULL) ereditano l'intenzione attuale del
      // progetto — un'eredità dichiarata, non un silenzio
      const [attuale] = await db
        .select({ unitaMisura: projects.unitaMisura, dpi: projects.dpi })
        .from(projects)
        .where(eq(projects.id, id))
        .limit(1);
      const intenzione = intenzioneDi(riga[0], {
        unitaMisura: attuale?.unitaMisura ?? "px",
        dpi: attuale?.dpi ?? 96,
      });
      return c.json({ data: { ...riga[0], ...intenzione } });
    },
  )
  .post(
    "/:id/versioni",
    verifyAuth(),
    zValidator("param", z.object({ id: z.string() })),
    zValidator(
      "json",
      z.object({ name: z.string().trim().min(1).max(80) }),
    ),
    async (c) => {
      const auth = c.get("authUser");
      const { id } = c.req.valid("param");
      const { name } = c.req.valid("json");
      if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);

      // Freno di prodotto: 30 istantanee al minuto per utente (condiviso,
      // voce 10 tranche 0 — lo stesso getDb di contatti.ts).
      const freno = await consumeRateLimitCondiviso(
        `versioni:\${auth.token.id}`,
        30,
        60_000,
        getDbTx,
      );
      if (!freno.allowed) {
        c.header("Retry-After", String(freno.retryAfter));
        return c.json({ error: "rate-limit", retryAfter: freno.retryAfter }, 429);
      }

      // ⚠️ Il json, le dimensioni e la miniatura arrivano DAL DATABASE, non
      // dal corpo: una istantanea fotografa ciò che è salvato, e un client
      // non può salvare un documento diverso da quello che il server conosce.
      const [progetto] = await db
        .select({
          json: projects.json,
          width: projects.width,
          height: projects.height,
          thumbnailUrl: projects.thumbnailUrl,
          // 394: l'istantanea fotografa anche l'intenzione
          unitaMisura: projects.unitaMisura,
          dpi: projects.dpi,
        })
        .from(projects)
        .where(and(eq(projects.id, id), eq(projects.userId, auth.token.id)))
        .limit(1);
      if (!progetto) return c.json({ error: "Not found" }, 404);

      // Tetto di PRODOTTO (non di cancello): 100 versioni per progetto.
      const [conto] = await db
        .select({ n: sql`count(*)::int` })
        .from(projectVersions)
        .where(eq(projectVersions.projectId, id));
      if (Number(conto?.n ?? 0) >= 100) {
        return c.json({ error: "troppe-versioni" }, 409);
      }

      const [creata] = await db
        .insert(projectVersions)
        .values({
          projectId: id,
          userId: auth.token.id,
          name,
          json: progetto.json,
          width: progetto.width,
          height: progetto.height,
          thumbnailUrl: progetto.thumbnailUrl,
          unitaMisura: progetto.unitaMisura,
          dpi: progetto.dpi,
          createdAt: new Date(),
        })
        .returning({
          id: projectVersions.id,
          name: projectVersions.name,
          createdAt: projectVersions.createdAt,
        });
      return c.json({ data: creata }, 201);
    },
  )
  .patch(
    "/:id",
    verifyAuth(),
    zValidator(
      "param",
      z.object({ id: z.string() }),
    ),
    zValidator(
      "json",
      projectsInsertSchema
        .omit({
          id: true,
          userId: true,
          createdAt: true,
          updatedAt: true,
          // BLINDATURA privilegi (21/7): isTemplate/isPro rendono un progetto
          // un TEMPLATE GLOBALE (GET /templates lo mostra a tutti). NON devono
          // passare dal PATCH generico (autosave, rinomina, cartelle, stella):
          // altrimenti QUALSIASI utente potrebbe pubblicare i suoi progetti tra
          // i template di tutti. Si impostano SOLO dalle rotte admin dedicate
          // (POST/DELETE /api/admin/templates/:id, protette da ruolo). Zod
          // scarta le chiavi omesse → nessun costo runtime sull'autosave.
          isTemplate: true,
          isPro: true,
        })
        .partial()
        // ⚠️ IL RIFERIMENTO ALLA VERSIONE CHE IL CLIENT HA IN MANO (2/8).
        // Facoltativo, e la facolta' e' la parte importante: chi non lo manda
        // scrive esattamente come prima. Renderlo obbligatorio avrebbe rotto
        // ogni altro chiamante nell'istante del deploy — e una protezione che
        // si accende spegnendo il prodotto non e' una protezione.
        .extend({
          attesoUpdatedAt: z.union([z.string(), z.number()]).optional(),
        })
    ),
    async (c) => {
      const auth = c.get("authUser");
      const { id } = c.req.valid("param");
      const { attesoUpdatedAt, ...values } = c.req.valid("json");

      if (!auth.token?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
      const muro = await frenoScrittura("projects", auth.token.id, 300, getDbTx);
      if (muro) return c.json(muro, 429);

      // 159: il muro server-side per gli oggetti Pro (voce 293 — 128-bis senza
      // migrazioni: la bandierina `immaginiaPro` è già nel json salvato, 114).
      // Chi non può usare il Pro non può sparire, spostare o cambiare un
      // oggetto Pro già salvato. Il confronto vuole il json salvato: è la
      // lettura in più dichiarata in ricevuta (§5.3). Chi può usare il Pro:
      // nessun controllo (zero costo — puoUsareIlPro risponde sì senza query
      // a beta aperta).
      if (typeof values.json === "string") {
        const puoPro = await puoUsareIlPro(
          auth.token.id,
          auth.token.email as string | undefined,
        );
        if (!puoPro) {
          const [salvato] = await db
            .select({ json: projects.json })
            .from(projects)
            .where(and(eq(projects.id, id), eq(projects.userId, auth.token.id)))
            .limit(1);
          if (salvato?.json) {
            const violazioni = violazioniPro(salvato.json, values.json);
            if (violazioni.length) {
              return c.json(
                {
                  error: "contenuto-pro-bloccato",
                  violazioni: violazioni.map((v) => ({ id: v.id, tipo: v.tipo })),
                },
                403,
              );
            }
          }
        }
      }

      // BLINDATURA (18/7): dimensioni assurde (0×0 o negative) hanno già
      // avvelenato un progetto (editor morto al load). Il DB non le accetta
      // più: il campo malato viene semplicemente ignorato, il resto passa.
      if (typeof values.width === "number" && values.width < 10) {
        delete (values as any).width;
      }
      if (typeof values.height === "number" && values.height < 10) {
        delete (values as any).height;
      }

      // ⚠️ La quota si risolve UNA volta per salvataggio, e vale per entrambe
      // le scritture. `pianoPerLeQuote` e non `pianoDi`: il secondo risponde
      // «ultra» a chiunque finche' la beta e' aperta, e regalerebbe 100 GB.
      const quotaStorage = spazioDelPiano(
        await pianoPerLeQuote(auth.token.id, auth.token.email as string | undefined),
      );

      // ⚠️ VOCE 193 (20/8): la miniatura si controlla anche QUI, dove si SCRIVE.
      // Fino a oggi questa strada accettava `thumbnailUrl` come stringa
      // qualunque, e la pubblicazione come template non ricontrollava: l'unica
      // difesa era il controllo in lettura, cioè una porta sola.
      //
      // ⚠️ SI SCARTA IL CAMPO, NON SI RIFIUTA IL SALVATAGGIO. È la stessa
      // scelta presa il 18/7 per le dimensioni assurde: far fallire un
      // salvataggio per un'anteprima vorrebbe dire perdere il disegno di una
      // persona, e nessuna anteprima vale il lavoro di qualcuno. `null` resta
      // `null`: è il modo con cui si TOGLIE una miniatura, non un valore rotto.
      if (values.thumbnailUrl !== undefined && values.thumbnailUrl !== null) {
        const esitoMiniatura = miniaturaAccettabile(values.thumbnailUrl);
        if (!esitoMiniatura.ok) {
          console.warn(
            `[miniatura] scartata nel salvataggio di ${id}: ${esitoMiniatura.motivo}`,
          );
          delete (values as { thumbnailUrl?: unknown }).thumbnailUrl;
        }
      }

      // Miniatura fuori da Postgres → su R2 (se configurato). Fallback totale.
      if (typeof values.thumbnailUrl === "string" && values.thumbnailUrl) {
        values.thumbnailUrl = await offloadThumbnail(
          id, values.thumbnailUrl, auth.token.id, quotaStorage,
        );
      }

      // Immagini del disegno fuori da Postgres → su storage. Fallback totale.
      if (typeof values.json === "string" && values.json) {
        values.json = await offloadInlineImages(id, values.json, auth.token.id, quotaStorage);
      }

      // EGRESS NEON (22/7): l'autosave è debounced ma frequente. Con
      // `.returning()` pieno rileggevamo da Neon l'INTERO disegno (json, anche
      // MB) a OGNI salvataggio — un dato che abbiamo appena scritto e già
      // teniamo sul client. Nessun consumer legge la riga di ritorno (gli hook
      // si limitano a invalidare le query), quindi restituiamo solo l'id.
      // ── LA GUARDIA, IN UNA SOLA ISTRUZIONE ────────────────────────────
      // «Leggo updatedAt, controllo, poi scrivo» sarebbero tre istruzioni: due
      // salvataggi che arrivano insieme passerebbero entrambi il controllo
      // prima che l'altro scriva, ed e' esattamente il caso da impedire. Qui
      // la condizione sta nella stessa UPDATE, e il database garantisce che
      // una sola delle due tocchi la riga.
      //
      // ⚠️ `date_trunc` NON E' PRUDENZA ECCESSIVA. Postgres tiene i timestamp
      // al microsecondo; JavaScript arriva al millisecondo. Il client ci
      // rimanda quello che ha letto — cioe' un valore gia' troncato — e senza
      // questo confronto alla stessa precisione una riga scritta con i
      // microsecondi non combacerebbe MAI: il salvataggio andrebbe in
      // conflitto per sempre, su ogni progetto. E' la modalita' di guasto
      // peggiore possibile, quindi si toglie alla radice invece di sperare.
      const riferimento = riferimentoInMillisecondi(attesoUpdatedAt);
      const condizioni = [eq(projects.id, id), eq(projects.userId, auth.token.id)];
      if (riferimento !== null) {
        condizioni.push(
          sql`date_trunc('milliseconds', ${projects.updatedAt}) = ${new Date(riferimento)}`,
        );
      }

      const adesso = new Date();
      const data = await db
        .update(projects)
        .set({
          ...values,
          updatedAt: adesso,
        })
        .where(and(...condizioni))
        // `updatedAt` in uscita e' otto byte, non il disegno: serve al client
        // per sapere che cosa mandare la volta dopo. Il `json` resta fuori,
        // per la ragione scritta qui sopra.
        .returning({ id: projects.id, updatedAt: projects.updatedAt });

      if (data.length === 0) {
        // ⚠️ ZERO RIGHE HA DUE CAUSE, E CONFONDERLE SAREBBE UN DIFETTO.
        // O la riga non e' tua (401, com'e' sempre stato), oppure e' tua ma
        // qualcuno l'ha scritta dopo di te (409). Rispondere 401 a un
        // conflitto manderebbe il client a rifare l'accesso per un problema
        // che non c'entra niente con l'accesso.
        const attuale = riferimento === null
          ? []
          : await db
              .select({ updatedAt: projects.updatedAt })
              .from(projects)
              .where(and(eq(projects.id, id), eq(projects.userId, auth.token.id)))
              .limit(1);
        if (attuale.length) {
          // ⚠️ UN CONFLITTO CHE NON LASCIA TRACCIA NON SERVE A NIENTE (3/8).
          // Il rifiuto protegge il documento, ma se resta invisibile la
          // domanda «chi ha sovrascritto il mio titolo?» torna a dipendere da
          // quello che qualcuno si ricorda. Qui finisce in `activity_log`, che
          // esiste gia' ed e' leggibile dal pannello — con dentro il RITARDO,
          // che e' il numero che distingue una corsa fra due salvataggi da una
          // scheda dimenticata aperta un'ora fa.
          //
          // `logActivity` inghiotte i propri errori: non puo' far fallire un
          // salvataggio, nemmeno se la tabella non ci fosse.
          logActivity(
            auth.token.id,
            "project.save.conflitto",
            id,
            descriviConflitto(riferimento, attuale[0].updatedAt),
          );
          return c.json(
            { error: "conflitto", updatedAt: attuale[0].updatedAt },
            409,
          );
        }
        return c.json({ error: "Unauthorized" }, 401);
      }

      // rename ESPLICITO (name senza json): l'autosave manda sempre il
      // json — così il log non si intasa di salvataggi automatici
      if (typeof values.name === "string" && values.json === undefined) {
        logActivity(auth.token.id, "project.rename", id, values.name);
      }
      return c.json({ data: data[0] });
    },
  )
  .get(
    "/:id/thumbnail",
    verifyAuth(),
    zValidator("param", z.object({ id: z.string().min(1).max(100) })),
    async (c) => {
      const auth = c.get("authUser");
      const { id } = c.req.valid("param");
      if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
      const rows = await db
        .select({ thumbnailUrl: projects.thumbnailUrl })
        .from(projects)
        .where(and(eq(projects.id, id), eq(projects.userId, auth.token.id)))
        .limit(1);
      const thumbnail = rows[0]?.thumbnailUrl?.trim();
      if (!thumbnail) return c.json({ error: "not-found" }, 404);
      if (/^https?:\/\//i.test(thumbnail)) return c.redirect(thumbnail, 302);
      if (thumbnail.startsWith("/")) {
        return c.redirect(new URL(thumbnail, c.req.url).toString(), 302);
      }
      const match = thumbnail.match(
        /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/,
      );
      if (!match || match[2].length > 4_000_000) {
        return c.json({ error: "invalid-thumbnail" }, 422);
      }
      return new Response(Buffer.from(match[2], "base64"), {
        headers: {
          "Content-Type": match[1],
          "Cache-Control": "private, max-age=300",
          "X-Content-Type-Options": "nosniff",
        },
      });
    },
  )
  .get(
    "/:id",
    verifyAuth(),
    zValidator("param", z.object({ id: z.string() })),
    async (c) => {
      const auth = c.get("authUser");
      const { id } = c.req.valid("param");

      if (!auth.token?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const data = await db
        // egress-ok: apre il progetto nell'editor. Il disegno e' esattamente cio' che il client ha chiesto.
        .select()
        .from(projects)
        .where(
          and(
            eq(projects.id, id),
            eq(projects.userId, auth.token.id)
          )
        );

      if (data.length === 0) {
        return c.json({ error: "Not found" }, 404);
      }

      return c.json({ data: data[0] });
    },
  )
  .post(
    "/",
    verifyAuth(),
    zValidator(
      "json",
      projectsInsertSchema.pick({
        name: true,
        json: true,
        width: true,
        height: true,
        // Voce 242: la nota leggibile che nasce con il progetto.
        note: true,
        // Voce 288/184 Fase 1 (lettera 372): il documento sa chi è.
        unitaMisura: true,
        dpi: true,
      }).extend({ trialId: z.string().uuid().optional() }),
    ),
    async (c) => {
      const auth = c.get("authUser");
      const { name, json, height, width, note, trialId, unitaMisura, dpi } = c.req.valid("json");

      if (!auth.token?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
      const muro = await frenoScrittura("projects", auth.token.id, 300, getDbTx);
      if (muro) return c.json(muro, 429);

      // Voce 242: testo leggibile della persona, non un log — un tetto di
      // 2000 caratteri basta a una nota e toglie il divertimento degli abusi.
      const notaBuona =
        typeof note === "string" && note.trim() && note.length <= 2000
          ? note
          : undefined;

      const trialProjectId = trialId ? `trial_${createHash("sha256").update(`${auth.token.id}\0${trialId}`).digest("hex")}` : undefined;
      const data = await db
        .insert(projects)
        .values({
          ...(trialProjectId ? { id: trialProjectId } : {}),
          name,
          json,
          ...(notaBuona ? { note: notaBuona } : {}),
          // stessa blindatura del PATCH: mai dimensioni < 10px nel DB
          width: width >= 10 ? width : 900,
          height: height >= 10 ? height : 1200,
          // Voce 288/184 Fase 1 (lettera 372): px|mm|cm|in e densità; i valori
          // fuori elenco non esistono per lo schema, i dpi assurdi ricadono.
          unitaMisura: unitaMisura ?? "px",
          dpi: (dpi ?? 96) >= 36 && (dpi ?? 96) <= 1200 ? dpi : 96,
          userId: auth.token.id,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        // il client usa solo l'id (naviga a /editor/:id): niente `.returning()`
        // pieno che ci rispedirebbe indietro il json appena inserito.
        .onConflictDoNothing()
        .returning({ id: projects.id });

      if (!data[0]) {
        if (trialProjectId) {
          const existing = await db.select({ id: projects.id }).from(projects)
            .where(and(eq(projects.id, trialProjectId), eq(projects.userId, auth.token.id))).limit(1);
          if (existing[0]) return c.json({ data: existing[0] });
        }
        return c.json({ error: "Something went wrong" }, 400);
      }

      logActivity(auth.token.id, "project.create", data[0].id, name);
      await recordProductEvent({
        name: "project_create",
        userId: auth.token.id,
        entityType: "project",
        entityId: data[0].id,
        source: "blank",
        properties: { width, height },
      });
      return c.json({ data: data[0] });
    },
  );

export default app;
