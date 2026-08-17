import assert from "node:assert/strict";
import test from "node:test";

import {
  accesso,
  aggiungiRicordo,
  apriCondivisione,
  cerca,
  misura,
  nuovaRaccolta,
  ordina,
  revocaCondivisione,
  togliRicordo,
} from "../src/features/memories/modello-raccolte";

const ricordo = (id: string, titolo: string, creatoIl = 0) => ({ id, titolo, creatoIl });

test("150: una raccolta nasce PRIVATA per costruzione", () => {
  const r = nuovaRaccolta("anna", "Estate 2026");
  assert.equal(r.condivisione, null, "nessun token alla nascita");
  assert.equal(r.elementi.length, 0);
  assert.equal(accesso(r, "anna"), "proprietario");
  assert.equal(accesso(r, "bruno"), "negato", "un estraneo non entra");
  assert.equal(accesso(r, "bruno", "qualunque-token"), "negato");
});

test("150: nessun ricordo entra o esce senza il proprietario", () => {
  const r = nuovaRaccolta("anna", "Estate 2026");
  assert.throws(() => aggiungiRicordo(r, ricordo("a1", "tramonto"), "bruno"), /Solo il proprietario/);
  const conRicordo = aggiungiRicordo(r, ricordo("a1", "tramonto"), "anna");
  assert.equal(conRicordo.elementi.length, 1);
  // aggiungere due volte lo stesso ricordo non lo duplica
  const due = aggiungiRicordo(conRicordo, ricordo("a1", "tramonto"), "anna");
  assert.equal(due.elementi.length, 1);
  assert.throws(() => togliRicordo(conRicordo, "a1", "bruno"), /Solo il proprietario/);
  assert.equal(togliRicordo(conRicordo, "a1", "anna").elementi.length, 0);
});

test("150: la condivisione è un sì esplicito, ed è REVOCABILE sul serio", () => {
  const r = nuovaRaccolta("anna", "Estate 2026");
  // aprire è di anna, non di bruno
  assert.throws(() => apriCondivisione(r, "bruno"), /Solo il proprietario/);
  const aperta = apriCondivisione(r, "anna", 100);
  const token = aperta.condivisione!.token;
  assert.equal(accesso(aperta, "bruno", token), "ospite");
  const revocata = revocaCondivisione(aperta, "anna");
  assert.equal(accesso(revocata, "bruno", token), "negato", "il token vecchio muore con la revoca");
  // riaprire crea un token NUOVO: chi aveva il vecchio link non rientra
  const riaperta = apriCondivisione(revocata, "anna", 200);
  assert.notEqual(riaperta.condivisione!.token, token);
  assert.equal(accesso(riaperta, "bruno", token), "negato");
  assert.equal(accesso(riaperta, "bruno", riaperta.condivisione!.token), "ospite");
});

test("150: ordinare e cercare le raccolte", () => {
  const a = nuovaRaccolta("anna", "Vacanze");
  const b = nuovaRaccolta("anna", "Compleanni");
  const c = nuovaRaccolta("anna", "Casa");
  const piene = [
    aggiungiRicordo(a, ricordo("v1", "mare", 10), "anna"),
    aggiungiRicordo(b, ricordo("c1", "torta", 30), "anna"),
    aggiungiRicordo(c, ricordo("s1", "salotto", 20), "anna"),
  ];
  assert.deepEqual(
    ordina(piene, "alfabetico").map((r) => r.titolo),
    ["Casa", "Compleanni", "Vacanze"],
  );
  assert.deepEqual(
    ordina(piene, "ricordo-piu-recente").map((r) => r.titolo),
    ["Compleanni", "Casa", "Vacanze"],
  );
  // la ricerca trova anche dentro i ricordi…
  assert.deepEqual(
    cerca(piene, "torta").map((r) => r.titolo),
    ["Compleanni"],
  );
  // …e non riporta mai un ricordo da solo
  const trovate = cerca(piene, "mare");
  assert.equal(trovate.length, 1);
  assert.equal(trovate[0]!.titolo, "Vacanze");
});

test("150: l'analytics conta, e non si porta dietro contenuti", () => {
  const misure = misura([
    { tipo: "raccolta-creata", quando: 1 },
    { tipo: "ricordo-aggiunto", quando: 2 },
    { tipo: "ricordo-aggiunto", quando: 3 },
    { tipo: "condivisione-revocata", quando: 4 },
  ]);
  assert.deepEqual(misure, [
    { tipo: "ricordo-aggiunto", volte: 2 },
    { tipo: "condivisione-revocata", volte: 1 },
    { tipo: "raccolta-creata", volte: 1 },
  ]);
  const serializzato = JSON.stringify(misure);
  assert.ok(!serializzato.includes("Estate"), "nessun titolo nelle misure");
  assert.ok(!serializzato.includes("anna"), "nessun nome nelle misure");
});
