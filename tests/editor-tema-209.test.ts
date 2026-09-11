// ─────────────────────────────────────────────────────────────────────────────
// IL CANCELLO DI CABLAGGIO DEL TEMA NELL'EDITOR (voce 132, tranche 1 — 209).
//
// Idioma di `tema-cablaggio.test.ts`: qui si LEGGE IL SORGENTE, non si apre
// nessuna pagina. Il motore del tema è perfetto da solo, ma non colora niente
// se nessun guscio lo monta: questo cancello difende il guscio.
//
// La parte comportamentale (HTML del server, dataset, pixel, memoria) è di
// `e2e/test-tema-prodotto-132.mjs`.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { CHIAVE_TEMA } from "@/lib/tema/nucleo";

const leggi = (percorso: string) =>
  readFileSync(new URL(`../${percorso}`, import.meta.url), "utf8");

// Il file senza i commenti: un cancello che cerca testo trova anche il testo
// che SPIEGA perché quel testo non c'è più (idioma tema-cablaggio).
const senzaCommenti = (sorgente: string) =>
  sorgente
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .filter((riga) => !/^\s*(\/\/|\*)/.test(riga))
    .join("\n");

describe("il tema unico nell'editor (voce 132, tranche 1)", () => {
  it("Impostazioni monta lo STESSO SelettoreTema della Dashboard", () => {
    const s = senzaCommenti(
      leggi("src/features/editor/components/settings-sidebar.tsx"),
    );
    assert.match(
      s,
      /import \{ SelettoreTema \} from "@\/components\/tema\/selettore-tema"/,
    );
    assert.match(
      s,
      /import \{ useTema \} from "@\/components\/tema\/fornitore-tema"/,
    );
    assert.match(s, /useTema\(\)/);
    assert.match(s, /<SelettoreTema/);
  });

  it("il gancio per le prove è editor-tema", () => {
    const s = senzaCommenti(
      leggi("src/features/editor/components/settings-sidebar.tsx"),
    );
    assert.match(s, /testid="editor-tema"/);
  });

  it("nessuna chiave tema.* nuova: le quattro esistenti bastano", () => {
    const it36 = leggi("src/lib/i18n/it.ts");
    const chiavi = [...it36.matchAll(/"(tema\.[a-zA-Z.]+)":/g)].map(
      (m) => m[1],
    );
    assert.deepEqual([...chiavi].sort(), [
      "tema.aspetto",
      "tema.automatico",
      "tema.chiaro",
      "tema.scuro",
    ]);
  });

  it("una sola memoria: la chiave del cookie è quella del nucleo", () => {
    assert.equal(CHIAVE_TEMA, "immaginia.tema");
  });
});
