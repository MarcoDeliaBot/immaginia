// ─────────────────────────────────────────────────────────────────────────────
// I TRE HERO DELLA VOCE 15, PROVATI NELLE PROMESSE DELLA VOCE.
//
// «Completamente modificabile» vuol dire LIVELLI VERI: un modello che è
// un'immagine sola è un placeholder col vestito buono. Qui si verifica che
// ogni hero sia fatto di oggetti distinti e che le miniature esistano davvero
// su disco — perché la miniatura è un ritaglio del render vero, e un file
// mancante sarebbe la bugia silenziosa di un gradiente finto.
// Il rendering vero è provato da scripts/renders-hero.mjs nell'editor vero.
// ─────────────────────────────────────────────────────────────────────────────
import { existsSync } from "node:fs";
import { join } from "node:path";

import assert from "node:assert/strict";
import test from "node:test";

import { BUILTIN_TEMPLATES } from "@/features/editor/data/builtin-templates";

const HERO = ["builtin-hero-lancio", "builtin-hero-conferenza", "builtin-hero-studio"];

test("i tre hero ci sono tutti, con il loro nome leggibile", () => {
  for (const id of HERO) {
    const t = BUILTIN_TEMPLATES.find((x) => x.id === id);
    assert.ok(t, `manca ${id}`);
    assert.match(t!.name, /Hero .+ — web/);
    assert.equal(t!.isPro, false);
    assert.equal(t!.width, 1920);
    assert.equal(t!.height, 1080);
  }
});

test("ogni hero è fatto di livelli veri, non di un'immagine sola", () => {
  for (const id of HERO) {
    const t = BUILTIN_TEMPLATES.find((x) => x.id === id)!;
    const json = JSON.parse(t.json) as {
      objects: Array<{ type: string; name?: string }>;
    };
    const vivi = json.objects.filter((o) => o.name !== "clip");
    const testi = vivi.filter((o) => o.type === "textbox");
    assert.ok(vivi.length >= 8, `${id}: ${vivi.length} oggetti, troppi pochi per dire «a livelli»`);
    assert.ok(testi.length >= 4, `${id}: ${testi.length} testi, manca la gerarchia tipografica`);
  }
});

test("le miniature esistono su disco: sono render veri, non promesse", () => {
  for (const id of HERO) {
    const t = BUILTIN_TEMPLATES.find((x) => x.id === id)!;
    const percorsoPublic = join(process.cwd(), "public", t.thumbnailUrl.replace(/^\//, ""));
    assert.ok(
      existsSync(percorsoPublic),
      `miniatura assente: ${t.thumbnailUrl} — un card senza immagine è un gradiente finto`,
    );
  }
});

test("gli id restano unici in tutto il catalogo", () => {
  const ids = BUILTIN_TEMPLATES.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length);
});
