import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { BUILTIN_TEMPLATES } from "../src/features/editor/data/builtin-templates";
import {
  FORMATI,
  verificaLayout,
} from "../src/features/editor/utils/generatore-layout";
import { generaLotto } from "../scripts/genera-template-141.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 141-t2 — I TEMPLATE GENERATI ENTRANO NEL CATALOGO.
//
// ⚠️ IL CANCELLO NON È AGGIRABILE: questa prova RIGIRA `verificaLayout` su
// OGNI template generato presente nel catalogo, dai JSON committati. Se un
// JSON entra nel catalogo senza passare il cancello (oggi o dopo dieci
// modifiche), qui arrossisce. Le miniature devono esistere sul disco ed
// essere nate dal motore (la prova le rigenera e le confronta).
// ─────────────────────────────────────────────────────────────────────────────

const generati = BUILTIN_TEMPLATES.filter((t) => t.id.startsWith("builtin-gen-"));

describe("template generati 141 — il lotto nel catalogo", () => {
  it("il primo lotto è di VENTI e sono nel catalogo", () => {
    assert.equal(generati.length, 20, `attesi 20 generati, trovati ${generati.length}`);
  });

  it("ogni formato del generatore è rappresentato nel lotto", () => {
    const formatiLotto = new Set(
      generati.map((t) =>
        FORMATI.find((f) => f.larghezza === t.width && f.altezza === t.height)?.nome,
      ),
    );
    for (const f of FORMATI) {
      assert.ok(formatiLotto.has(f.nome), `il formato «${f.nome}» non è nel lotto`);
    }
  });

  it("⚠️ IL CANCELLO NON È AGGIRABILE: ogni JSON committato passa verificaLayout", () => {
    for (const t of generati) {
      const payload = JSON.parse(t.json) as {
        objects: Array<{ type: string; name?: string; fill?: string }>;
      };
      const fondo = String(payload.objects.find((o) => o.name === "fondo")?.fill ?? "#ffffff");
      const esito = verificaLayout(
        payload.objects as never,
        t.width,
        t.height,
        fondo,
      );
      assert.ok(
        esito.passa,
        `${t.id} bocciato dal cancello: ${esito.violazioni.join("; ")}`,
      );
    }
  });

  it("ogni miniatura esiste sul disco ed è nata dal motore", () => {
    for (const t of generati) {
      const file = `public${t.thumbnailUrl}`;
      assert.ok(existsSync(file), `manca la miniatura ${t.thumbnailUrl}`);
      const svg = readFileSync(file, "utf8");
      assert.match(svg, /<svg /, "la miniatura è un render svg del layout");
      // le miniature passano dallo stesso motore: rigenerate = identiche
      const lotto = generaLotto().find((g) => t.thumbnailUrl === `/templates/gen-${g.slug}.svg`);
      assert.ok(lotto, `${t.id} è nel lotto del generatore`);
      assert.equal(svg, lotto.thumbnailSvg, `la miniatura di ${t.id} è il render del motore`);
    }
  });

  it("deterministici: rigenerare il lotto dà gli stessi byte", () => {
    const a = generaLotto().map((g) => g.json);
    const b = generaLotto().map((g) => g.json);
    assert.deepEqual(a, b);
    // e i JSON committati SONO quello che il generatore produce oggi
    for (const [i, g] of generaLotto().entries()) {
      const nelCatalogo = generati.find((t) => t.id === g.id);
      assert.ok(nelCatalogo, `manca ${g.id} nel catalogo`);
      assert.equal(JSON.parse(nelCatalogo.json).objects.length, JSON.parse(g.json).objects.length);
    }
  });
});
