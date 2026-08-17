import assert from "node:assert/strict";
import test from "node:test";

import {
  applica,
  conferma,
  suggerisciPer,
} from "../src/features/editor/utils/ai-canvas";

const formato = { larghezza: 1080, altezza: 1080 };

test("153: su una tela senza titolo il primo suggerimento è il titolo, a LIVELLO VERO", () => {
  const tela = {
    formato,
    oggetti: [
      { id: "foto", tipo: "immagine" as const, x: 100, y: 100, larghezza: 400, altezza: 300 },
    ],
  };
  const suggerimenti = suggerisciPer(tela);
  const delTitolo = suggerimenti.find((s) => s.id === "sug-titolo")!;
  assert.ok(delTitolo, "la tela senza titolo riceve il suggerimento titolo");
  const livello = delTitolo.livelli[0]!;
  assert.equal(livello.tipo, "titolo");
  assert.ok(livello.testo !== undefined && livello.testo.length > 0);
  assert.ok(livello.dimensioneFont !== undefined, "il livello nasce modificabile: ha la sua misura");
  assert.equal(delTitolo.costo, 0, "composizione locale: nessun motore a consumo");
  // ogni suggerimento ha una descrizione che dice cosa fa: è quella che legge chi non vede
  for (const s of suggerimenti) {
    assert.ok(s.descrizione.length > 10, `il suggerimento ${s.id} si descrive`);
  }
});

test("153: ciò che esce dal formato viene RIPOSTO DENTRO, non tagliato", () => {
  const tela = {
    formato,
    oggetti: [
      { id: "titolo", tipo: "titolo" as const, x: 0, y: 0, larghezza: 800, altezza: 90, testo: "Titolo" },
      { id: "fuori", tipo: "immagine" as const, x: 900, y: 1000, larghezza: 400, altezza: 300 },
    ],
  };
  const dentro = suggerisciPer(tela).find((s) => s.id === "sug-dentro")!;
  assert.ok(dentro, "l'oggetto fuori dal formato genera il suggerimento");
  const riposto = dentro.livelli.find((l) => l.id === "fuori")!;
  assert.ok(riposto.x + riposto.larghezza <= formato.larghezza);
  assert.ok(riposto.y + riposto.altezza <= formato.altezza);
  assert.equal(riposto.larghezza, 400, "l'oggetto non viene scalato per farlo entrare: si sposta e basta");
});

test("153: l'assistente propone, la persona conferma — o non si applica", () => {
  const tela = { formato, oggetti: [] };
  const proposto = suggerisciPer(tela)[0]!;
  assert.equal(proposto.confermato, false, "un suggerimento nasce NON confermato");
  assert.throws(() => applica(tela, proposto), /non confermato/);
  const esito = applica(tela, conferma(proposto as typeof proposto & { confermato: false }));
  assert.ok(esito.tela.oggetti.length > 0, "confermato, si applica");
});

test("153: l'undo è UNO e riporta la tela com'era", () => {
  const tela = {
    formato,
    oggetti: [
      { id: "titolo", tipo: "titolo" as const, x: 0, y: 0, larghezza: 800, altezza: 90, testo: "Titolo" },
      { id: "fuori", tipo: "immagine" as const, x: 900, y: 1000, larghezza: 400, altezza: 300 },
    ],
  };
  // un suggerimento di riposizionamento…
  const riposiziona = suggerisciPer(tela).find((s) => s.id === "sug-dentro")!;
  const esito1 = applica(tela, conferma(riposiziona));
  assert.deepEqual(esito1.annulla(), tela, "il riposizionamento si annulla in una chiamata");
  // …e uno che aggiunge livelli
  const telaConTitoloDentro = esito1.tela;
  const aggiuntivo = suggerisciPer(telaConTitoloDentro).find((s) => s.gesto === "aggiungi");
  if (aggiuntivo) {
    const esito2 = applica(telaConTitoloDentro, conferma(aggiuntivo));
    const tornata = esito2.annulla();
    assert.deepEqual(tornata, telaConTitoloDentro, "l'aggiunta si annulla in una chiamata, senza toccare il resto");
  }
});

test("153: il confronto prima/dopo fa parte del gesto", () => {
  const tela = { formato, oggetti: [] };
  const proposto = suggerisciPer(tela)[0]!;
  const esito = applica(tela, conferma(proposto as typeof proposto & { confermato: false }));
  assert.deepEqual(esito.prima, []);
  assert.deepEqual(esito.dopo, ["ai-titolo"]);
  // e i livelli restano SEPARATI: nessun suggerimento cuoce più oggetti in uno
  for (const s of suggerisciPer(tela)) {
    for (const l of s.livelli) {
      assert.ok(["titolo", "sottotitolo", "corpo", "forma", "immagine"].includes(l.tipo));
      assert.ok(l.larghezza > 0 && l.altezza > 0, "un livello proposto ha una geometria sua");
    }
  }
});

test("153: i suggerimenti sono deterministici — stessa tela, stessa lista", () => {
  const tela = {
    formato,
    oggetti: [
      { id: "a", tipo: "immagine" as const, x: 1200, y: 1200, larghezza: 300, altezza: 200 },
    ],
  };
  assert.deepEqual(suggerisciPer(tela), suggerisciPer(tela));
});
