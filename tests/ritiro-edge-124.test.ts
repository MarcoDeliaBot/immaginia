import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// IL PURGE DELL'EDGE AL RITIRO (incarico 124, reperto CC-1)
//
// `og-image` dichiara `s-maxage=2592000` + `CDN-Cache-Control`: la copia della
// CDN di Vercel ha vita propria. I due `revalidateTag` dell'invalidazione
// centrale svuotano la CACHE DEI DATI, non l'edge: un progetto ritirato
// restava servito a chi aveva l'URL fino a TRENTA GIORNI.
//
// ── PERCHÉ STRUTTURALE E NON A COMPORTAMENTO ──
// `invalidaAnteprimeDesign` chiama `next/cache`, che fuori da una richiesta
// Next lancia («static generation store missing», la lezione citata nel file
// stesso); e i mock di modulo vivono nei `.mock-test.ts`, agganciati a una
// chiave npm loro — `package.json` è fuori territorio da questa lettera. Quindi
// la prova inchioda la STRUTTURA della cura (il purge dei due percorsi, con
// l'id dentro, accanto ai due tag) e la CATENA che la alimenta (il ritiro passa
// gli id, letti PRIMA della DELETE): indebolita la cura, la prova arrossisce
// col nome di ciò che manca. Il comportamento dell'edge (header HIT/MISS prima
// e dopo il ritiro) non è misurabile da qui: il rito di staging serve il
// checkout condiviso col database reale e pubblicare pretende un account —
// arresto 2 della lettera, dichiarato in ricevuta.
// ─────────────────────────────────────────────────────────────────────────────

const RADICE = join(dirname(fileURLToPath(import.meta.url)), "..");
const leggi = (rel: string) => readFileSync(join(RADICE, rel), "utf8").replace(/\r\n/g, "\n");

test("l'invalidazione centrale fa il purge dei percorsi dell'edge, con l'id", () => {
  const sorgente = leggi("src/lib/server/anteprima-design-cache.ts");
  assert.ok(
    sorgente.includes("revalidatePath(`/d/${id}/og-image`)"),
    "manca il purge del percorso della miniatura (/d/<id>/og-image): l'edge continua a servire il ritirato",
  );
  assert.ok(
    sorgente.includes("revalidatePath(`/d/${id}`)"),
    "manca il purge della pagina del design (/d/<id>)",
  );
  // I due tag restano: la cache dei dati continua a essere svuotata.
  assert.ok(
    sorgente.includes("revalidateTag(TAG_META_DESIGN)") &&
      sorgente.includes("revalidateTag(TAG_OG_DESIGN)"),
    "i due revalidateTag non devono sparire",
  );
});

test("il ritiro legge gli snapshot PRIMA della DELETE e li passa al purge", () => {
  const sorgente = leggi("src/lib/server/ritiro-pubblicazione.ts");
  const lettura = sorgente.indexOf('SELECT "id" FROM "public_design"');
  const cancellazione = sorgente.indexOf('DELETE FROM "public_design"');
  assert.ok(lettura >= 0, "manca la lettura degli id ritirati");
  assert.ok(
    cancellazione > lettura,
    "la DELETE precede la lettura degli id: il purge non saprebbe quali percorsi togliere",
  );
  assert.ok(
    sorgente.includes("invalidaAnteprimeDesign(pubblicati)"),
    "gli id letti non arrivano all'invalidazione",
  );
});
