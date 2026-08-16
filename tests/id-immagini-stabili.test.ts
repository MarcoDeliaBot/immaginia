// ─────────────────────────────────────────────────────────────────────────────
// CORREZIONE C2 (voce 131): gli id delle card di /genera-immagini nascono da un
// generatore STABILE (assegnato alla creazione dello scatto), non da
// «lista.length + prompt» — che COLLIDE dopo una rimozione, facendo riusare a
// React (che usa l'id come `key`) il DOM/stato della card sbagliata.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { creaGeneratoreId } from "../src/lib/tenuta-immagini-client";

describe("C2 — id univoci e stabili", () => {
  it("il generatore non ripete MAI un id, nemmeno dopo molte chiamate", () => {
    const gen = creaGeneratoreId();
    const ids = Array.from({ length: 1000 }, () => gen());
    assert.equal(new Set(ids).size, ids.length, "un id ripetuto = due card con la stessa key");
  });

  it("CONTROESEMPIO: «lista.length + prompt» collide dopo una rimozione; il generatore no", () => {
    // La vecchia strategia, modellata come nel componente: id = lunghezza
    // corrente PRIMA dell'inserimento in testa, con prompt costante.
    let vecchia: string[] = [];
    const vecchioAdd = () => { vecchia = [`${vecchia.length}-gatto`, ...vecchia]; };
    vecchioAdd();                    // ["0-gatto"]
    vecchioAdd();                    // ["1-gatto","0-gatto"]
    vecchia = vecchia.slice(0, 1);   // rimuovo la PIU' VECCHIA -> ["1-gatto"]
    vecchioAdd();                    // length=1 -> "1-gatto" -> COLLISIONE
    assert.ok(
      new Set(vecchia).size < vecchia.length,
      "la vecchia strategia DEVE collidere in questo scenario (e' il bug)",
    );

    // Il generatore nuovo, stesso identico scenario: nessuna collisione.
    const gen = creaGeneratoreId();
    let nuova: { id: string }[] = [];
    const nuovoAdd = () => { nuova = [{ id: gen() }, ...nuova]; };
    nuovoAdd();
    nuovoAdd();
    nuova = nuova.slice(0, 1);
    nuovoAdd();
    const ids = nuova.map((x) => x.id);
    assert.equal(new Set(ids).size, ids.length, "gli id assegnati alla creazione non collidono");
  });

  it("gli id gia' assegnati NON cambiano quando la lista muta (stabilita)", () => {
    const gen = creaGeneratoreId();
    const a = { id: gen(), prompt: "gatto" };
    const b = { id: gen(), prompt: "gatto" };
    let lista = [b, a];
    const idAprima = a.id;
    // Rimuovo b e ne aggiungo un altro con lo stesso prompt.
    lista = lista.filter((x) => x !== b);
    lista = [{ id: gen(), prompt: "gatto" }, ...lista];
    assert.equal(a.id, idAprima, "l'id di una card non deve cambiare per la sua vita");
    const ids = lista.map((x) => x.id);
    assert.equal(new Set(ids).size, ids.length, "nessuna collisione dopo rimozione+reinserimento");
  });
});
