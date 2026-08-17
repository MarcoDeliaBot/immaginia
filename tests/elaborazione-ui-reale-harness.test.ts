import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { describe, it } from "node:test";

// ---------------------------------------------------------------------------
// L'HARNESS UI REALE NON BARA (voce 95). `elaborazione-ui-reale.mjs` deve
// pilotare SOLO l'interfaccia vera: niente `window.__ed`/`window.__fabric`,
// niente `dispatchEvent` di prodotto, nessun import diretto dei moduli di
// prodotto, e `evaluate` ammesso SOLO per battito e letture DOM — mai per
// creare/selezionare/applicare o chiamare i moduli di prodotto.
// ---------------------------------------------------------------------------

const QUI = path.dirname(fileURLToPath(import.meta.url));
const HARNESS = path.join(QUI, "..", "e2e", "elaborazione-ui-reale.mjs");
// Si controlla il CODICE, non i commenti: l'harness DOCUMENTA cosa non fa
// (nomina __ed/__fabric/dispatchEvent per negarli), e quei nomi nei commenti
// non sono un uso reale.
const src = readFileSync(HARNESS, "utf8")
  .replace(/\/\*[\s\S]*?\*\//g, " ")
  .replace(/^\s*\/\/.*$/gm, "")
  .replace(/([^:])\/\/.*$/gm, "$1");

const VIETATI = ["__ed", "__fabric", "dispatchEvent"];
const AZIONI_PRODOTTO =
  /addImage|setActiveObject|getActiveObject|changeImageFilter|applyFilters|loadFromJSON|enlivenObjects|\.add\(|canvas\.|fabric\.|applicaFiltri|applicaEffetto|costruisciCatena/;

// Estrae i corpi bilanciati di ogni `evaluate( ... )`.
function corpiEvaluate(s: string): string[] {
  const corpi: string[] = [];
  let i = 0;
  while ((i = s.indexOf("evaluate(", i)) >= 0) {
    const start = s.indexOf("(", i);
    let depth = 0;
    let chiuso = -1;
    for (let k = start; k < s.length; k++) {
      if (s[k] === "(") depth++;
      else if (s[k] === ")") {
        depth--;
        if (depth === 0) {
          chiuso = k;
          break;
        }
      }
    }
    if (chiuso < 0) break;
    corpi.push(s.slice(start, chiuso + 1));
    i = chiuso + 1;
  }
  return corpi;
}

describe("harness UI reale: solo interfaccia vera, niente API di prodotto (voce 95)", () => {
  it("1. niente window.__ed/__fabric ne' dispatchEvent (setup o azione)", () => {
    for (const v of VIETATI) assert.ok(!src.includes(v), `l'harness non deve usare ${v}`);
  });

  it("2. nessun import diretto dei moduli di prodotto", () => {
    assert.ok(
      !/from\s+["'][^"']*(@\/features|\.\.\/src|features\/editor)[^"']*["']/.test(src),
      "l'harness importa solo playwright/sharp/e2e-base, mai i moduli di prodotto",
    );
  });

  it("3. gli evaluate contengono SOLO battito/letture DOM, mai azioni di prodotto", () => {
    const corpi = corpiEvaluate(src);
    assert.ok(corpi.length > 0, "ci sono evaluate da controllare");
    for (const c of corpi) {
      assert.ok(
        !AZIONI_PRODOTTO.test(c),
        `un evaluate contiene un'azione di prodotto vietata:\n${c.slice(0, 180)}`,
      );
    }
  });

  it("4. l'azione del filtro e dell'upload passa da tastiera/clic reali", () => {
    assert.ok(/\.press\("Enter"\)/.test(src), "il filtro desktop si attiva con Enter reale");
    assert.ok(/\.press\(" "\)/.test(src), "il filtro mobile si attiva con Space reale");
    assert.ok(/waitForEvent\("filechooser"\)/.test(src), "l'upload passa dal file chooser reale");
  });

  it("6. su mobile l'harness chiude il pannello Immagini col vero bottone close prima della barra flottante", () => {
    // ⚠️ Dal 16/8 il nome accessibile di quel pulsante e' TRADOTTO e cambia
    // con lo stato: l'aggancio stabile e' il data-testid (come l'harness).
    assert.ok(
      /\[data-testid="tool-sidebar-close"\]/.test(src),
      "su mobile l'harness deve chiudere il bottom-sheet Immagini col vero bottone tool-sidebar-close prima di ft-filters",
    );
    assert.ok(/chiudiMobile/.test(src), "il passaggio di chiusura mobile e' attivato esplicitamente");
  });

  it("MUTAZIONE: un harness che usa __ed o applica da evaluate viene rilevato", () => {
    const sporco1 = "await pg.evaluate(() => window.__ed.addImage(\"x\"));";
    assert.ok(
      VIETATI.some((v) => sporco1.includes(v)) && AZIONI_PRODOTTO.test(sporco1),
      "la sonda DEVE accorgersi di __ed/addImage in evaluate",
    );
    const sporco2 = "await pg.evaluate(() => canvas.applyFilters());";
    assert.ok(AZIONI_PRODOTTO.test(sporco2), "la sonda DEVE accorgersi di applyFilters/canvas. in evaluate");
  });
});
