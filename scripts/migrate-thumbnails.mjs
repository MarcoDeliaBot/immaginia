// ─────────────────────────────────────────────────────────────────────────────
// MIGRAZIONE MINIATURE: dal database allo storage S3 (25/7).
//
// Oggi le miniature vivono nel database come data URL base64: funziona, ma
// ogni lettura della Dashboard trascina megabyte da Neon. Quando lo storage
// (SeaweedFS sul VPS) sarà attivo, questo script le sposta.
//
// Regole che rendono questo script sicuro da eseguire su dati veri:
//
// 1. **Nulla si cancella.** La riga viene aggiornata solo dopo che l'oggetto è
//    stato scritto E RILETTO dallo storage. Se il caricamento fallisce, il
//    base64 resta dov'è: si può rilanciare senza aver perso niente.
// 2. **Prova a vuoto per difetto.** Senza `--apply` non scrive nulla: mostra
//    che cosa farebbe. Uno script che parte a scrivere è uno script che prima
//    o poi scrive la cosa sbagliata.
// 3. **Riprendibile.** Elabora solo le righe ancora in base64, quindi
//    interromperlo e rilanciarlo riprende da dove era.
// 4. **A lotti, con pausa.** Non satura né il database né lo storage.
//
// Uso:
//   node scripts/migrate-thumbnails.mjs                 → prova a vuoto
//   node scripts/migrate-thumbnails.mjs --apply         → esegue
//   node scripts/migrate-thumbnails.mjs --apply --limit=50
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const LIMIT = Number(
  args.find((a) => a.startsWith("--limit="))?.split("=")[1] ?? 200,
);
const BATCH = 20;

const { db } = await import("../src/db/drizzle.ts");
const { getStorage, isStorageConfigured } = await import("../src/lib/storage/index.ts");

const bytesOf = (dataUrl) => {
  const comma = dataUrl.indexOf(",");
  if (comma < 0) return null;
  const meta = dataUrl.slice(0, comma);
  const base64 = dataUrl.slice(comma + 1);
  const type = meta.match(/^data:([^;]+)/)?.[1] ?? "image/jpeg";
  try {
    return { buffer: Buffer.from(base64, "base64"), type };
  } catch {
    return null;
  }
};

console.log(`\n▶ Migrazione miniature — ${APPLY ? "ESECUZIONE" : "prova a vuoto"}\n`);

if (!isStorageConfigured()) {
  console.error(
    "✗ Storage non configurato: servono STORAGE_ENDPOINT, STORAGE_BUCKET,\n" +
      "  STORAGE_ACCESS_KEY e STORAGE_SECRET_KEY. Al cutover saranno quelli di\n" +
      "  SeaweedFS sul VPS — le stesse variabili, un endpoint diverso.",
  );
  process.exit(1);
}

const storage = getStorage();

// Solo le righe ancora in base64: rende lo script riprendibile.
const result = await db.execute(sql`
  SELECT "id", "thumbnailUrl", length("thumbnailUrl") AS "bytes"
  FROM "project"
  WHERE "thumbnailUrl" LIKE 'data:%'
    AND "deletedAt" IS NULL
  ORDER BY length("thumbnailUrl") DESC
  LIMIT ${LIMIT}
`);
const rows = result.rows ?? result ?? [];

if (!rows.length) {
  console.log("✓ nessuna miniatura da migrare: sono già tutte nello storage");
  process.exit(0);
}

const totalBytes = rows.reduce((sum, row) => sum + Number(row.bytes ?? 0), 0);
console.log(
  `· ${rows.length} miniature da spostare · ${(totalBytes / 1024 / 1024).toFixed(1)} MB tolti al database`,
);

if (!APPLY) {
  console.log("\n· prova a vuoto: nessuna scrittura. Rilancia con --apply.");
  for (const row of rows.slice(0, 5)) {
    console.log(`  · ${row.id} — ${(Number(row.bytes) / 1024).toFixed(0)} kB`);
  }
  if (rows.length > 5) console.log(`  · … e altre ${rows.length - 5}`);
  process.exit(0);
}

let moved = 0;
let failed = 0;

for (let index = 0; index < rows.length; index += BATCH) {
  const batch = rows.slice(index, index + BATCH);
  for (const row of batch) {
    const decoded = bytesOf(String(row.thumbnailUrl));
    if (!decoded) {
      console.log(`  ✗ ${row.id}: data URL illeggibile, lasciata com'è`);
      failed += 1;
      continue;
    }
    const key = `thumbnails/${row.id}.jpg`;
    try {
      await storage.put(key, decoded.buffer, decoded.type);
      // Rilettura PRIMA di toccare il database: senza questa verifica una
      // scrittura solo apparentemente riuscita cancellerebbe l'originale.
      const readBack = await storage.get(key);
      if (!readBack) throw new Error("oggetto non rileggibile dopo la scrittura");

      await db.execute(sql`
        UPDATE "project" SET "thumbnailUrl" = ${storage.publicUrl(key)}
        WHERE "id" = ${row.id}
      `);
      moved += 1;
    } catch (error) {
      console.log(`  ✗ ${row.id}: ${error?.message ?? error} — base64 conservato`);
      failed += 1;
    }
  }
  console.log(`  · ${Math.min(index + BATCH, rows.length)}/${rows.length}`);
  await new Promise((resolve) => setTimeout(resolve, 250));
}

console.log(`\n✓ spostate: ${moved}${failed ? ` · non riuscite: ${failed}` : ""}`);
if (failed) {
  console.log(
    "  Le non riuscite hanno ancora il base64 nel database: rilancia lo script.",
  );
}
process.exit(failed && !moved ? 1 : 0);
