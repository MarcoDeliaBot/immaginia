import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  PROJECT_ROLES,
  PROJECT_STAGES,
  STAGE_LABELS,
  actionForTransition,
  can,
  canChangeRole,
  canMoveStage,
  canRemoveMember,
  groupByStage,
  isProjectRole,
  isProjectStage,
  nextStages,
} from "../src/lib/project-workflow";

describe("ruoli di progetto", () => {
  it("chi esegue non approva: il redattore non può approvare", () => {
    // È il principio del flusso: se l'autore approva sé stesso, l'approvazione
    // non esiste, esiste un pulsante.
    assert.equal(can("editor", "edit"), true);
    assert.equal(can("editor", "submit"), true);
    assert.equal(can("editor", "approve"), false);
  });

  it("l'approvatore approva ma non modifica il canvas", () => {
    assert.equal(can("approver", "approve"), true);
    assert.equal(can("approver", "edit"), false);
  });

  it("il commentatore può solo vedere e commentare", () => {
    assert.deepEqual(
      (["view", "comment", "edit", "submit", "approve", "manageMembers"] as const)
        .filter((action) => can("commenter", action)),
      ["view", "comment"],
    );
  });

  it("solo il proprietario gestisce il team", () => {
    for (const role of PROJECT_ROLES) {
      assert.equal(can(role, "manageMembers"), role === "owner", role);
    }
  });

  it("senza ruolo non si può nulla", () => {
    for (const action of ["view", "comment", "edit", "approve"] as const) {
      assert.equal(can(null, action), false);
    }
  });

  it("riconosce ruoli e colonne validi, rifiuta il resto", () => {
    assert.equal(isProjectRole("owner"), true);
    assert.equal(isProjectRole("admin"), false);
    assert.equal(isProjectStage("revisione"), true);
    // «pubblicato» e' diventato uno stato VERO il 30/7: qui serviva un esempio
    // di stato inesistente, e questo non lo e' piu'.
    assert.equal(isProjectStage("pubblicato"), true);
    assert.equal(isProjectStage("archiviato"), false);
  });
});

describe("pubblicato (30/7)", () => {
  it("SI PUBBLICA SOLO CIO' CHE E' STATO APPROVATO", () => {
    // Pubblicare qualcosa che nessuno ha approvato e' esattamente il difetto
    // che questo flusso esiste per impedire.
    assert.equal(canMoveStage({ from: "revisione", to: "pubblicato", role: "owner" }).allowed, false);
    assert.equal(canMoveStage({ from: "bozza", to: "pubblicato", role: "owner" }).allowed, false);
    assert.equal(canMoveStage({ from: "approvato", to: "pubblicato", role: "owner" }).allowed, true);
  });

  it("pubblicare pretende `approve`, non `submit`", () => {
    // Mettere una cosa davanti ai clienti e' l'atto piu' irreversibile del
    // flusso: non puo' pesare meno che dire «va bene».
    assert.equal(actionForTransition("approvato", "pubblicato"), "approve");
    assert.equal(actionForTransition("pubblicato", "lavorazione"), "approve");
    assert.equal(
      canMoveStage({ from: "approvato", to: "pubblicato", role: "editor" }).allowed,
      false,
    );
  });

  it("da pubblicato si torna a lavorazione, non in coda di approvazione", () => {
    assert.equal(canMoveStage({ from: "pubblicato", to: "lavorazione", role: "owner" }).allowed, true);
    assert.equal(canMoveStage({ from: "pubblicato", to: "revisione", role: "owner" }).allowed, false);
  });
});

describe("passaggi di stato", () => {
  it("una bozza non può saltare direttamente ad approvato", () => {
    const check = canMoveStage({ from: "bozza", to: "approvato", role: "owner" });
    assert.equal(check.allowed, false);
    assert.match(check.reason ?? "", /revisione/i);
  });

  it("il percorso normale funziona per chi ha i ruoli giusti", () => {
    assert.equal(canMoveStage({ from: "bozza", to: "lavorazione", role: "editor" }).allowed, true);
    assert.equal(canMoveStage({ from: "lavorazione", to: "revisione", role: "editor" }).allowed, true);
    // ⚠️ Dal 4/8 il percorso passa dal CONTROLLO TESTI: questa prova diceva
    // «revisione → approvato», ed e' stata aggiornata insieme alla regola.
    assert.equal(canMoveStage({ from: "revisione", to: "controlloTesti", role: "editor" }).allowed, true);
    assert.equal(canMoveStage({ from: "controlloTesti", to: "approvato", role: "approver" }).allowed, true);
  });

  it("il redattore manda in revisione ma non oltre", () => {
    assert.equal(canMoveStage({ from: "revisione", to: "approvato", role: "editor" }).allowed, false);
  });

  it("riaprire un approvato è un'azione da approvatore", () => {
    assert.equal(actionForTransition("approvato", "lavorazione"), "approve");
    assert.equal(canMoveStage({ from: "approvato", to: "lavorazione", role: "editor" }).allowed, false);
    assert.equal(canMoveStage({ from: "approvato", to: "lavorazione", role: "approver" }).allowed, true);
  });

  it("da approvato non si torna in bozza né in revisione", () => {
    for (const to of ["bozza", "revisione"] as const) {
      assert.equal(canMoveStage({ from: "approvato", to, role: "owner" }).allowed, false);
    }
  });

  it("restare fermi non è un passaggio", () => {
    for (const stage of PROJECT_STAGES) {
      assert.equal(canMoveStage({ from: stage, to: stage, role: "owner" }).allowed, false);
    }
  });

  it("ogni rifiuto ha una spiegazione leggibile", () => {
    const refusals = [
      canMoveStage({ from: "bozza", to: "approvato", role: "owner" }),
      canMoveStage({ from: "revisione", to: "approvato", role: "editor" }),
      canMoveStage({ from: "bozza", to: "bozza", role: "owner" }),
    ];
    for (const refusal of refusals) {
      assert.equal(refusal.allowed, false);
      assert.ok((refusal.reason ?? "").length > 10, refusal.reason);
    }
  });

  it("nextStages mostra solo ciò che quel ruolo può davvero fare", () => {
    assert.deepEqual(nextStages("revisione", "editor").sort(), ["controlloTesti", "lavorazione"]);
    // Un approvatore non muove il lavoro dentro la lavorazione: approva, e da
    // `revisione` non c'e' ancora niente da approvare — il testo non e' passato.
    assert.deepEqual(nextStages("revisione", "approver"), []);
    assert.deepEqual(nextStages("controlloTesti", "approver"), ["approvato"]);
    assert.deepEqual(nextStages("revisione", "owner").sort(), ["controlloTesti", "lavorazione"]);
    assert.deepEqual(nextStages("bozza", "commenter"), []);
  });
});

describe("gestione del team", () => {
  it("il proprietario non si rimuove: il progetto resterebbe senza guida", () => {
    const check = canRemoveMember({ actorRole: "owner", targetRole: "owner" });
    assert.equal(check.allowed, false);
    assert.match(check.reason ?? "", /proprietario/i);
  });

  it("solo il proprietario rimuove o cambia ruolo", () => {
    assert.equal(canRemoveMember({ actorRole: "owner", targetRole: "editor" }).allowed, true);
    assert.equal(canRemoveMember({ actorRole: "editor", targetRole: "commenter" }).allowed, false);
    assert.equal(canRemoveMember({ actorRole: "approver", targetRole: "editor" }).allowed, false);
  });

  it("la proprietà non si assegna dal pannello dei ruoli", () => {
    assert.equal(
      canChangeRole({ actorRole: "owner", targetRole: "editor", nextRole: "owner" }).allowed,
      false,
    );
    assert.equal(
      canChangeRole({ actorRole: "owner", targetRole: "editor", nextRole: "approver" }).allowed,
      true,
    );
  });
});

describe("board", () => {
  it("raggruppa mantenendo l'ordine del lavoro", () => {
    const groups = groupByStage([
      { id: "1", name: "A", stage: "approvato", updatedAt: "" },
      { id: "2", name: "B", stage: "bozza", updatedAt: "" },
      { id: "3", name: "C", stage: "bozza", updatedAt: "" },
    ]);
    assert.deepEqual(groups.map((g) => g.stage), [...PROJECT_STAGES]);
    assert.equal(groups[0].projects.length, 2); // bozza
    // ⚠️ Indice 4, non 3: «controllo testi» si e' inserita prima di «approvato».
    assert.equal(groups[4].projects.length, 1); // approvato
    assert.equal(groups[1].projects.length, 0); // colonna vuota, ma presente
  });

  it("una colonna vuota resta visibile: la board mostra il flusso intero", () => {
    const groups = groupByStage([]);
    assert.equal(groups.length, PROJECT_STAGES.length);
    assert.ok(groups.every((group) => group.label.length > 0));
  });
});

// ═══ CONTROLLO TESTI (4/8, richiesta di Marco) ═══════════════════════════════
//
// Era l'unica delle cinque colonne chieste il 26/7 mai costruita. Queste prove
// guardano la cosa che la rende utile: che NON SI SALTI. Una colonna che si può
// scavalcare è una decorazione, ed è lo stesso ragionamento già applicato alla
// revisione — se da `bozza` si potesse andare in `approvato`, la revisione
// sarebbe facoltativa e quindi inutile.
describe("controllo testi", () => {
  it("dopo la revisione si passa DI QUI, non dritti in approvato", () => {
    assert.equal(
      canMoveStage({ from: "revisione", to: "approvato", role: "owner" }).allowed,
      false,
      "saltare il controllo testi lo renderebbe facoltativo",
    );
    assert.equal(
      canMoveStage({ from: "revisione", to: "controlloTesti", role: "owner" }).allowed,
      true,
    );
  });

  it("da qui si approva, e approvare resta un atto da approvatore", () => {
    assert.equal(
      canMoveStage({ from: "controlloTesti", to: "approvato", role: "approver" }).allowed,
      true,
    );
    // ⚠️ Il principio del file: chi esegue non approva. Un redattore porta il
    // lavoro fin qui e si ferma.
    assert.equal(
      canMoveStage({ from: "controlloTesti", to: "approvato", role: "editor" }).allowed,
      false,
    );
  });

  it("si rimanda a chi scrive, non alla revisione appena fatta", () => {
    assert.equal(
      canMoveStage({ from: "controlloTesti", to: "lavorazione", role: "editor" }).allowed,
      true,
    );
    assert.equal(
      canMoveStage({ from: "controlloTesti", to: "revisione", role: "owner" }).allowed,
      false,
      "rifare la stessa revisione sullo stesso testo è un giro a vuoto",
    );
  });

  it("la colonna sta fra revisione e approvato, e ha un'etichetta", () => {
    // ⚠️ Si confrontano le POSIZIONI e non l'array: `PROJECT_STAGES` è un tuple
    // `as const`, e in modalità strict un readonly non è deep-equal a un array
    // normale. La prova vuole dire «sta in mezzo», e così lo dice davvero.
    const i = (s: string) => (PROJECT_STAGES as readonly string[]).indexOf(s);
    assert.equal(i("controlloTesti"), i("revisione") + 1);
    assert.equal(i("approvato"), i("controlloTesti") + 1);
    assert.equal(STAGE_LABELS.controlloTesti, "Controllo testi");
  });
});
