import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// UN IDENTIFICATORE-DATO NON È UNA CHIAVE i18n, ANCHE SE NE CONDIVIDE IL PREFISSO
//
// `planner-theme-reconcile.ts` e `planner-theme-transfer.ts` confrontano due
// revisioni di un tema e costruiscono `palette.${chiave}` per DIRE quale colore
// è cambiato. Quella stringa finisce in `PlannerThemeChange.field`, che il
// pannello mostra GREZZA (`.join(", ")`), non la passa mai a `t()`. Non è una
// chiave di traduzione: coincide solo, per caso, col prefisso `palette.` di
// `en-editor`.
//
// Il cancello dei budget trattava qualunque `` `prefisso.${…}` `` come una
// chiave i18n costruita a runtime, quindi pretendeva che i due motori del
// planner registrassero l'INTERO dizionario dell'editor — 900 righe di stringhe
// dell'interfaccia che il planner non mostra mai — solo per calmare lo scanner.
// È un falso positivo e una regressione di bundle. Questa prova lo fissa da due
// lati: il motore non deve importare quel dizionario (A), e il cancello deve
// distinguere una chiave passata a `t()` da un dato che ne condivide il prefisso
// (B). Nasce ROSSA di proposito.
// ─────────────────────────────────────────────────────────────────────────────

const leggi = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

/** Il sorgente senza le righe di commento: la prosa nomina ciò che vieta. */
const senzaCommenti = (s: string) =>
  s.split("\n").filter((r) => !r.trim().startsWith("//")).join("\n");

const BT = String.fromCharCode(96);

// ── (A) Il motore dei temi del planner non trascina il dizionario dell'editor ──
for (const f of [
  "src/features/planner/planner-theme-reconcile.ts",
  "src/features/planner/planner-theme-transfer.ts",
]) {
  test(`${f} non importa il dizionario dell'editor`, () => {
    const codice = senzaCommenti(leggi(f));
    assert.ok(
      !codice.includes("i18n/en-editor"),
      "il motore emette identificatori-dato palette.X, non chiavi UI: non ha motivo di caricare en-editor",
    );
    assert.ok(
      !codice.includes("registraDizionarioExtra"),
      "registrare un dizionario qui appaga solo lo scanner, non è un bisogno di runtime",
    );
  });
}

// ── (B) Il cancello distingue una chiave i18n costruita da un identificatore-dato ──
test("il cancello dei budget non scambia un dato palette.x per una chiave i18n", () => {
  const budget = leggi("scripts/check-quality-budgets.mjs");
  const inizio = budget.indexOf("prefissi.some");
  assert.ok(inizio >= 0, "non trovo il ramo delle chiavi costruite a runtime");
  const apertura = budget.indexOf("new RegExp(", inizio) + "new RegExp(".length;
  const chiusura = budget.indexOf(").test", apertura);
  assert.ok(chiusura > apertura, "non riesco a isolare l'espressione della RegExp");
  const argExpr = budget.slice(apertura, chiusura);
  const costruisci = new Function("p", "return new RegExp(" + argExpr + ");");
  const re = costruisci("palette");
  const chiaveVera = "t(" + BT + "palette.${x}" + BT + ")";
  const datoGrezzo = "field: " + BT + "palette.${x}" + BT + ",";
  assert.ok(
    re.test(chiaveVera),
    "un vero t(`palette.${x}`) deve restare rilevato: chi lo scrive deve registrare en-editor",
  );
  assert.ok(
    !re.test(datoGrezzo),
    "un palette.${x} mai passato a t() è un identificatore-dato, non una chiave i18n",
  );
});
