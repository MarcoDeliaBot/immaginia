import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { invalidaMiniatureTemplate } from "@/lib/server/miniatura-cache";
import { rowsOf } from "@/lib/server/sql-rows";

// ─────────────────────────────────────────────────────────────────────────────
// LA SEMINA DEI TEMPLATE NEL DATABASE (voci 191 e 192, 26/8) — il lavoro sui
// DATI, fuori dalle rotte: `templates.ts` si tiene il controllo d'accesso,
// che è l'unica cosa che una rotta deve sapere (stesso confine di
// `admin-templates.ts`).
//
// Due operazioni, entrambe IDEMPOTENTI e rilanciabili:
//
// 1. `seminaBuiltins` (voce 192): porta i built-in del file
//    `builtin-templates.ts` dentro la tabella `project`, con GLI STESSI id
//    (`builtin-mega-sale`, …) e le miniature `/templates/*.png` che già
//    funzionano. `ON CONFLICT DO NOTHING`, non UPDATE: una riga già presente
//    può essere stata rinominata o riservata da Marco nel pannello, e una
//    semina rilanciata NON deve disfare il suo lavoro.
//
// 2. `riparaMiniatureSeed` (voce 191): le righe del database nate dal seed
//    hanno miniature `data:image/svg+xml,…`, che le rotte di lettura
//    rifiutano apposta (mai SVG dal nostro dominio → rettangolo rotto in
//    /modelli, 28 schede misurate il 20/8 e il 26/8). Qui ogni riga il cui
//    nome+dimensioni combaciano con un template del seed E la cui miniatura è
//    ancora SVG viene puntata sul JPEG vero versionato nel repo
//    (`public/templates/seed/`, resi nell'editor vero da
//    `scripts/renders-seed.mjs`). La condizione sull'SVG fa da guardia
//    doppia: una miniatura già buona non viene MAI toccata, e il rilancio è
//    innocuo.
//
//    ⚠️ `updatedAt` resta com'è, di proposito: l'ordinamento del catalogo e le
//    date della sitemap discendono da lì, e una riparazione di miniatura non è
//    una modifica del modello. In coda si riportano le righe SVG RIMASTE
//    (misurate sul vivo: 5, nate direttamente nel database — da questa
//    macchina il loro contenuto non si vede): id e nome, mai il contenuto,
//    così chi lancia il comando sa esattamente che cosa resta da rifare a
//    mano dall'editor.
//
// ⚠️ CHI SCRIVE LE MINIATURE BUTTA LA CACHE (26/8). La rotta
// `/api/img/template/[id]` legge attraverso `cachedPublicRead` con TTL di
// un'ora: senza il colpo alla cache, la riparazione scrive nel database e
// /modelli continua a mostrare le schede rotte — misurato oggi: 23 righe
// riparate, 8 rotte a schermo, di cui 3 GIÀ a posto. Chi ripara non può
// distinguere «ho sbagliato io» da «il programma non funziona».
// ─────────────────────────────────────────────────────────────────────────────

const SVG = "data:image/svg+xml%";

// Sta in una funzione perché la regola è una e le operazioni sono due — e
// perché il try ha una ragione che non si deve perdere: `revalidateTag` fuori
// da una richiesta Next lancia («Invariant: static generation store missing»,
// misurato il 15/8 — la storia intera sta in `page-content-core.ts`). Il
// guasto dell'invalidazione NON nega mai una scrittura confermata: si dice
// nell'esito (`cacheInvalidata: false`) e nel log, e basta.
const buttaCacheMiniature = () => {
  try {
    invalidaMiniatureTemplate();
    return true;
  } catch (errore) {
    console.error(
      "[templates-semina] scritto, ma la cache delle miniature non si è " +
        "invalidata: /modelli resta indietro fino alla scadenza (un'ora)",
      errore,
    );
    return false;
  }
};

export const seminaBuiltins = async () => {
  const { BUILTIN_TEMPLATES } = await import(
    "@/features/editor/data/builtin-templates"
  );
  // Lo stesso account ufficiale della galleria (`/api/admin/seed-gallery`).
  await db.execute(sql`
    INSERT INTO "user" ("id", "name", "email", "handle")
    VALUES ('immaginia-official', 'Immaginia', 'gallery@immaginia.com', 'immaginia')
    ON CONFLICT ("id") DO UPDATE SET "name" = 'Immaginia', "handle" = 'immaginia'
  `);
  let inseriti = 0;
  const giaPresenti: string[] = [];
  const miniatureRiparate: Array<{ id: string; name: string }> = [];
  for (const t of BUILTIN_TEMPLATES) {
    const r = await db.execute(sql`
      INSERT INTO "project"
        ("id", "name", "userId", "json", "width", "height",
         "thumbnailUrl", "isTemplate", "isPro", "createdAt", "updatedAt")
      VALUES
        (${t.id}, ${t.name}, 'immaginia-official', ${t.json}, ${t.width},
         ${t.height}, ${t.thumbnailUrl}, true, ${t.isPro}, now(), now())
      ON CONFLICT ("id") DO NOTHING
      RETURNING "id"
    `);
    if (rowsOf(r).length > 0) {
      inseriti++;
      continue;
    }
    giaPresenti.push(t.id);
    // ── LA RIGA GIÀ PRESENTE CON LA MINIATURA SVG SI RIPARA QUI (voce 233) ──
    // I cinque modelli nati nel database entrano nel file con GLI STESSI id di
    // produzione: la semina li trova «già presenti», e il DO NOTHING — giusto
    // per nomi e riserve di Marco — li lascerebbe per sempre con la miniatura
    // SVG del vecchio seed, cioè col buco su /modelli (la rotta immagine
    // rifiuta gli SVG apposta). Stessa guardia doppia di riparaMiniatureSeed:
    // si tocca SOLO la miniatura, e SOLO se è ancora SVG — un nome cambiato
    // dal pannello o una miniatura già vera non si sfiorano, e il rilancio è
    // innocuo. `updatedAt` resta com'è, per la ragione detta sopra.
    const rip = await db.execute(sql`
      UPDATE "project"
      SET "thumbnailUrl" = ${t.thumbnailUrl}
      WHERE "id" = ${t.id}
        AND "thumbnailUrl" LIKE ${SVG}
      RETURNING "id", "name"
    `);
    for (const riga of rowsOf(rip) as Array<{ id: string; name: string }>) {
      miniatureRiparate.push(riga);
    }
  }
  const cacheInvalidata = buttaCacheMiniature();
  return {
    totale: BUILTIN_TEMPLATES.length,
    inseriti,
    giaPresenti,
    miniatureRiparate,
    cacheInvalidata,
  };
};

export const riparaMiniatureSeed = async () => {
  const seed = (await import("@/data/templates-seed.json")).default as Array<{
    name: string;
    width: number;
    height: number;
    thumbnailUrl: string;
  }>;
  let righeAggiornate = 0;
  const aggiornate: Array<{ id: string; name: string }> = [];
  for (const t of seed) {
    // Se qualcuno riportasse il file ai vecchi SVG, questa rotta NON deve
    // scrivere un data-URI nel database: solo percorsi nostri.
    if (!t.thumbnailUrl.startsWith("/") || t.thumbnailUrl.startsWith("//")) {
      continue;
    }
    const r = await db.execute(sql`
      UPDATE "project"
      SET "thumbnailUrl" = ${t.thumbnailUrl}
      WHERE "isTemplate" = true
        AND "deletedAt" IS NULL
        AND "name" = ${t.name}
        AND "width" = ${t.width}
        AND "height" = ${t.height}
        AND "thumbnailUrl" LIKE ${SVG}
      RETURNING "id", "name"
    `);
    for (const riga of rowsOf(r) as Array<{ id: string; name: string }>) {
      righeAggiornate++;
      aggiornate.push({ id: riga.id, name: riga.name });
    }
  }
  const rimaste = rowsOf(
    await db.execute(sql`
      SELECT "id", "name", "width", "height"
      FROM "project"
      WHERE "isTemplate" = true
        AND "deletedAt" IS NULL
        AND "thumbnailUrl" LIKE ${SVG}
    `),
  ) as Array<{ id: string; name: string; width: number; height: number }>;
  const cacheInvalidata = buttaCacheMiniature();
  return {
    modelliNelSeed: seed.length,
    righeAggiornate,
    aggiornate,
    rimaste,
    cacheInvalidata,
  };
};
