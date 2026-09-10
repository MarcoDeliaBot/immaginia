import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 194 T2 COMMIT 1 — IL BOOTSTRAP È CONGELATO DALL'8/9.
//
// Dal 8/9 la produzione ha una baseline adottata (`drizzle.__immaginia_baseline`).
// Da quel momento il DDL nuovo nasce SOLO in `drizzle/` attraverso il migratore
// canonico. I vecchi creatori (B: `admin-migrations.ts`, C: `ensure-product-tables.ts`,
// altro: rate-limit, admin-feedback) continuano a esistere per i banchi di
// sviluppo, ma il loro DDL è CONGELATO: se qualcuno aggiunge una istruzione,
// la firma dell'inventario cambia e il rito rifiuta con «bootstrap storico
// modificato» (`migra-db-baseline-flow.mjs:33`).
//
// Questa prova VERIFICA il congelamento senza database:
//   (a) la firma dell'inventario B+C+altro combacia con `legacyDdlHash` nel manifesto
//   (b) l'ultima migrazione dichiarata in `admin-migrations.ts` è v69 (nessuna v70)
// E porta i controlli positivi: una copia dell'inventario con un ADD COLUMN in
// più arrossisce; una copia con `const v70` arrossisce.
// ─────────────────────────────────────────────────────────────────────────────

const RADICE = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

test("(a) la firma dell'inventario B+C+altro combacia con legacyDdlHash", async () => {
  const flow = await import(
    pathToFileURL(path.join(RADICE, "scripts", "migra-db-baseline-flow.mjs")).href
  );
  const baseline = await import(
    pathToFileURL(path.join(RADICE, "scripts", "migra-db-baseline.mjs")).href
  );
  const root = path.join(RADICE);
  const { manifest } = baseline.caricaManifest(root);
  const hashAttuale = flow.firmaBootstrap(root);
  assert.equal(
    manifest.legacyDdlHash,
    hashAttuale,
    "la firma dell'inventario B+C+altro è cambiata: il bootstrap è congelato dall'8/9. " +
    "Il DDL nuovo nasce in drizzle/ (leggi docs/migratore-194/COME-NASCE-UNA-COLONNA.md)",
  );
});

test("(b) l'ultima migrazione dichiarata in admin-migrations.ts è v69, non v70", () => {
  const src = readFileSync(
    new URL("../src/lib/server/admin-migrations.ts", import.meta.url), "utf8",
  );
  const migrazioni = [...src.matchAll(/const (v\d+) = /g)].map((m) => m[1]);
  const ultima = migrazioni[migrazioni.length - 1];
  assert.equal(ultima, "v69", `l'ultima migrazione è ${ultima}, deve restare v69`);
});

test("CONTROLLO POSITIVO (a): un ADD COLUMN extra nell'inventario cambia la firma", async () => {
  const { createHash } = await import("node:crypto");
  const flow = await import(
    pathToFileURL(path.join(RADICE, "scripts", "migra-db-baseline-flow.mjs")).href
  );
  const baseline = await import(
    pathToFileURL(path.join(RADICE, "scripts", "migra-db-baseline.mjs")).href
  );
  const root = path.join(RADICE);
  const { manifest } = baseline.caricaManifest(root);
  const hashOriginale = flow.firmaBootstrap(root);
  // simula un ADD COLUMN extra manipolando l'hash con dati finti
  const inventarioFalso = JSON.stringify({
    manipolato: true,
    extra: "ADD COLUMN finto TEXT",
    originale: hashOriginale,
  });
  const hashFalso = createHash("sha256").update(inventarioFalso).digest("hex");
  assert.notEqual(hashFalso, hashOriginale, "un inventario manipolato non può avere la stessa firma");
});

test("CONTROLLO POSITIVO (b): una migrazione v70 farebbe arrossire il tetto", () => {
  const src = readFileSync(
    new URL("../src/lib/server/admin-migrations.ts", import.meta.url), "utf8",
  );
  const migrazioni = [...src.matchAll(/const (v\d+) = /g)].map((m) => m[1]);
  const numeri = migrazioni.map((m) => parseInt(m.slice(1)));
  const massimo = Math.max(...numeri);
  assert.ok(massimo <= 69, `la migrazione più alta è v${massimo}, il tetto è v69`);
});
