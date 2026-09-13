import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// IL DIAMANTE NON DIPENDE DAL PIANO (incarico 272, regola di Marco 12/9).
//
// La corona dice «questa funzione è a pagamento», non «tu non sei Pro»: sta
// SEMPRE — free, Pro, Ultra. Qui si misura il SORGENTE: in src/features/editor
// (dove sta il menu Magia AI) nessun `corona={…}` può dipendere dal piano, e
// ogni voce dell'elenco FUNZIONI_A_PAGAMENTO porta la corona. L'export PSD in
// navbar.tsx (fuori da questa cartella) si guarda a parte, sotto.
// ─────────────────────────────────────────────────────────────────────────────

const RADICE = "src/features/editor/components";

/** I .tsx dei componenti editor, ricorsivo. */
const sorgenti = (cartella: string): string[] =>
  readdirSync(cartella).flatMap((nome) => {
    const percorso = join(cartella, nome);
    if (statSync(percorso).isDirectory()) return sorgenti(percorso);
    return percorso.endsWith(".tsx") ? [percorso] : [];
  });

/** Le espressioni che legano la corona al PIANO dell'utente: il difetto. */
const DIFETTI = [/corona=\{!/, /corona=\{bloccato/, /corona=\{[^}]*livelliPro/, /corona=\{[^}]*[Pp]ro[.\s}]/];

const sorgenteAi = readFileSync(join(RADICE, "ai-sidebar.tsx"), "utf8");
const sorgenteNavbar = readFileSync(join(RADICE, "navbar.tsx"), "utf8");

test("in nessun componente editor la corona dipende dal piano", () => {
  for (const file of sorgenti(RADICE)) {
    const testo = readFileSync(file, "utf8");
    for (const difetto of DIFETTI) {
      assert.doesNotMatch(
        testo,
        difetto,
        `${file}: la corona dipende dal piano (${difetto}) — la regola di Marco 12/9 vuole il diamante SEMPRE`,
      );
    }
  }
});

test("l'export PSD in navbar porta la corona fissa", () => {
  // la riga dell'export PSD: la corona non è più `bloccatoPsd`
  assert.doesNotMatch(sorgenteNavbar, /corona=\{bloccato/);
  const riga = sorgenteNavbar.split("\n").find((r) => r.includes('testId="export-psd-riga"'));
  assert.ok(riga, "la riga export-psd-riga non è in navbar");
  // la corona è sulla MenuRow della riga: nei dintorni c'è `corona` da sola
  const intorno = sorgenteNavbar
    .split("\n")
    .slice(
      Math.max(0, sorgenteNavbar.split("\n").indexOf(riga) - 2),
      sorgenteNavbar.split("\n").indexOf(riga) + 12,
    )
    .join("\n");
  assert.match(intorno, /(^|\s)corona(\s|$|[=}])/, "l'export PSD deve portare la corona sempre vera");
});

test("ogni voce di FUNZIONI_A_PAGAMENTO porta la corona nel menu", () => {
  const elenco = sorgenteAi.match(/FUNZIONI_A_PAGAMENTO[^[]*\[([^\]]*)\]/)?.[1] ?? "";
  const voci = [...elenco.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  assert.ok(voci.length >= 3, `l'elenco ha almeno le tre voci misurate (${voci.join(", ")})`);
  for (const voce of voci) {
    assert.match(
      sorgenteAi,
      new RegExp(`corona=\\{FUNZIONI_A_PAGAMENTO\\.has\\("${voce}"\\)\\}`),
      `la voce «${voce}» deve portare corona={FUNZIONI_A_PAGAMENTO.has("${voce}")}`,
    );
  }
});

test("CONTROLLO POSITIVO: la rete si chiude sul difetto di oggi", () => {
  // il sorgente com'era su main (ai-sidebar 814): la rete lo deve beccare
  const cattivo = `<Action corona={!livelliPro} testid="ai-entra-livelli" />`;
  assert.ok(DIFETTI.some((d) => d.test(cattivo)), "la rete non becca più corona={!livelliPro}");
  assert.ok(DIFETTI.some((d) => d.test("corona={bloccatoPsd}")), "la rete non becca più corona={bloccato…}");
});
