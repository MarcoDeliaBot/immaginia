// ─────────────────────────────────────────────────────────────────────────────
// FABBRICA TEMPLATE (22/7) — POST /api/templates/ingest
// L'endpoint che permette a n8n (self-hosted, in casa) di sfornare template
// in automatico: trend → prompt → JSON → ingest. Autenticazione:
//   1. header X-Admin-Key = ADMIN_SETUP_KEY (il canale per n8n), oppure
//   2. sessione di un utente con ruolo superuser.
// Il proprietario del template è il superuser (o l'utente indicato in
// ownerEmail). Con upsertByName=true un template con lo stesso nome viene
// AGGIORNATO invece di duplicato (idempotenza per i retry di n8n).
// NOTA bug-class 22/7: l'identità va catturata PRIMA che zValidator consumi
// il body → middleware .use("*") in testa, mai getAuthUser nei handler.
// ─────────────────────────────────────────────────────────────────────────────
import { z } from "zod";
import { Hono } from "hono";
import { and, eq, isNull, sql } from "drizzle-orm";
import { getAuthUser } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { projects, users } from "@/db/schema";
import { miniaturaAccettabile, spiegaMiniatura } from "@/lib/miniatura";
import { pianoPerLeQuote } from "@/lib/server/abbonamento";
import { spazioDelPiano } from "@/features/storage/quota";
import { LICENZE_AMMESSE, traduciElementor } from "@/lib/server/importa-elementor";
import { traduciYft } from "@/lib/server/importa-yft";
import { traduciGutenberg } from "@/lib/server/importa-gutenberg";
// ── IL SORVEGLIANTE (voce 296 t2, lettera 291): la porta e la licenza da
// scrivere nella colonna. Il registro attività resta qui sotto.
import { laPorta, licenzaColonna, metaLicenza } from "@/lib/server/licenza-ingest";
// ── VOCE 296 t3 (lettera 298): il rehost delle immagini importate.
import { riospitaImmagini } from "@/lib/server/riospita-immagini";

const hasSetupKey = (c: any): boolean => {
  const expected = process.env.ADMIN_SETUP_KEY?.trim();
  const provided = c.req.header("x-admin-key")?.trim();
  return Boolean(expected && provided && provided === expected);
};

const authOf = (c: any) => c.get("authUser") ?? null;

const isSuperuser = async (c: any): Promise<boolean> => {
  try {
    const id = (authOf(c) as any)?.token?.id;
    if (!id) return false;
    const r: any = await db.execute(
      sql`SELECT "role" FROM "user" WHERE "id" = ${id} LIMIT 1`,
    );
    return ((r?.rows ?? r ?? []) as any[])[0]?.role === "superuser";
  } catch {
    return false;
  }
};

const IngestSchema = z.object({
  name: z.string().trim().min(1).max(200),
  width: z.number().int().min(50).max(8000),
  height: z.number().int().min(50).max(8000),
  json: z.string().min(2).max(3_000_000),
  thumbnailUrl: z.string().max(4_000_000).optional(),
  isPro: z.boolean().optional(),
  ownerEmail: z.string().email().max(254).optional(),
  upsertByName: z.boolean().optional(),
  // VOCE 296 (lettera 255): la sorgente del template. Assente = Fabric
  // (il contratto n8n non cambia di un byte).
  sorgente: z.enum(["fabric", "elementor", "yft", "gutenberg"]).optional(),
  licenza: z.object({
    spdx: z.enum(LICENZE_AMMESSE),
    fonte: z.string().max(200).optional(),
    url: z.string().max(500).optional(),
  }).optional(),
});

const app = new Hono()
  // identità catturata a body intatto (vedi nota in testa al file)
  .use("*", async (c, next) => {
    let auth: unknown = null;
    try {
      auth = await getAuthUser(c);
    } catch {
      auth = null;
    }
    (c as any).set("authUser", auth);
    await next();
  })
  .post("/ingest", zValidator("json", IngestSchema), async (c) => {
    if (!hasSetupKey(c) && !(await isSuperuser(c))) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    const body = c.req.valid("json");

    // la miniatura è ciò che l'utente vede nelle gallerie: o è un'immagine
    // valida (data-URL o https) o niente — mai stringhe arbitrarie nel DB
    // ⚠️ VOCE 193 (20/8): la regola sta in `@/lib/miniatura`, un posto solo.
    // Qui c'era la stessa espressione scritta a mano, e ce n'erano altre due
    // COPIE nelle due strade che leggono: tre copie della stessa regola, che si
    // tenevano allineate a mano. Fra loro non erano nemmeno d'accordo — chi
    // legge accetta anche i GIF, chi scriveva no.
    if (body.thumbnailUrl) {
      const esitoMiniatura = miniaturaAccettabile(body.thumbnailUrl);
      if (!esitoMiniatura.ok) {
        return c.json(
          {
            error: "invalid-thumbnail",
            motivo: esitoMiniatura.motivo,
            spiegazione: spiegaMiniatura(esitoMiniatura.motivo),
          },
          422,
        );
      }
    }

    // ── VOCE 296 (lettera 255): IL TRADUTTORE ELEMENTOR ──
    // Se sorgente è "elementor", il json non è Fabric: è l'export dell'albero
    // sezioni → colonne → widget. Il traduttore lo converte in Fabric prima
    // del percorso di oggi. Senza licenza → 422: un template importato senza
    // dichiararne i diritti è un problema legale, non un dettaglio tecnico.
    // ⚠️ Con sorgente assente (o "fabric") nessuna riga cambia per n8n.
    let jsonFinale = body.json;
    let altezzaFinale = body.height;
    // 389: per il .yft anche la larghezza può vincere dal FILE
    let larghezzaFinale = body.width;
    // ── IL SORVEGLIANTE: LA PORTA (voce 296 t2). Chi entra da fuori senza
    // dichiararne i diritti non passa — prima di qualunque scrittura.
    const porta = laPorta(body);
    if (!porta.passa) {
      return c.json({ error: porta.error }, porta.status);
    }
    let riospitazione = { riospite: 0, segnaposto: 0, saltate: 0, json: jsonFinale };
    if (body.sorgente === "elementor") {
      try {
        const parsed = JSON.parse(body.json);
        const tradotto = traduciElementor(parsed, { larghezza: body.width });
        jsonFinale = tradotto.json;
        // l'altezza la calcola il traduttore: quella del corpo viene ignorata
        altezzaFinale = tradotto.height;
      } catch (errore) {
        return c.json({
          error: "elementor-non-valido",
          motivo: errore instanceof Error ? errore.message : String(errore).slice(0, 200),
        }, 422);
      }
    }
    // ── 389: LA STESSA PORTA PER .yft ── il file di yft-design è una
    // serializzazione Fabric con nomi suoi: il traduttore puro lo rimette
    // nel nostro vocabolario. Le misure le dice il FILE quando le ha; la
    // licenza l'ha già chiesta il sorvegliante.
    else if (body.sorgente === "yft") {
      try {
        const parsed = JSON.parse(body.json);
        const tradotto = traduciYft(parsed, { larghezza: body.width });
        jsonFinale = tradotto.json;
        // le misure vincono dal FILE quando il file le dichiara
        altezzaFinale = tradotto.height;
        larghezzaFinale = tradotto.width;
      } catch (errore) {
        return c.json({
          error: "yft-non-valido",
          motivo: errore instanceof Error ? errore.message : String(errore).slice(0, 200),
        }, 422);
      }
    }
    // ── 390: LA STESSA PORTA PER GUTENBERG ── i blocchi di WordPress
    // (parse_blocks in JSON) diventano oggetti del foglio col traduttore
    // puro dedicato. La licenza l'ha già chiesta il sorvegliante; l'altezza
    // si calcola dall'impilamento dei blocchi, come per Elementor.
    else if (body.sorgente === "gutenberg") {
      try {
        const parsed = JSON.parse(body.json);
        const tradotto = traduciGutenberg(parsed, { larghezza: body.width });
        jsonFinale = tradotto.json;
        altezzaFinale = tradotto.height;
      } catch (errore) {
        return c.json({
          error: "gutenberg-non-valido",
          motivo: errore instanceof Error ? errore.message : String(errore).slice(0, 200),
        }, 422);
      }
    } else {
      // il JSON del progetto deve almeno essere JSON valido
      try {
        JSON.parse(body.json);
      } catch {
        return c.json({ error: "invalid-json" }, 422);
      }
    }

    try {
      // proprietario: ownerEmail esplicita, altrimenti il superuser
      let ownerId: string | undefined;
      if (body.ownerEmail) {
        const r = await db
          .select({ id: users.id })
          .from(users)
          .where(sql`lower(${users.email}) = ${body.ownerEmail.trim().toLowerCase()}`)
          .limit(1);
        ownerId = r[0]?.id;
        if (!ownerId) return c.json({ error: "owner-not-found" }, 422);
      } else {
        const r: any = await db.execute(
          sql`SELECT "id" FROM "user" WHERE "role" = 'superuser' LIMIT 1`,
        );
        ownerId = ((r?.rows ?? r ?? []) as any[])[0]?.id;
        if (!ownerId) return c.json({ error: "no-superuser-owner" }, 422);
      }

      // ── IL REHOST (voce 296 t3, lettera 298): gli src https del foglio
      // traduto cambiano casa e vanno sul nostro storage. Serve il
      // PROPRIETARIO — le immagini riospite sono file SUOI, scritti dalla
      // guardia dello storage (prenotazione + tetto), non da una put() libera.
      // Il fallimento non blocca mai l'import: lo src originale resta e il
      // conto nella risposta lo dice. ⚠️ Solo per le sorgenti con licenza: il percorso n8n
      // (Fabric) non cambia di un byte, com'era dalla 255.
      if (body.sorgente === "elementor" || body.sorgente === "yft" || body.sorgente === "gutenberg") {
        try {
          riospitazione = await riospitaImmagini(jsonFinale, {
            userId: ownerId,
            quotaUtente: spazioDelPiano(await pianoPerLeQuote(ownerId)),
          });
          jsonFinale = riospitazione.json;
        } catch {
          riospitazione.saltate += 1;
        }
      }

      // idempotenza per i retry di n8n: stesso nome → aggiorna, non duplicare
      if (body.upsertByName) {
        const existing = await db
          .select({ id: projects.id })
          .from(projects)
          .where(
            and(
              eq(projects.name, body.name),
              eq(projects.isTemplate, true),
              isNull(projects.deletedAt),
            ),
          )
          .limit(1);
        if (existing[0]) {
          await db
            .update(projects)
            .set({
              json: jsonFinale,
              width: larghezzaFinale,
              height: altezzaFinale,
              ...(body.thumbnailUrl ? { thumbnailUrl: body.thumbnailUrl } : {}),
              ...(porta.licenza ? { licenza: licenzaColonna(porta.licenza) } : {}),
              isPro: body.isPro ?? false,
              updatedAt: new Date(),
            })
            .where(eq(projects.id, existing[0].id));
          return c.json({ ok: true, id: existing[0].id, name: body.name, updated: true });
        }
      }

      const inserted = await db
        .insert(projects)
        .values({
          name: body.name,
          userId: ownerId,
          json: jsonFinale,
          width: larghezzaFinale,
          height: altezzaFinale,
          thumbnailUrl: body.thumbnailUrl ?? null,
          ...(porta.licenza ? { licenza: licenzaColonna(porta.licenza) } : {}),
          isTemplate: true,
          isPro: body.isPro ?? false,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning({ id: projects.id });
      const id = inserted[0]?.id;
      if (!id) return c.json({ error: "unavailable" }, 503);
      // VOCE 296 (lettera 255): il registro attività dice chi ha portato cosa,
      // con quale licenza — un template importato senza provenienza è un
      // doppione illegale in galleria. ⚠️ Solo per le sorgenti con licenza: il percorso n8n
      // non registra l'azione (già ha il suo canale).
      if (body.sorgente === "elementor" || body.sorgente === "yft" || body.sorgente === "gutenberg") {
        const { logActivity } = await import("@/lib/activity");
        await logActivity(
          ownerId,
          body.sorgente === "yft"
            ? "template-ingest-yft"
            : body.sorgente === "gutenberg"
              ? "template-ingest-gutenberg"
              : "template-ingest-elementor",
          id,
          metaLicenza(body.licenza),
        );
      }
      return c.json(
        {
          ok: true,
          id,
          name: body.name,
          updated: false,
          ...(body.sorgente === "elementor" || body.sorgente === "yft" || body.sorgente === "gutenberg"
            ? {
                altezzaCalcolata: altezzaFinale,
                immagini: {
                  riospite: riospitazione.riospite,
                  segnaposto: riospitazione.segnaposto,
                  saltate: riospitazione.saltate,
                },
              }
            : {}),
          ...(body.thumbnailUrl ? {} : { warning: "no-thumbnail" }),
        },
        201,
      );
    } catch (e) {
      return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
    }
  })
  // ── LA SEMINA DEI BUILT-IN (voce 192) e LA RIPARAZIONE DELLE MINIATURE DEL
  // SEED (voce 191). Stessa autenticazione della fabbrica qui sopra: chiave di
  // setup o superuser. Il lavoro sui dati sta in `lib/server/templates-semina`
  // (import dinamico: non pesa sul cold-start delle altre rotte); qui resta il
  // permesso, che è la sola cosa che una rotta deve sapere. POST, non GET:
  // scrivono — anche se in modo idempotente e rilanciabile.
  .post("/seed-builtins", async (c) => {
    if (!hasSetupKey(c) && !(await isSuperuser(c))) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    try {
      const { seminaBuiltins } = await import("@/lib/server/templates-semina");
      return c.json({ ok: true, ...(await seminaBuiltins()) });
    } catch (e) {
      return c.json({ ok: false, error: String(e).slice(0, 300) }, 500);
    }
  })
  .post("/ripara-miniature-seed", async (c) => {
    if (!hasSetupKey(c) && !(await isSuperuser(c))) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    const parametroIds = c.req.query("ids");
    let ids: string[] = [];
    if (parametroIds !== undefined) {
      ids = [...new Set(parametroIds.split(",").map((id) => id.trim()))];
      const uuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      if (
        ids.length === 0 ||
        ids.length > 50 ||
        ids.some((id) => !uuid.test(id))
      ) {
        return c.json(
          { error: "invalid-ids", spiegazione: "ids deve contenere da 1 a 50 UUID separati da virgole" },
          422,
        );
      }
    }
    try {
      const { riparaMiniatureSeed } = await import(
        "@/lib/server/templates-semina"
      );
      return c.json({ ok: true, ...(await riparaMiniatureSeed(ids)) });
    } catch (e) {
      return c.json({ ok: false, error: String(e).slice(0, 300) }, 500);
    }
  });

export default app;
