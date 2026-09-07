import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

import imagesApp from "@/app/api/[[...route]]/images";
import { schedeMedia } from "../src/features/editor/components/image-sidebar";

// ─────────────────────────────────────────────────────────────────────────────
// LA SCHEDA VIDEO TORNA, ACCESA DAL SERVER (163).
//
// La rotta `/videos/abilitato` risponde SOLO col booleano di `pexelsEnabled()`:
// niente chiavi esposte, niente chiamate a Pexels (0.8) — il valore segue la
// variabile d'ambiente che la prova accende e spegne.
// Il pannello decide le schede con `schedeMedia(videoAbilitato)`: false →
// Foto e Musica; true → Video al centro, come vuole la voce 252.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));

describe("scheda video (163): la rotta che accende dal server", () => {
  test("chiave assente → abilitato: false, senza toccare la rete", async () => {
    delete process.env.PEXELS_API_KEY;
    const res = await imagesApp.request("/videos/abilitato");
    assert.equal(res.status, 200);
    const corpo = (await res.json()) as { data?: { abilitato?: boolean } };
    assert.equal(corpo.data?.abilitato, false, "senza chiave il server dice false");
  });

  test("chiave presente → abilitato: true", async () => {
    process.env.PEXELS_API_KEY = "chiave-finta-163";
    try {
      const res = await imagesApp.request("/videos/abilitato");
      assert.equal(res.status, 200);
      const corpo = (await res.json()) as { data?: { abilitato?: boolean } };
      assert.equal(corpo.data?.abilitato, true, "con la chiave il server dice true");
    } finally {
      delete process.env.PEXELS_API_KEY;
    }
  });
});

describe("scheda video (163): le schede del pannello", () => {
  test("senza video: due schede — foto e musica", () => {
    const schede = schedeMedia(false).map(([chiave]) => chiave);
    assert.deepEqual(schede, ["foto", "musica"]);
  });

  test("con video: tre schede, e la Video sta in mezzo", () => {
    const schede = schedeMedia(true).map(([chiave]) => chiave);
    assert.deepEqual(schede, ["foto", "video", "musica"]);
    assert.equal(schede.indexOf("video"), 1, "la video non è al centro");
  });
});

describe("scheda video (163): il pannello legge il server, non una costante", () => {
  const SIDEBAR = readFileSync(
    join(QUI, "..", "src", "features", "editor", "components", "image-sidebar.tsx"),
    "utf8",
  );


  test("la costante spenta non c'è più; c'è la lettura del server", () => {
    assert.ok(!SIDEBAR.includes("SCHEDA_VIDEO_ATTIVA"), "la costante spenta è ancora lì");
    assert.ok(
      SIDEBAR.includes('fetch("/api/images/videos/abilitato")'),
      "il pannello non legge /videos/abilitato",
    );
    assert.ok(
      SIDEBAR.includes("ACCESA DAL SERVER"),
      "manca il commento corretto (il vecchio diceva che la rotta non c'è)",
    );
  });
});
