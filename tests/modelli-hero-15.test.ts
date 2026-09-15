import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

import { MODELLI_HERO } from "../src/features/editor/utils/modelli-hero";
import { verificaLayout } from "../src/features/editor/utils/generatore-layout";
import { BUILTIN_TEMPLATES } from "../src/features/editor/data/builtin-templates";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 15, TRANCHE 1 — I SEI MODELLI HERO.
//
// La lettera: «sei, non sessanta», testo modificabile e livelli separati,
// cancello di resa per ognuno, niente immagini o font senza licenza.
// Il cancello qui NON si fida del verdetto conservato: lo RIGIRA sugli
// oggetti prodotti, indipendente.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));
const RADICE = join(QUI, "..");

describe("15: sei modelli hero, tutti passati dal cancello", () => {
  it("sono SEI, e ognuno RIPASSA il cancello di resa sugli oggetti veri", () => {
    assert.equal(MODELLI_HERO.length, 6);
    for (const m of MODELLI_HERO) {
      const tela = JSON.parse(m.json);
      assert.ok(m.cancello.passa, `${m.id}: il cancello in costruzione passa`);
      const rigirato = verificaLayout(
        tela.objects,
        m.width,
        m.height,
        (tela.objects.find((o: { name?: string }) => o.name === "fondo")?.fill ?? "#ffffff") as string,
      );
      assert.deepEqual(rigirato, { passa: true, violazioni: [] }, `${m.id}: il cancello rigirato`);
    }
  });

  it("ogni modello ha testo modificabile (textbox veri) e livelli separati", () => {
    for (const m of MODELLI_HERO) {
      const tela = JSON.parse(m.json) as { objects: Array<{ type: string; text?: string; fontSize?: number }> };
      const testi = tela.objects.filter((o) => o.type === "textbox");
      assert.ok(testi.length >= 3, `${m.id}: almeno tre testi`);
      for (const t of testi) {
        assert.ok(typeof t.text === "string" && t.text.length > 0, `${m.id}: il textbox ha testo`);
        assert.ok((t.fontSize ?? 0) >= 18, `${m.id}: il testo si legge`);
      }
      // livelli separati: oggetti individuali, nessun raster né gruppo unico
      assert.ok(tela.objects.length >= 4, `${m.id}: più pezzi, non un'appiattita`);
      assert.ok(!tela.objects.some((o) => o.type === "image" || o.type === "group"), `${m.id}: niente raster, niente gruppi appiattiti`);
    }
  });

  it("ARRESTO rispettato: nessuna immagine, nessun font esterno nel file", () => {
    for (const m of MODELLI_HERO) {
      const tela = JSON.parse(m.json) as { objects: Array<{ type: string; fontFamily?: string }> };
      assert.ok(!tela.objects.some((o) => o.type === "image"), `${m.id}: zero immagini`);
      for (const o of tela.objects) {
        const famiglia = String(o.fontFamily ?? "");
        assert.ok(!famiglia || /^(sans-serif|serif|monospace|)$/.test(famiglia) || famiglia.startsWith("var("), `${m.id}: nessun font di terzi (${famiglia})`);
      }
    }
  });

  it("le miniature sono SVG generato, non asset da licenziare", () => {
    for (const m of MODELLI_HERO) {
      assert.ok(m.thumbnailUrl.startsWith("data:image/svg+xml;utf8,"), `${m.id}: miniatura SVG data-URI`);
    }
  });

  it("il catalogo li monta: sei voci nuove accanto ai tre hero statici", () => {
    const nelCatalogo = BUILTIN_TEMPLATES.filter((t) => t.id.startsWith("builtin-hero-modello-"));
    assert.equal(nelCatalogo.length, 6);
    const sorgente = readFileSync(join(RADICE, "src/features/editor/data/builtin-templates.ts"), "utf8");
    assert.match(sorgente, /MODELLI_HERO\.map/);
    for (const t of nelCatalogo) {
      assert.equal(t.isPro, false, `${t.id}: gratis`);
      assert.equal(t.width, 1920);
      assert.equal(t.height, 1080);
    }
  });
});
