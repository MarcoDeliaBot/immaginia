import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 138 — I DUE PEZZI MANCANTI DELLA LIBRERIA CREATIVA.
//
// La prima tranche (ricerca + recenti in `shape-sidebar.tsx`) c'era; la voce
// dichiara mancanti i PREFERITI e il FOGLIO VUOTO GUIDATO. Qui si verifica:
//   · i preferiti esistono nello stesso pannello, con la STESSA persistenza
//     dei recenti (localStorage, chiave propria), con aggiunta/togli e una
//     sezione home che li elenca;
//   · il foglio vuoto guidato misura il canvas VIVO (clip e guide non contano)
//     e propone tre porte chiudibili;
//   · la prima tranche non è rotta: la prova strutturale esistente resta verde.
// ─────────────────────────────────────────────────────────────────────────────

const LEGGI = (rel: string) =>
  readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

test("PREFERITI: stesso pannello, stessa persistenza dei recenti, chiave propria", () => {
  const pannello = LEGGI("src/features/editor/components/shape-sidebar.tsx");
  assert.ok(
    pannello.includes('const FAV_KEY = "imm-fav-elements";'),
    "i preferiti hanno la loro chiave, distinta da quella dei recenti",
  );
  assert.ok(pannello.includes("toggleFav("), "si aggiungono e si tolgono");
  assert.ok(pannello.includes('data-testid="elements-favorites"'), "la home li elenca");
  // la sezione recenti e la sua chiave NON sono cambiate
  assert.ok(pannello.includes('const RECENT_KEY = "imm-recent-elements";'));
  assert.ok(pannello.includes('data-testid="elements-recent"'));
});

test("FOGLIO VUOTO GUIDATO: misura il canvas vivo e offre tre porte chiudibili", () => {
  const guida = LEGGI("src/features/editor/components/foglio-vuoto-guidato.tsx");
  assert.ok(guida.includes("eFoglioVuoto"), "la condizione è una funzione pura, verificabile");
  assert.ok(guida.includes('"clip"'), "il foglio non conta come oggetto");
  assert.ok(guida.includes("onChangeActiveTool"), "le porte aprono i pannelli veri");
  // tre porte, non un tutorial
  const porte = (guida.match(/data-testid="guida-btn-/g) ?? []).length;
  assert.equal(porte, 3);
  assert.ok(guida.includes("guida-chiudi"), "e si chiude senza obblighi");
});

test("la condizione «foglio vuoto» esclude il foglio e le guide, conta il resto", async () => {
  const { eFoglioVuoto } = await import("../src/features/editor/components/foglio-vuoto-guidato");
  assert.equal(eFoglioVuoto([]), true);
  assert.equal(eFoglioVuoto(["clip"]), true);
  // un oggetto SENZA nome è contenuto utente: il foglio non è più vuoto
  assert.equal(eFoglioVuoto(["clip", "guida", undefined]), false);
  assert.equal(eFoglioVuoto(["clip", "textbox"]), false);
  assert.equal(eFoglioVuoto([undefined, "image"]), false);
});

test("il foglio guidato è montato nel contenitore del canvas, coi pannelli veri", () => {
  const editor = LEGGI("src/features/editor/components/editor.tsx");
  assert.ok(
    editor.includes(`<FoglioVuotoGuidato editor={editor} onChangeActiveTool={onChangeActiveTool} />`),
    "montato nel riquadro del canvas, coi pannelli raggiungibili",
  );
});
