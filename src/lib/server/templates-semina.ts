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
//    mano dall'editor. Passando una lista esplicita di id, invece, si usano
//    le miniature rese dall'editor vero e versionate nei built-in: anche in
//    quel caso si aggiorna SOLO `thumbnailUrl`, SOLO finché è SVG. Il json
//    della tela (foto comprese) non entra mai nell'UPDATE.
//
// ⚠️ CHI SCRIVE LE MINIATURE BUTTA LA CACHE (26/8). La rotta
// `/api/img/template/[id]` legge attraverso `cachedPublicRead` con TTL di
// un'ora: senza il colpo alla cache, la riparazione scrive nel database e
// /modelli continua a mostrare le schede rotte — misurato oggi: 23 righe
// riparate, 8 rotte a schermo, di cui 3 GIÀ a posto. Chi ripara non può
// distinguere «ho sbagliato io» da «il programma non funziona».
// ─────────────────────────────────────────────────────────────────────────────

const SVG = "data:image/svg+xml%";

// Una riga reale, non appartenente al seed né ai cinque built-in, aveva una
// tela valida ma la miniatura puntava a un file già scomparso. La riparazione
// per id resta chiusa su due impronte versionate: id esatto + URL rotto esatto.
// Un'altra miniatura, anche sullo stesso progetto, non viene sovrascritta.
const MINIATURE_PER_ID_EXTRA = {
  "3b52574b-17b1-4fb5-810e-f994f1ff5652": {
    thumbnailUrl: "/templates/progetto-senza-titolo-3b52574b.jpg",
    thumbnailUrlRotto:
      "/api/files/thumbs/3b52574b-17b1-4fb5-810e-f994f1ff5652/db107d33484e7d23dd63a54f2850c75c31b7b7913452c4dcfaf182f09e9d23f2.jpg",
  },
} as const;

// ── L'UPGRADE FOTO DELLA VOCE 258 (30/8) ────────────────────────────────────
// I cinque template della 233 ricevono UNA foto ciascuno (generata col nostro
// generatore, decisione di Marco del 29/8: opzione 3, tetto 50 generazioni).
// La riga di produzione esiste già e `ON CONFLICT DO NOTHING` — giustamente —
// non la tocca: senza un aggiornamento mirato il catalogo continuerebbe a
// mostrare le tele grigie.
//
// ⚠️ LA GUARDIA È LA FORMA DELLA CONSEGNA, NON UNA SCELTA: il json della riga
// viene aggiornato SOLO se combacia ESATTAMENTE con la tela come la 233 l'ha
// consegnata — impronta SHA-256 del json compatto, calcolata sui file di git
// prima dell'attacco delle foto. Una riga solo rinominata nel pannello va bene
// lo stesso (il nome non sta nel json); una tela toccata a mano NON viene
// sfiorata e finisce in `fotoSaltate`, dove chi rilancia la vede e decide.
const FOTO_258 = {
  // objectId della foto dentro il json nuovo: chi ce l'ha è già a posto
  marker: "obj_foto258-",
  impronte: {
    "d1c0317e-8d03-419b-9970-b2f11b8adae5":
      "37086983aaca3b28d408009bf6e939e2ff9e49ff1bd0f8b7444fba4ace3b41e3",
    "efc84cc3-3063-411c-b9eb-8e1151f8c5dd":
      "29b9b6f15d5f976bfdbc3765449b3f0457360fe84255838fb6cbd16871aef435",
    "18cf1245-12c5-45f1-ba60-898f6691530d":
      "15ab9ccba73800cf89cf9e02ef40ff1d2bda639df93ad21b64625d5b9e4667d1",
    "9bb1bc82-cd7d-46c8-a5a2-6dae607fa5b1":
      "fef4f4ce600d717bb32806d24bb897878cce10b4063aa6538d08df4e87ce4037",
    "505b555e-7481-4618-ad53-1586371aca75":
      "b1e7776041f35d01c63a2253b8914a6e7e045ded3551500183a9631a81201437",
  } as Record<string, string>,
};

/** L'upgrade del json: legge la riga, verifica l'impronta, scrive SOLO se
 * intatta. Il confronto ripassa nella WHERE dell'UPDATE: nessuno può scrivere
 * una riga che nel frattempo sia cambiata. Restituisce l'esito da riferire. */
const aggiornaJsonFoto = async (
  id: string,
  jsonNuovo: string,
): Promise<"aggiornato" | "gia-a-posto" | "divergente"> => {
  if (!jsonNuovo.includes(FOTO_258.marker)) return "gia-a-posto"; // il file non ha (ancora) la foto
  const attuale = rowsOf(
    await db.execute(sql`SELECT "json" FROM "project" WHERE "id" = ${id}`),
  )[0]?.json as string | undefined;
  if (attuale === undefined) return "divergente";
  if (attuale.includes(FOTO_258.marker)) return "gia-a-posto";
  const { createHash } = await import("node:crypto");
  const impronta = createHash("sha256").update(attuale).digest("hex");
  if (impronta !== FOTO_258.impronte[id]) return "divergente";
  const scritto = await db.execute(sql`
    UPDATE "project"
    SET "json" = ${jsonNuovo}
    WHERE "id" = ${id}
      AND "json" = ${attuale}
    RETURNING "id"
  `);
  return rowsOf(scritto).length > 0 ? "aggiornato" : "divergente";
};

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
  // ── VOCE 261: la griglia di mercato entra con lo STESSO meccanismo ──
  // Stesso INSERT, stesso `ON CONFLICT ("id") DO NOTHING`: una riga già
  // presente (rinominata o riservata da Marco) non viene mai riscritta, e
  // rilanciare la semina non duplica niente. Le miniature puntano ai file
  // resi dall'editor (`/templates/griglia/*.jpg`, scripts/renders-griglia-mercato.mjs).
  const { GRIGLIA_MERCATO } = await import("@/lib/griglia-mercato");
  const tutti = [
    ...BUILTIN_TEMPLATES,
    ...GRIGLIA_MERCATO.map((g) => ({
      id: g.id,
      name: g.nome,
      json: g.json,
      width: g.width,
      height: g.height,
      isPro: g.isPro,
      thumbnailUrl: g.thumbnailUrl,
    })),
  ];
  // Lo stesso account ufficiale della galleria (`/api/admin/seed-gallery`).
  await db.execute(sql`
    INSERT INTO "user" ("id", "name", "email", "handle")
    VALUES ('immaginia-official', 'Immaginia', 'gallery@immaginia.com', 'immaginia')
    ON CONFLICT ("id") DO UPDATE SET "name" = 'Immaginia', "handle" = 'immaginia'
  `);
  let inseriti = 0;
  const giaPresenti: string[] = [];
  const miniatureRiparate: Array<{ id: string; name: string }> = [];
  const fotoAggiornate: string[] = [];
  const fotoSaltate: string[] = [];
  for (const t of tutti) {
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
    // ── L'UPGRADE FOTO (voce 258): solo le tele della 233, solo se intatte ──
    const esitoFoto = FOTO_258.impronte[t.id]
      ? await aggiornaJsonFoto(t.id, t.json)
      : null;
    if (esitoFoto === "aggiornato") fotoAggiornate.push(t.id);
    if (esitoFoto === "divergente") fotoSaltate.push(t.id);
  }
  const cacheInvalidata = buttaCacheMiniature();
  return {
    totale: tutti.length,
    inseriti,
    giaPresenti,
    miniatureRiparate,
    fotoAggiornate,
    fotoSaltate,
    cacheInvalidata,
  };
};

export const riparaMiniatureSeed = async (idsEspliciti: string[] = []) => {
  const seed = (await import("@/data/templates-seed.json")).default as Array<{
    name: string;
    width: number;
    height: number;
    thumbnailUrl: string;
  }>;
  let righeAggiornate = 0;
  const aggiornate: Array<{ id: string; name: string }> = [];
  const richiesti = [...new Set(idsEspliciti)];
  const perId = richiesti.length > 0;
  const giaServibili: Array<{ id: string; name: string }> = [];
  const nonTrovate: string[] = [];
  const nonRiconosciuti: string[] = [];
  const guardiaNonCombacia: Array<{ id: string; name: string }> = [];

  for (const t of perId ? [] : seed) {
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

  if (perId) {
    const { BUILTIN_TEMPLATES } = await import(
      "@/features/editor/data/builtin-templates"
    );
    const versionati = new Map<string, { thumbnailUrl: string }>(
      BUILTIN_TEMPLATES.map((t) => [t.id, t]),
    );
    for (const [id, t] of Object.entries(MINIATURE_PER_ID_EXTRA)) {
      versionati.set(id, t);
    }
    for (const id of richiesti) {
      const t = versionati.get(id);
      // Un id arbitrario non può trasformare questa rotta in un editor: si
      // riparano solo righe per cui esiste una miniatura resa e versionata.
      if (
        !t ||
        !t.thumbnailUrl.startsWith("/") ||
        t.thumbnailUrl.startsWith("//")
      ) {
        nonRiconosciuti.push(id);
        continue;
      }
      const extra = MINIATURE_PER_ID_EXTRA[
        id as keyof typeof MINIATURE_PER_ID_EXTRA
      ];
      const guardiaMiniatura = extra
        ? sql`"thumbnailUrl" = ${extra.thumbnailUrlRotto}`
        : sql`"thumbnailUrl" LIKE ${SVG}`;
      const scritto = rowsOf(
        await db.execute(sql`
          UPDATE "project"
          SET "thumbnailUrl" = ${t.thumbnailUrl}
          WHERE "id" = ${id}
            AND "isTemplate" = true
            AND "deletedAt" IS NULL
            AND ${guardiaMiniatura}
          RETURNING "id", "name"
        `),
      ) as Array<{ id: string; name: string }>;
      if (scritto.length > 0) {
        righeAggiornate += scritto.length;
        aggiornate.push(...scritto);
        continue;
      }
      const stato = rowsOf(
        await db.execute(sql`
          SELECT "id", "name", "thumbnailUrl"
          FROM "project"
          WHERE "id" = ${id}
            AND "isTemplate" = true
            AND "deletedAt" IS NULL
        `),
      )[0] as
        | { id: string; name: string; thumbnailUrl: string | null }
        | undefined;
      if (!stato) nonTrovate.push(id);
      else if (
        stato.thumbnailUrl === t.thumbnailUrl ||
        (!extra && !stato.thumbnailUrl?.startsWith(SVG))
      ) {
        giaServibili.push({ id: stato.id, name: stato.name });
      } else {
        guardiaNonCombacia.push({ id: stato.id, name: stato.name });
      }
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
  const idsVersionati = new Set(
    (await import("@/features/editor/data/builtin-templates")).BUILTIN_TEMPLATES.map(
      (t) => t.id,
    ),
  );
  const rimasteConMotivo = rimaste.map((riga) => ({
    ...riga,
    motivo: idsVersionati.has(riga.id)
      ? "richiede-ids-espliciti"
      : "nessuna-corrispondenza-seed-per-nome-e-dimensioni",
  }));
  const miniatureNoteRotte = rowsOf(
    await db.execute(sql`
      SELECT "id", "name"
      FROM "project"
      WHERE "isTemplate" = true
        AND "deletedAt" IS NULL
        AND "thumbnailUrl" IN (
          ${MINIATURE_PER_ID_EXTRA["3b52574b-17b1-4fb5-810e-f994f1ff5652"].thumbnailUrlRotto}
        )
    `),
  ) as Array<{ id: string; name: string }>;
  const cacheInvalidata = buttaCacheMiniature();
  return {
    modalita: perId ? "ids-espliciti" : "seed",
    ...(perId ? { idsRichiesti: richiesti } : {}),
    modelliNelSeed: seed.length,
    righeAggiornate,
    aggiornate,
    ...(perId
      ? { giaServibili, nonTrovate, nonRiconosciuti, guardiaNonCombacia }
      : {}),
    rimaste: rimasteConMotivo,
    miniatureNoteRotte,
    cacheInvalidata,
  };
};
