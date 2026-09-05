import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";

import {
  PLANNER_FONT_ASSETS,
  PLANNER_FONT_LICENSE_URL,
} from "../src/features/planner/planner-font-manifest";

// ─────────────────────────────────────────────────────────────────────────────
// LEGARE IL MANIFEST DEI FONT AI FILE VERI SU DISCO (voce 121/175).
//
// Il manifest incorporato dichiara per ogni font Noto: file, byte esatti e
// SHA-256. Il loader server (`planner-font-loader.ts`) riverifica bytes+hash
// SOLO al momento dell'export, e la prova PDF (`planner-font-pdf.test.ts`)
// legge i file da `public/` senza mai confrontarli col manifest: se un TTF
// venisse sostituito o troncato senza aggiornare il manifest, nessuno se ne
// accorgerebbe finché un export reale non cade sul server.
//
// La prova: per OGNI font del manifest il file in `public/planner-fonts/`
// esiste, pesa ESATTAMENTE `asset.bytes` e ha lo SHA-256 dichiarato — e la
// licenza OFL-1.1 che accompagna i font è presente al percorso pubblicato.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));
const rootPubblico = join(QUI, "..", "public");

const leggiAsset = async (file: string) =>
  readFile(join(rootPubblico, "planner-fonts", file));

describe("manifest font e disco raccontano la stessa storia (175)", () => {
  test("ogni font del manifest esiste su disco con byte e SHA-256 esatti", async () => {
    assert.equal(Object.keys(PLANNER_FONT_ASSETS).length, 7);
    for (const asset of Object.values(PLANNER_FONT_ASSETS)) {
      const dati = await leggiAsset(asset.file);
      assert.equal(
        dati.byteLength,
        asset.bytes,
        `${asset.file}: su disco pesa ${dati.byteLength} byte, il manifest dichiara ${asset.bytes}`,
      );
      const digest = createHash("sha256").update(dati).digest("hex");
      assert.equal(
        digest,
        asset.sha256,
        `${asset.file}: SHA-256 su disco non coincide con quello del manifest`,
      );
    }
  });

  test("url e licenza puntano ai file realmente pubblicati", async () => {
    for (const asset of Object.values(PLANNER_FONT_ASSETS)) {
      assert.equal(asset.url, `/planner-fonts/${asset.file}`);
    }
    assert.equal(PLANNER_FONT_LICENSE_URL, "/planner-fonts/OFL-1.1.txt");
    await assert.doesNotReject(
      () => readFile(join(rootPubblico, "planner-fonts", "OFL-1.1.txt")),
      "la licenza OFL-1.1 deve essere pubblicata insieme ai font",
    );
  });
});
