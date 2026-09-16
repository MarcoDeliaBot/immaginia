// ─────────────────────────────────────────────────────────────────────────────
// LE ROTTE DELLA RILETTURA (voce 186, incarico 14). Solo per il pannello:
// ogni rotta passa da `allowAdminRead`, la FONTE UNICA dei diritti admin
// (src/lib/server/admin-auth.ts) — admin e superuser entrano, chi non ha
// ruolo e l'anonimo restano fuori. La prova non è un commento: c'è un test
// dedicato (`tests/rilettura-roadmap-diritti-186.mock-test.ts`).
//
// Tre azioni, tutte del revisore umano:
//   GET  /?locale=es       lo stato della lingua: chiavi, italiano accanto,
//                          segnaposto, e cosa il taccuino ha già rivisto
//   POST /:locale/va-bene  {chiave}        quella riga va bene com'è
//   POST /:locale/correzione {chiave,testo}   correzione sul posto, con i
//                          segnaposto PROTETTI (rifiutata, non sperata)
//   POST /:locale/rivista  la lingua esce da BOZZE_NON_VERIFICATE: la STESSA
//                          riscrittura del comando `verifica` — l'unico modo
//                          ammesso di toglierla (la regola del registro).
//
// ⚠️ Dove vive il file: la riscrittura del registro tocca il REPOSITORY
// (src/app/(marketing)/roadmap/contenuti.ts). Nel pannello usato dove c'è il
// codice funziona; su un deployment di sola lettura la rotta dichiara il
// fallimento invece di fingere. La sovrascrivibile si può puntare altrove con
// RILETTURA_CONTENUTI_PERCORSO (servita alle prove).
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { sql } from "drizzle-orm";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { db } from "@/db/drizzle";
import {
  allowAdminRead,
  type AdminContext,
} from "@/lib/server/admin-auth";
import {
  correzioneValida,
  piattaContenuti,
  rimuoviDalRegistro,
  segnapostoDi,
  sostituisciValoreBlocco,
} from "@/lib/server/rilettura-roadmap";
import {
  BOZZE_NON_VERIFICATE,
  CONTENUTI,
  LINGUE_TRADOTTE,
} from "@/app/(marketing)/roadmap/contenuti";

const PERCORSO_DEFAULT = join(
  process.cwd(),
  "src",
  "app",
  "(marketing)",
  "roadmap",
  "contenuti.ts",
);
const percorsoFonte = () => process.env.RILETTURA_CONTENUTI_PERCORSO || PERCORSO_DEFAULT;

// ── IL TACCUINO E LA SUA TABELLA ──
// Una riga per (locale, chiave): dove la revisione umana è già passata. NON è
// il registro — il registro resta l'elenco BOZZE_NON_VERIFICATE nei contenuti,
// l'unico modo ammesso di togliere una lingua dalle bozze.
// ⚠️ La tabella nasce SOLO dalla migrazione `drizzle/0021_rilettura_roadmap.sql`
// (dottrina 194: il DDL nuovo passa dal migratore canonico; i creatori storici
// B+C sono congelati). Qui non c'è nessun CREATE TABLE: se la tabella manca,
// l'errore vero della query risponde 503 invece di inventarsi lo schema.

type RigaTaccuino = { chiave: string; stato: string; testo: string | null };

const righeTaccuino = async (locale: string): Promise<Map<string, RigaTaccuino>> => {
  const r: any = await db.execute(sql`
    SELECT "chiave", "stato", "testo" FROM "roadmap_revisione"
     WHERE "locale" = ${locale}
  `);
  const righe = (r.rows ?? []) as RigaTaccuino[];
  return new Map(righe.map((riga) => [riga.chiave, riga]));
};

const firmaRiga = async (
  locale: string,
  chiave: string,
  stato: "bene" | "corretta",
  testo: string | null,
  autoreId: string | undefined,
): Promise<void> => {
  await db.execute(sql`
    INSERT INTO "roadmap_revisione"
      ("id", "locale", "chiave", "stato", "testo", "autoreId", "createdAt", "updatedAt")
    VALUES (${crypto.randomUUID()}, ${locale}, ${chiave}, ${stato}, ${testo}, ${autoreId ?? null}, now(), now())
    ON CONFLICT ("locale", "chiave") DO UPDATE
      SET "stato" = EXCLUDED."stato",
          "testo" = EXCLUDED."testo",
          "autoreId" = EXCLUDED."autoreId",
          "updatedAt" = now()
  `);
};

const app = new Hono()
  .use("*", async (c, next) => {
    // ⚠️ La guardia sta PRIMA di ogni validatore: a chi non ha diritti si
    // risponde 401 senza raccontargli la forma attesa del corpo.
    if (!(await allowAdminRead(c as unknown as AdminContext))) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    await next();
  })
  .get("/", async (c) => {
    const locale = c.req.query("locale")?.trim().toLowerCase() ?? "";
    if (!locale) {
      return c.json({ bozze: BOZZE_NON_VERIFICATE, lingue: LINGUE_TRADOTTE });
    }
    if (!CONTENUTI[locale]) return c.json({ error: "not-found" }, 404);
    const it = CONTENUTI.it;
    const en = CONTENUTI.en;
    const bozza = CONTENUTI[locale];
    const riviste = await righeTaccuino(locale);
    const itPiatto = new Map(piattaContenuti(it).map((r) => [r.chiave, r.testo]));
    const enPiatto = new Map(piattaContenuti(en).map((r) => [r.chiave, r.testo]));
    const chiavi = piattaContenuti(bozza).map((riga) => {
      const riferimentoIt = itPiatto.get(riga.chiave) ?? "";
      const riferimentoEn = enPiatto.get(riga.chiave) ?? "";
      const firma = riviste.get(riga.chiave);
      return {
        chiave: riga.chiave,
        it: riferimentoIt,
        en: riferimentoEn,
        bozza: riga.testo,
        segnaposto: [...new Set([...segnapostoDi(riferimentoIt), ...segnapostoDi(riferimentoEn)])],
        stato: firma?.stato ?? "da-rivedere",
        corretta: firma?.testo ?? null,
      };
    });
    return c.json({
      locale,
      èBozza: BOZZE_NON_VERIFICATE.includes(locale),
      conteggio: chiavi.length,
      riviste: chiavi.filter((k) => k.stato !== "da-rivedere").length,
      chiavi,
    });
  })
  .post(
    "/:locale/correzione",
    zValidator(
      "json",
      z.object({ chiave: z.string().trim().min(1).max(80), testo: z.string().trim().min(1).max(2_000) }),
    ),
    async (c) => {
      const locale = c.req.param("locale").toLowerCase();
      const autoreId = (c.get("authUser") as { token?: { id?: string } } | null)?.token?.id;
      if (!CONTENUTI[locale]) return c.json({ error: "not-found" }, 404);
      const { chiave, testo } = c.req.valid("json");
      const righe = piattaContenuti(CONTENUTI[locale]);
      const attuale = righe.find((r) => r.chiave === chiave);
      if (!attuale) return c.json({ error: "chiave-sconosciuta" }, 404);
      const riferimentoIt = piattaContenuti(CONTENUTI.it).find((r) => r.chiave === chiave)?.testo ?? "";
      const riferimentoEn = piattaContenuti(CONTENUTI.en).find((r) => r.chiave === chiave)?.testo ?? "";
      const esito = correzioneValida({ riferimentoIt, riferimentoEn, attuale: attuale.testo, candidato: testo });
      if (!esito.ok) {
        return c.json({ error: esito.motivo, dettaglio: esito.dettaglio }, 400);
      }
      await firmaRiga(locale, chiave, "corretta", testo, autoreId);
      // La correzione diventa VERA anche nel repository, dove il file è
      // raggiungibile; dove non lo è, il taccuino la conserva e lo si dichiara.
      let file: "aggiornato" | "non-raggiungibile" = "non-raggiungibile";
      try {
        const src = readFileSync(percorsoFonte(), "utf8");
        const dopo = sostituisciValoreBlocco(locale, chiave, testo, src);
        if (dopo !== null) {
          writeFileSync(percorsoFonte(), dopo, "utf8");
          file = "aggiornato";
        }
      } catch {
        file = "non-raggiungibile";
      }
      return c.json({ ok: true, stato: "corretta", file });
    },
  )
  .post(
    "/:locale/va-bene",
    zValidator("json", z.object({ chiave: z.string().trim().min(1).max(80) })),
    async (c) => {
      const locale = c.req.param("locale").toLowerCase();
      const autoreId = (c.get("authUser") as { token?: { id?: string } } | null)?.token?.id;
      if (!CONTENUTI[locale]) return c.json({ error: "not-found" }, 404);
      const { chiave } = c.req.valid("json");
      if (!piattaContenuti(CONTENUTI[locale]).some((r) => r.chiave === chiave)) {
        return c.json({ error: "chiave-sconosciuta" }, 404);
      }
      await firmaRiga(locale, chiave, "bene", null, autoreId);
      return c.json({ ok: true, stato: "bene" });
    },
  )
  .post("/:locale/rivista", async (c) => {
    const locale = c.req.param("locale").toLowerCase();
    if (!CONTENUTI[locale]) return c.json({ error: "not-found" }, 404);
    // ⚠️ Il REGISTRO è il file, non la costante in memoria: chi rilegge in
    // questo processo ha già visto l'elenco a compile time, ma la verità su
    // «è ancora una bozza?» la dice il file che si sta per riscrivere.
    let src: string;
    try {
      src = readFileSync(percorsoFonte(), "utf8");
    } catch {
      return c.json(
        { error: "fonte-non-raggiungibile", dettaglio: percorsoFonte() },
        503,
      );
    }
    const dopo = rimuoviDalRegistro(locale, src);
    if (dopo === null) {
      return c.json({ error: "non-e-una-bozza" }, 409);
    }
    try {
      writeFileSync(percorsoFonte(), dopo, "utf8");
    } catch {
      // ⚠️ Il fallimento si DICHIARA: in sola lettura la lingua resta una
      // bozza, e fingere il contrario aggirerebbe la regola del registro.
      return c.json(
        { error: "sola-lettura", dettaglio: "il registro vive nel repository: la rilettura si chiude dove c'è il codice" },
        503,
      );
    }
    return c.json({ ok: true, locale, uscitaDalleBozze: true });
  });

export default app;
