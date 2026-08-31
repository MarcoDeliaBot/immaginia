import assert from "node:assert/strict";
import test from "node:test";

import { csvAnalisi } from "@/lib/server/short-link";

// ═══════════════════════════════════════════════════════════════════════════
// VOCE 270 — il CSV dell'analisi condivisioni porta URL COMPLETI. Marco lo
// incolla nei report: un percorso nudo lì è una riga da ricostruire a mano.
// ═══════════════════════════════════════════════════════════════════════════

test("il CSV porta link e destinazione assoluti", () => {
  const csv = csvAnalisi(
    [
      {
        code: "dvUuMRhr",
        target: "/d/123e4567-e89b-12d3-a456-426614174000",
        clicks: 12,
        uniche: 7,
        createdAt: "2026-08-30 10:00:00+00",
      },
    ],
    "https://www.immaginia.com",
  );
  const righe = csv.split("\n");
  assert.equal(righe[0], "codice,link,destinazione,clic,visite_uniche,creato");
  assert.equal(
    righe[1],
    "dvUuMRhr,https://www.immaginia.com/s/dvUuMRhr,https://www.immaginia.com/d/123e4567-e89b-12d3-a456-426614174000,12,7,2026-08-30 10:00:00+00",
  );
});

test("un link verso la revisione è assoluto allo stesso modo", () => {
  const csv = csvAnalisi(
    [{ code: "p9I0vYEs", target: "/review/p9I0vYEs-token-lungo", clicks: 0, uniche: 0, createdAt: "x" }],
    "https://www.immaginia.com",
  );
  assert.ok(
    csv.includes("https://www.immaginia.com/review/p9I0vYEs-token-lungo"),
    "la destinazione /review esce assoluta",
  );
});

test("più righe, stessa origine: niente righe di percorso nudo", () => {
  const csv = csvAnalisi(
    [
      { code: "aaa", target: "/d/1", clicks: 1, uniche: 1, createdAt: "a" },
      { code: "bbb", target: "/gallery/2", clicks: 2, uniche: 2, createdAt: "b" },
    ],
    "https://immaginia.vercel.app",
  );
  const corpo = csv.split("\n").slice(1);
  assert.equal(corpo.length, 2);
  for (const riga of corpo) {
    const [codice, link, destinazione] = riga.split(",");
    assert.ok(link.startsWith("https://immaginia.vercel.app/s/"), `il link di ${codice} non è assoluto: ${link}`);
    assert.ok(destinazione.startsWith("https://immaginia.vercel.app/"), `la destinazione di ${codice} non è assoluta: ${destinazione}`);
  }
});
