// ─────────────────────────────────────────────────────────────────────────────
// IL CONTATORE DELLA VOCE 61, TRANCHE 2 (LETTERA 453).
//
// La lettera chiede il metro della voce: le chiamate AI delle superfici in
// perimetro passano TUTTE dal condotto unico (`src/features/ai/ingresso.ts`),
// e il contatore delle chiamate fuori dal condotto scende a zero.
//
// PRIMA: 16 POST fuori dal condotto — 3 in `genera-client`, 3 in
// `admin-blog-ai`, 1 in `diagram-sidebar`, 1 POST `/api/musica`, 8 chiamate
// RPC del client Hono nei 7 hook. DOPO: zero, e questa prova lo difende —
// il giorno in cui una superficie riacchiappa un `fetch` o una `$post`, qui
// diventa rosso.
//
// ⚠️ RESTANO FUORI PER ARRESTO DICHIARATO (in ricevuta): i GET. Il condotto è
// una POST-JSON: non ha la capacità di una lettura — GET `/api/musica` (la
// quota), GET `/api/musica-libera/ricerca`, GET `/api/musica-libera/scarica`
// (restituisce un blob) — e la lettera vieta di allargarlo in questa tranche.
// Nessuna di queste è un'invocazione AI. Fuori incarico (mai nel perimetro
// della MISURA-444): la GET `/api/ai/immagini` di `caricaTenute`.
// ─────────────────────────────────────────────────────────────────────────────

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

/**
 * Il sorgente SENZA i commenti — la stessa trappola di
 * `tests/barra-ai-due-fasi.test.ts`: un file curato spiega anche le cose
 * tolte, e cercare nei commenti è chiedere «questa parola c'è?» quando la
 * domanda era «questo programma lo fa?».
 */
const senzaCommenti = (testo: string): string =>
  testo.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");

const leggi = (percorso: string): string =>
  senzaCommenti(readFileSync(percorso, "utf8"));

/** La chiamata del condotto a una rotta: il generico sta fra nome e parentesi. */
const chiamaCondotto = (sorgente: string, rotta: string): boolean =>
  new RegExp(
    `postaAi[^()]*\\(\\s*"${rotta.replaceAll("/", "\\/")}"`,
  ).test(sorgente);

describe("il contatore della voce 61: zero chiamate AI fuori dal condotto", () => {
  it("famiglia A — la pagina genera-immagini non parla più a fetch sulla fase tripla", () => {
    const sorgente = leggi(
      "src/app/(marketing)/genera-immagini/genera-client.tsx",
    );
    assert.ok(
      !sorgente.includes('fetch("/api/ai/generate-image'),
      "resta un fetch grezzo sulla fase tripla",
    );
    for (const rotta of ["avvia", "ritira", "conserva"]) {
      assert.ok(
        chiamaCondotto(sorgente, `/api/ai/generate-image/${rotta}`),
        `manca la chiamata del condotto a /${rotta}`,
      );
    }
  });

  it("famiglia A — il pannello admin-blog non parla più a fetch sulla fase tripla", () => {
    const sorgente = leggi("src/app/admin/admin-blog-ai.tsx");
    assert.ok(
      !sorgente.includes('fetch("/api/ai/'),
      "resta un fetch grezzo a una rotta AI",
    );
    for (const rotta of ["avvia", "ritira", "conserva"]) {
      assert.ok(
        chiamaCondotto(sorgente, `/api/ai/generate-image/${rotta}`),
        `manca la chiamata del condotto a /${rotta}`,
      );
    }
  });

  it("famiglia B — nessun hook chiama più il client RPC: il trasporto è uno", () => {
    for (const hook of [
      "use-generate-deck.ts",
      "use-generate-image.ts",
      "use-magic-design.ts",
      "use-magic-eraser.ts",
      "use-remove-bg.ts",
      "use-translate-text.ts",
      "use-write-text.ts",
    ]) {
      const sorgente = leggi(`src/features/ai/api/${hook}`);
      assert.ok(
        !/\.\$post\(/.test(sorgente),
        `${hook} chiama ancora il client RPC`,
      );
      assert.ok(
        sorgente.includes('from "@/features/ai/ingresso"'),
        `${hook} non importa il condotto`,
      );
    }
  });

  it("famiglia B — le due fasi della barra passano dal condotto", () => {
    const sorgente = leggi("src/features/ai/api/use-generate-image.ts");
    for (const rotta of ["avvia", "ritira"]) {
      assert.ok(
        chiamaCondotto(sorgente, `/api/ai/generate-image/${rotta}`),
        `manca la chiamata del condotto a /${rotta}`,
      );
    }
  });

  it("famiglia C — diagramma e musica-POST passano dal condotto", () => {
    const diagramma = leggi("src/features/editor/components/diagram-sidebar.tsx");
    assert.ok(
      !diagramma.includes('fetch("/api/ai/'),
      "diagram-sidebar: resta un fetch grezzo a una rotta AI",
    );
    assert.ok(
      chiamaCondotto(diagramma, "/api/ai/diagramma"),
      "diagram-sidebar: manca la chiamata del condotto",
    );

    const musica = leggi("src/features/musica/genera-musica.tsx");
    // ⚠️ La GET della quota resta un fetch grezzo (ARRESTO: il condotto non ha
    // la capacità GET — dichiarato in ricevuta). Quello che non deve tornare
    // è un POST grezzo.
    assert.ok(
      !musica.includes('method: "POST"'),
      "genera-musica: resta un POST grezzo",
    );
    assert.ok(
      chiamaCondotto(musica, "/api/musica"),
      "genera-musica: manca la chiamata del condotto",
    );
  });
});
