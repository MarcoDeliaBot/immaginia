import assert from "node:assert/strict";
import test from "node:test";

import { MAX_CHIAVE, decidi, normalizzaChiave } from "../src/lib/idempotenza";

// ─────────────────────────────────────────────────────────────────────────────
// LA REGOLA CHE IMPEDISCE I DOPPIONI (voce 81, 7/8)
//
// Sbagliare qui non da' errore: da' due progetti dove ne serviva uno, e chi li
// vede non sa perche'. Le prove guardano i tre casi, e soprattutto il terzo —
// due chiamate identiche partite nello stesso istante — che e' l'unico in cui
// una versione «quasi giusta» riaprirebbe il difetto per intero.
// ─────────────────────────────────────────────────────────────────────────────

test("una chiave mai vista si serve normalmente", () => {
  assert.equal(decidi({ esiste: false }), "procedi");
});

test("una chiave gia' servita RIPETE la risposta, non rifa' il lavoro", () => {
  assert.equal(decidi({ esiste: true, risultato: '{"id":"p1"}' }), "ripeti");
});

test("⚠️ una chiave prenotata e SENZA risultato non procede: e' in corso", () => {
  // Il caso che riaprirebbe il difetto. Se qui si rispondesse «procedi»,
  // due chiamate simultanee creerebbero due progetti — cioe' esattamente la
  // cosa che questa funzione esiste per impedire.
  assert.equal(decidi({ esiste: true, risultato: null }), "in-corso");
  assert.equal(decidi({ esiste: true }), "in-corso");
  assert.equal(decidi({ esiste: true, risultato: "" }), "in-corso");
});

test("una chiave vuota NON e' una chiave", () => {
  // Trattare "" come chiave valida farebbe scambiare per uguali due richieste
  // diverse: la seconda riceverebbe il progetto della prima senza aver creato
  // niente. Meglio nessuna idempotenza che una che confonde.
  assert.equal(normalizzaChiave(""), null);
  assert.equal(normalizzaChiave("   "), null);
  assert.equal(normalizzaChiave(undefined), null);
  assert.equal(normalizzaChiave(null), null);
  assert.equal(normalizzaChiave(42), null);
  assert.equal(normalizzaChiave({}), null);
});

test("gli spazi ai bordi non fanno due chiavi diverse", () => {
  assert.equal(normalizzaChiave("  abc  "), "abc");
  assert.equal(normalizzaChiave("abc"), normalizzaChiave(" abc "));
});

test("una chiave troppo lunga si rifiuta invece di essere tagliata", () => {
  // Tagliarla creerebbe collisioni fra chiavi diverse che condividono i primi
  // 200 caratteri: due richieste distinte diventerebbero la stessa.
  assert.equal(normalizzaChiave("x".repeat(MAX_CHIAVE)), "x".repeat(MAX_CHIAVE));
  assert.equal(normalizzaChiave("x".repeat(MAX_CHIAVE + 1)), null);
});
