import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

import { BUILTIN_TEMPLATES } from "../src/features/editor/data/builtin-templates";
import { CATALOGO_141B } from "../src/features/editor/data/catalogo-141b";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 141-B (lettera 413) — IL CATALOGO ARRIVA AGLI NUMERI.
//
// La voce chiede almeno 200 template modificabili. La lettera impone tre
// controlli: count ≥ 200, nessuno vuoto, nessun doppione. Il cancello di resa
// di ogni modello nuovo è già girato in costruzione (catalogo-141b.ts); qui
// si verifica il catalogo ASSEMBLATO, come lo vede chi apre il pannello.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));
const RADICE = join(QUI, "..");

describe("141-B: il catalogo incorporato arriva ai numeri", () => {
  it("il catalogo assemblato ha almeno 200 template modificabili", () => {
    assert.ok(BUILTIN_TEMPLATES.length >= 200, `catalogo: ${BUILTIN_TEMPLATES.length}`);
    assert.equal(BUILTIN_TEMPLATES.length, 54 + CATALOGO_141B.length, "54 di oggi + 160 della combinazione");
  });

  it("nessun template vuoto: json leggibile, oggetti presenti, testo modificabile", () => {
    for (const t of BUILTIN_TEMPLATES) {
      assert.ok(t.json.length > 2, `${t.id}: json vuoto`);
      const doc = JSON.parse(t.json) as { objects: Array<{ type: string; text?: string }> };
      assert.ok(Array.isArray(doc.objects) && doc.objects.length > 0, `${t.id}: nessun oggetto`);
      const haContenuto = doc.objects.some(
        (o) => (o.type === "rect" || o.type === "textbox" || o.type === "image" || o.type === "path") && (o.type !== "textbox" || (typeof o.text === "string" && o.text.length > 0)),
      );
      assert.ok(haContenuto, `${t.id}: oggetto senza contenuto`);
    }
  });

  it("nessun doppione: json e id tutti diversi fra loro", () => {
    const jsons = BUILTIN_TEMPLATES.map((t) => t.json);
    assert.equal(jsons.length, new Set(jsons).size, "due template con lo stesso contenuto e nomi diversi");
    const ids = BUILTIN_TEMPLATES.map((t) => t.id);
    assert.equal(ids.length, new Set(ids).size, "id duplicati nel catalogo");
  });

  it("i nuovi portano testo modificabile e nessuna immagine binaria", () => {
    for (const m of CATALOGO_141B) {
      const doc = JSON.parse(m.json) as { objects: Array<{ type: string; text?: string; src?: string }> };
      const testi = doc.objects.filter((o) => o.type === "textbox");
      assert.ok(testi.length >= 2 && testi.every((o) => typeof o.text === "string" && o.text.length > 0), `${m.id}: testo modificabile mancante`);
      assert.ok(!doc.objects.some((o) => o.type === "image" || typeof o.src === "string"), `${m.id}: immagini vietate (ARRESTO licenze)`);
      assert.ok(m.thumbnailUrl.startsWith("data:image/svg+xml;utf8,"), `${m.id}: miniatura non è asset nuovo`);
    }
  });

  it("il file sorgente resta leggibile: la tabella dei contenuti è dati, non blocchi copiati", () => {
    const sorgente = readFileSync(join(RADICE, "src/features/editor/data/catalogo-141b.ts"), "utf8");
    const ricette = (sorgente.match(/\{ slug: "/g) ?? []).length;
    assert.equal(ricette, 40, "quaranta ricette, una per contenuto");
    assert.match(sorgente, /CONTENUTI\.flatMap/);
    // e non è cresciuto a blocchi di json copiati: niente oggetti fabric scritti a mano nel sorgente
    assert.ok(!/"version": "5\.3\.0"/.test(sorgente), "il sorgente non deve contenere json di tela scritto a mano");
  });
});
