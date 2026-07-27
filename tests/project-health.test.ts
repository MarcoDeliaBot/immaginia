import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  findTodos,
  GIORNI_FERMA,
  hasTodos,
  isUnnamed,
  isVertical,
  TODO_LABEL_KEY,
  type ProjectLike,
} from "../src/features/dashboard/project-health";

const ADESSO = new Date("2026-07-27T12:00:00Z").getTime();
const giorniFa = (n: number) => new Date(ADESSO - n * 86_400_000).toISOString();

const p = (parziale: Partial<ProjectLike>): ProjectLike => ({
  id: "id",
  name: "Volantino",
  width: 1080,
  height: 1080,
  updatedAt: giorniFa(1),
  // Miniatura presente per difetto: cosi' ogni prova fa variare UNA cosa sola.
  // Senza, un progetto pubblico faceva scattare anche la regola dell'anteprima
  // e il rosso veniva da una regola diversa da quella in esame.
  thumbnailUrl: "https://x/y.png",
  ...parziale,
});

describe("silenzio quando non c'e' niente da dire", () => {
  it("un progetto a posto non produce nessuna riga", () => {
    // Un pannello che trova sempre qualcosa da segnalare diventa rumore in una
    // settimana. Se non c'e' niente, non compare.
    assert.deepEqual(findTodos([p({})], ADESSO), []);
    assert.equal(hasTodos([]), false);
  });

  it("elenco vuoto: nessun crollo", () => {
    assert.deepEqual(findTodos([], ADESSO), []);
  });
});

describe("i progetti senza nome", () => {
  it("riconosce i nomi che l'editor mette da solo", () => {
    for (const nome of ["", "  ", "Senza titolo", "UNTITLED", "Nuovo progetto"]) {
      assert.equal(isUnnamed(nome), true, nome);
    }
  });

  it("il nome VERO che l'editor mette: «Progetto senza titolo»", () => {
    // Il difetto trovato controllando il 27/7: la regola cercava «senza titolo»
    // esatto, mentre `t("dash.untitled")` vale «Progetto senza titolo» in
    // italiano e «Untitled project» in inglese. Non combaciando, il pannello
    // non avrebbe segnalato MAI niente — e sarebbe sembrato «tutto a posto».
    assert.equal(isUnnamed("Progetto senza titolo"), true);
    assert.equal(isUnnamed("Untitled project"), true);
  });

  it("nelle altre lingue l'etichetta si passa, non si indovina", () => {
    // Trenta lingue, trenta stringhe: una regola che prova a indovinarle e' una
    // regola che sbaglia. Chi conosce la lingua e' il componente, e gliela passa.
    assert.equal(isUnnamed("Projet sans titre"), false, "non e' fra quelle note");
    assert.equal(isUnnamed("Projet sans titre", ["Projet sans titre"]), true);
    assert.equal(isUnnamed("  projet SANS titre  ", ["Projet sans titre"]), true);
  });

  it("un'etichetta vuota non trasforma ogni progetto in «senza nome»", () => {
    assert.equal(isUnnamed("Volantino", [""]), false);
  });

  it("un nome vero non e' «senza nome»", () => {
    for (const nome of ["Volantino", "Post saldi", "A4 cliente"]) {
      assert.equal(isUnnamed(nome), false, nome);
    }
  });

  it("si contano insieme, non una riga per progetto", () => {
    // «Tre progetti senza titolo» e' una riga. Tre righe uguali sarebbero
    // tre volte lo stesso avviso.
    const todos = findTodos(
      [p({ id: "a", name: "" }), p({ id: "b", name: "Senza titolo" }), p({ id: "c" })],
      ADESSO,
    );
    const riga = todos.find((t) => t.kind === "senza-nome");
    assert.equal(riga?.count, 2);
    assert.deepEqual(riga?.ids, ["a", "b"]);
  });
});

describe("i progetti pubblici incompleti vengono per primi", () => {
  it("un pubblico senza versione verticale si segnala", () => {
    const todos = findTodos([p({ isPublic: true, width: 1920, height: 1080 })], ADESSO);
    assert.equal(todos[0].kind, "pubblico-senza-verticale");
  });

  it("un pubblico gia' verticale non si segnala", () => {
    const todos = findTodos([p({ isPublic: true, width: 1080, height: 1920 })], ADESSO);
    assert.equal(todos.length, 0);
  });

  it("un quadrato NON conta come verticale", () => {
    assert.equal(isVertical(1080, 1080), false);
    assert.equal(isVertical(1080, 1350), true);
  });

  it("una bozza non verticale non riguarda nessuno", () => {
    // La regola vale per cio' che gli altri VEDONO gia'. Su una bozza sarebbe
    // una supposizione, e alle supposizioni si smette di credere.
    assert.deepEqual(findTodos([p({ isPublic: false, width: 1920, height: 1080 })], ADESSO), []);
  });

  it("prima i pubblici, poi il resto", () => {
    const todos = findTodos(
      [p({ id: "a", name: "" }), p({ id: "b", isPublic: true, width: 1920, height: 1080 })],
      ADESSO,
    );
    assert.equal(todos[0].kind, "pubblico-senza-verticale");
  });
});

describe("le bozze ferme", () => {
  it("dopo due settimane si segnalano", () => {
    const todos = findTodos([p({ updatedAt: giorniFa(GIORNI_FERMA + 1) })], ADESSO);
    assert.equal(todos[0].kind, "bozza-ferma");
  });

  it("tre giorni sono normali, non un problema", () => {
    // Segnalarlo troppo presto trasforma l'elenco in un rimprovero, e a un
    // rimprovero quotidiano si smette di guardare.
    assert.deepEqual(findTodos([p({ updatedAt: giorniFa(3) })], ADESSO), []);
  });

  it("una bozza ferma E senza nome si conta una volta sola, come senza nome", () => {
    const todos = findTodos([p({ name: "", updatedAt: giorniFa(60) })], ADESSO);
    assert.equal(todos.length, 1);
    assert.equal(todos[0].kind, "senza-nome");
  });

  it("un pubblico fermo non e' una bozza ferma", () => {
    const todos = findTodos([p({ isPublic: true, width: 1080, height: 1350, updatedAt: giorniFa(60) })], ADESSO);
    assert.deepEqual(todos, []);
  });

  it("una data illeggibile non produce un avviso inventato", () => {
    for (const data of [undefined, "non una data", ""]) {
      assert.deepEqual(findTodos([p({ updatedAt: data as string })], ADESSO), []);
    }
  });
});

describe("i pubblici senza anteprima", () => {
  it("si segnalano: e' quello che gli altri vedono nella galleria", () => {
    const todos = findTodos(
      [p({ isPublic: true, width: 1080, height: 1350, thumbnailUrl: null })],
      ADESSO,
    );
    assert.equal(todos[0].kind, "senza-anteprima");
  });

  it("con l'anteprima, silenzio", () => {
    const todos = findTodos(
      [p({ isPublic: true, width: 1080, height: 1350, thumbnailUrl: "https://x/y.png" })],
      ADESSO,
    );
    assert.deepEqual(todos, []);
  });
});

describe("ogni riga ha il suo testo", () => {
  it("nessun tipo resta senza etichetta", () => {
    for (const kind of ["senza-nome", "pubblico-senza-verticale", "bozza-ferma", "senza-anteprima"] as const) {
      assert.ok(TODO_LABEL_KEY[kind]?.startsWith("todo."), kind);
    }
  });
});
