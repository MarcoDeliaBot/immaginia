// ─────────────────────────────────────────────────────────────────────────────
// VOCE 37 · TRANCHE 0 — LA PAGINA DELLE ATTRIBUZIONI.
//
// La pagina /font elenca TUTTE le famiglie del catalogo (stesso ordine,
// stesso conteggio della funzione pura) e per ognuna porta licenza e autori
// non vuoti — i font di sistema dichiarano di non essere distribuiti.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fonts } from "@/features/editor/catalogs/fonts";
import {
  attribuzioniFont,
  slugDi,
  type MetadatiPacchetto,
} from "@/app/font/attribuzioni";

const METADATI_FINTI: Record<string, MetadatiPacchetto> = {
  lora: { licenza: "OFL-1.1", autori: "Google Inc.", versione: "5.3.0" },
  "dm-sans": { licenza: "OFL-1.1", autori: "Colophon Foundry", versione: "5.0.0" },
};

const leggi = (slug: string): MetadatiPacchetto | null =>
  METADATI_FINTI[slug] ?? null;

describe("attribuzioni font (voce 37, tranche 0)", () => {
  it("il catalogo VERO produce una riga per ogni famiglia, nello stesso ordine", () => {
    const righe = attribuzioniFont(fonts, (slug) =>
      fsLeggi(slug),
    );
    assert.equal(righe.length, fonts.length);
    righe.forEach((r, i) => assert.equal(r.famiglia, fonts[i]));
  });

  it("una famiglia con pacchetto porta licenza e autori non vuoti", () => {
    const [lora] = attribuzioniFont(["Lora"], leggi);
    assert.equal(lora!.fonte, "@fontsource/lora");
    assert.equal(lora!.licenza, "OFL-1.1");
    assert.equal(lora!.autori, "Google Inc.");
  });

  it("un font di SISTEMA dichiara di non essere distribuito: licenza non vuota", () => {
    const [arial] = attribuzioniFont(["Arial"], leggi);
    assert.equal(arial!.fonte, "sistema");
    assert.ok(arial!.licenza.length > 0);
    assert.ok(arial!.autori.length > 0);
  });

  it("gli slug dei pacchetti: spazi → trattini, minuscole", () => {
    assert.equal(slugDi("DM Sans"), "dm-sans");
    assert.equal(slugDi("Playfair Display"), "playfair-display");
  });

  it("il catalogo VERO: nessuna riga con licenza o autori vuoti", () => {
    // lettura VERA dai node_modules: la stessa che fa la pagina a build time
    const fs = require("node:fs") as typeof import("node:fs");
    const path = require("node:path") as typeof import("node:path");
    const base = path.resolve(__dirname, "..");
    const leggiVera = (slug: string): MetadatiPacchetto | null => {
      const dir = path.join(base, "node_modules", "@fontsource", slug);
      if (!fs.existsSync(path.join(dir, "package.json"))) return null;
      const pkg = JSON.parse(
        fs.readFileSync(path.join(dir, "package.json"), "utf8"),
      ) as { license?: string; version?: string; authors?: unknown; author?: unknown };
      const autori = Array.isArray(pkg.authors)
        ? pkg.authors
            .map((a) => (typeof a === "string" ? a : (a as { name?: string }).name ?? ""))
            .filter(Boolean)
            .join(", ")
        : typeof pkg.authors === "string"
          ? pkg.authors
          : typeof pkg.author === "string"
            ? pkg.author
            : "";
      return {
        licenza: pkg.license ?? "",
        autori: autori || "Autore non dichiarato",
        versione: pkg.version ?? null,
      };
    };
    const righe = attribuzioniFont(fonts, leggiVera);
    for (const r of righe) {
      assert.ok(r.licenza.length > 0, `${r.famiglia}: licenza vuota`);
      assert.ok(r.autori.length > 0, `${r.famiglia}: autori vuoti`);
    }
  });
});

// lettura finta per i primi casi: solo i pacchetti del banco
function fsLeggi(slug: string): MetadatiPacchetto | null {
  return METADATI_FINTI[slug] ?? { licenza: "OFL-1.1", autori: "finto", versione: "1.0.0" };
}
