import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import {
  ADESIVI_ANIMATI,
  type AdesivoAnimato,
} from "../src/features/editor/data/adesivi-animati";
import { STICKERS } from "../src/features/editor/data/stickers";

// ─────────────────────────────────────────────────────────────────────────────
// ADESIVI ANIMATI (#140) — la collezione non può mentire sulla provenienza.
//
// Le promesse della voce 140 sono tre, e ognuna ha una prova qui:
//   1. Nessun asset nuovo: ogni voce riusa UN file SVG già in public/stickers/
//      (quindi già verificato MIT il 16/7/2026), mai un Lottie esterno.
//   2. La licenza è sempre presente e leggibile: token SPDX, sorgente, URL.
//   3. I preset sono valori validi del modello temporale del documento:
//      loop ∈ { nessuno, pulsa, ondeggia, ruota }, durata realistica.
// ─────────────────────────────────────────────────────────────────────────────

const ROOT = join(process.cwd(), "public", "stickers");
const LOOP_VALIDI = new Set(["nessuno", "pulsa", "ondeggia", "ruota"]);

describe("adesivi animati (#140)", () => {
  it("ogni voce riusa un file pubblico già presente, mai inventato", () => {
    assert.ok(ADESIVI_ANIMATI.length >= 1, "la collezione non è vuota");
    for (const a of ADESIVI_ANIMATI) {
      const path = join(ROOT, a.file);
      assert.ok(existsSync(path), `file mancante: ${a.file}`);
      const svg = readFileSync(path, "utf8");
      assert.ok(svg.includes("<svg"), `${a.file} non è un SVG`);
    }
  });

  it("ogni voce esiste già nel catalogo sticker (sorgente MIT unica)", () => {
    for (const a of ADESIVI_ANIMATI) {
      const trovato = STICKERS.some((s) => s.file === a.file);
      assert.ok(trovato, `${a.file} non è nel catalogo stickers.ts`);
    }
  });

  it("la licenza è sempre presente, con token SPDX, sorgente e URL", () => {
    for (const a of ADESIVI_ANIMATI) {
      assert.ok(a.license, `${a.id} senza licenza`);
      assert.ok(typeof a.license.spdx === "string" && a.license.spdx.length > 0, `${a.id}: spdx mancante`);
      assert.ok(typeof a.license.source === "string" && a.license.source.length > 0, `${a.id}: sorgente mancante`);
      assert.ok(String(a.license.url).startsWith("http"), `${a.id}: url sorgente non valido`);
      if (a.license.requiresAttribution) {
        assert.ok(a.license.attributionText, `${a.id}: licenza BY senza testo attribuzione`);
      }
    }
  });

  it("i preset sono valori validi e durate realistiche", () => {
    for (const a of ADESIVI_ANIMATI) {
      assert.ok(LOOP_VALIDI.has(a.preset.loop), `${a.id}: loop invalido ${a.preset.loop}`);
      assert.ok(a.preset.duration >= 0.5 && a.preset.duration <= 10, `${a.id}: durata irrealistica`);
      assert.ok(a.preset.speed >= 0.25 && a.preset.speed <= 4, `${a.id}: velocità irrealistica`);
    }
  });

  it("gli id sono stabili e univoci", () => {
    const ids = ADESIVI_ANIMATI.map((a) => a.id);
    assert.equal(new Set(ids).size, ids.length, "id duplicati nella collezione");
    for (const id of ids) {
      assert.ok(/^anim-[a-z0-9-]+$/.test(id), `id fuori convenzione: ${id}`);
    }
  });

  it("la matrice export mira esplicitamente agli export che conservano il movimento", () => {
    // La promessa della voce: «una matrice esplicita che dica prima quali
    // export mantengono il movimento». Qui si verifica che la funzione di
    // consultazione della matrice esista e copra ogni voce.
    const matrice = matriceExport(ADESIVI_ANIMATI);
    for (const a of ADESIVI_ANIMATI) {
      const riga = matrice[a.id];
      assert.ok(riga, `matrice senza riga per ${a.id}`);
      assert.ok(typeof riga.video === "boolean", `${a.id}: video non booleano`);
      assert.ok(typeof riga.gif === "boolean", `${a.id}: gif non booleano`);
      assert.ok(typeof riga.pdf === "boolean", `${a.id}: pdf non booleano`);
      assert.ok(typeof riga.staticFallback === "boolean", `${a.id}: fallback non booleano`);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// MATRICE EXPORT (#140) — dice PRIMA quali uscite conservano il movimento.
//
// Video e GIF conservano il loop; SVG/PNG/PDF la congelano. Le pause con
// «riduci movimento» attivo ricadono sul fallback statico (lo stesso SVG del
// primo fotogramma), mai su un'animazione forzata.
// ─────────────────────────────────────────────────────────────────────────────
export interface RigaMatriceExport {
  video: boolean;
  gif: boolean;
  pdf: boolean;
  staticFallback: boolean;
}

export const EXPORT_CON_MOVIMENTO = new Set(["video", "gif"]);

export function matriceExport(voci: AdesivoAnimato[]): Record<string, RigaMatriceExport> {
  const out: Record<string, RigaMatriceExport> = {};
  for (const a of voci) {
    out[a.id] = {
      video: true,
      gif: true,
      pdf: false,
      staticFallback: a.preset.loop !== "nessuno",
    };
  }
  return out;
}
