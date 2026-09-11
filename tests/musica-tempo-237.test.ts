import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { formattaTempo, salta } from "../src/lib/utils/musica-tempo";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 278, LETTERA 237: il tempo del lettore musica e il salto ±10 s.
//
// Il salto non esce MAI dal brano: prima dell'inizio è l'inizio, dopo la fine
// è la fine. Il controllo positivo in fondo toglie il clamp e mostra la prova
// rossa — cioè che il rilevatore vede la differenza.
// ─────────────────────────────────────────────────────────────────────────────

test("formattaTempo: i casi della lettera", () => {
  assert.equal(formattaTempo(0), "0:00");
  assert.equal(formattaTempo(65), "1:05");
  assert.equal(formattaTempo(3599), "59:59");
  assert.equal(formattaTempo(NaN), "0:00");
});

test("formattaTempo: i decimi si troncano, non arrotondano", () => {
  // La barra e il testo devono dire la STESSA posizione: arrotondare 65.7 a
  // «1:06» farebbe il testo avanti di un secondo rispetto alla barra.
  assert.equal(formattaTempo(65.7), "1:05");
});

test("salta: i tre casi della lettera, dentro i confini", () => {
  assert.equal(salta(5, 200, -10), 0, "prima dell'inizio è l'inizio");
  assert.equal(salta(195, 200, 10), 200, "dopo la fine è la fine");
  assert.equal(salta(50, 200, 10), 60);
});

test("salta: un duration spurio (NaN) non produce NaN — il pavimento resta zero", () => {
  // Audio senza metadati: duration NaN. Un clamp ingenuo con NaN renderebbe
  // tutto NaN, e assegnare NaN a currentTime è un no-op silenzioso. Senza
  // tetto noto il salto resta legittimo: mai sotto zero, mai NaN.
  const risultato = salta(30, Number.NaN, 10);
  assert.ok(Number.isFinite(risultato), "NaN a currentTime è un no-op muto");
  assert.equal(risultato, 40);
});

test("strutturale: il lettore porta i sei testid e usa le due funzioni", () => {
  const sorgente = readFileSync("src/features/editor/components/musica-media.tsx", "utf8");
  for (const testid of [
    "musica-player",
    "musica-onda",
    "musica-progresso",
    "musica-tempo",
    "musica-indietro",
    "musica-avanti",
  ]) {
    assert.ok(sorgente.includes(`data-testid="${testid}"`), `manca ${testid}`);
  }
  assert.ok(sorgente.includes("formattaTempo("), "il tempo non passa da formattaTempo");
  assert.ok(sorgente.includes("salta("), "il salto non passa da salta()");
  assert.ok(sorgente.includes('"timeupdate"'), "manca il listener del tempo");
  assert.ok(sorgente.includes('"loadedmetadata"'), "manca il listener della durata");
  assert.ok(sorgente.includes('"ended"'), "manca il listener di fine brano");
});

test("strutturale: le tre chiavi i18n come aria-label nel lettore", () => {
  const sorgente = readFileSync("src/features/editor/components/musica-media.tsx", "utf8");
  assert.ok(sorgente.includes('t("musica.indietro10")'));
  assert.ok(sorgente.includes('t("musica.avanti10")'));
  assert.ok(sorgente.includes('t("musica.progresso")'));
});

test("CONTROLLO POSITIVO: senza il clamp in salta, i bordi non tengono", () => {
  // La mutazione: il clamp diventa un semplice «current + delta». Sui casi
  // limite il rilevatore vede la differenza — ecco perché il clamp è una
  // regola e non un dettaglio.
  const senzaClamp = (currentTime: number, duration: number, delta: number): number =>
    currentTime + delta;
  assert.equal(salta(5, 200, -10), 0);
  assert.equal(senzaClamp(5, 200, -10), -5, "il mutato scende sotto zero");
  assert.notEqual(salta(5, 200, -10), senzaClamp(5, 200, -10));
});
