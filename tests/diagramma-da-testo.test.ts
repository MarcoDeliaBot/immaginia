import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  MAX_NODI,
  MAX_TESTO,
  misuraNodo,
  validaSchemaDiagramma,
} from "@/features/editor/utils/diagramma-da-testo";

// ⚠️ SI ASSERISCE IL **MOTIVO**, NON IL RIFIUTO.
// Una prova che pretende «ha rifiutato» resta verde anche quando la funzione
// rifiuta per la ragione sbagliata — cioè quando il difetto c'è ed è un altro.
// È la lezione del 27/7 sul proxy immagini, che leggeva 403 e non guardava
// quale 403. Qui i motivi sono enumerati apposta per poterli pretendere.
const rifiuto = (grezzo: unknown) => {
  const esito = validaSchemaDiagramma(grezzo);
  assert.equal(esito.ok, false, "doveva rifiutare");
  return esito.ok ? "" : esito.motivo;
};
const accetta = (grezzo: unknown) => {
  const esito = validaSchemaDiagramma(grezzo);
  assert.equal(esito.ok, true, "doveva accettare");
  if (!esito.ok) throw new Error("irraggiungibile");
  return esito;
};

const nodo = (id: string, testo = id, tipo = "processo") => ({ id, testo, tipo });

describe("il formato intermedio dei diagrammi", () => {
  it("accetta nodi e archi ben formati e li restituisce normalizzati", () => {
    const esito = accetta({
      nodi: [nodo("a", "Carica la foto", "inizio"), nodo("b", "Salva")],
      archi: [{ da: "a", a: "b", etichetta: "sì" }],
    });
    assert.equal(esito.schema.nodi.length, 2);
    assert.equal(esito.schema.nodi[0].tipo, "inizio");
    assert.deepEqual(esito.schema.archi, [{ da: "a", a: "b", etichetta: "sì" }]);
    assert.deepEqual(esito.scartati, []);
  });

  it("gli archi possono mancare del tutto: un diagramma di una casella e' legittimo", () => {
    const esito = accetta({ nodi: [nodo("solo", "Un passo solo")] });
    assert.deepEqual(esito.schema.archi, []);
  });

  // ── I RIFIUTI, uno per motivo ───────────────────────────────────────────
  it("rifiuta quello che non e' un oggetto con dentro dei nodi", () => {
    assert.equal(rifiuto(null), "non-e-un-oggetto");
    assert.equal(rifiuto("nodi: a -> b"), "non-e-un-oggetto");
    assert.equal(rifiuto([{ id: "a" }]), "non-e-un-oggetto");
    assert.equal(rifiuto({ archi: [] }), "non-e-un-oggetto");
    assert.equal(rifiuto({ nodi: "a,b" }), "non-e-un-oggetto");
    assert.equal(rifiuto({ nodi: ["a"] }), "non-e-un-oggetto");
  });

  it("rifiuta un diagramma senza nemmeno una casella", () => {
    assert.equal(rifiuto({ nodi: [], archi: [] }), "nessun-nodo");
  });

  it("rifiuta oltre il tetto: un diagramma che nessuno legge non e' un risultato", () => {
    const tanti = Array.from({ length: MAX_NODI + 1 }, (_, i) => nodo(`n${i}`));
    assert.equal(rifiuto({ nodi: tanti }), "troppi-nodi");
    // e il tetto esatto passa: il confine e' <=, non <
    assert.equal(
      accetta({ nodi: tanti.slice(0, MAX_NODI) }).schema.nodi.length,
      MAX_NODI,
    );
  });

  it("rifiuta gli id ripetuti, perche' la freccia finirebbe sulla casella sbagliata", () => {
    assert.equal(
      rifiuto({ nodi: [nodo("a", "Primo"), nodo("a", "Secondo")] }),
      "id-duplicato",
    );
  });

  it("rifiuta una casella senza testo, e una senza id", () => {
    assert.equal(rifiuto({ nodi: [{ id: "a", testo: "   " }] }), "testo-mancante");
    assert.equal(rifiuto({ nodi: [{ testo: "Senza id" }] }), "testo-mancante");
  });

  // ── LE RIPARAZIONI, che NON rifiutano ───────────────────────────────────
  it("un tipo sconosciuto ripiega su «processo» invece di far cadere tutto", () => {
    const esito = accetta({ nodi: [nodo("a", "Azione", "azione-strana")] });
    assert.equal(esito.schema.nodi[0].tipo, "processo");
  });

  it("il testo lunghissimo si accorcia, non fa cadere il diagramma", () => {
    const esito = accetta({ nodi: [nodo("a", "x".repeat(MAX_TESTO + 50))] });
    assert.equal(esito.schema.nodi[0].testo.length, MAX_TESTO);
  });

  // ── GLI SCARTI: si buttano E SI DICONO ──────────────────────────────────
  it("scarta la freccia che punta a una casella che non esiste, e lo dichiara", () => {
    const esito = accetta({
      nodi: [nodo("a"), nodo("b")],
      archi: [
        { da: "a", a: "b" },
        { da: "a", a: "fantasma" },
      ],
    });
    assert.equal(esito.schema.archi.length, 1, "resta solo la freccia buona");
    assert.equal(esito.scartati.length, 1);
    assert.equal(esito.scartati[0].motivo, "arco-verso-il-nulla");
    // La descrizione serve a chi legge: dice QUALE freccia e' caduta.
    assert.match(esito.scartati[0].descrizione, /fantasma/);
  });

  it("scarta la freccia da una casella a se' stessa: non ha geometria", () => {
    const esito = accetta({ nodi: [nodo("a", "Ciclo")], archi: [{ da: "a", a: "a" }] });
    assert.deepEqual(esito.schema.archi, []);
    assert.equal(esito.scartati[0].motivo, "arco-su-se-stesso");
  });

  it("scarta la freccia ripetuta, e tiene la prima", () => {
    const esito = accetta({
      nodi: [nodo("a"), nodo("b")],
      archi: [
        { da: "a", a: "b", etichetta: "sì" },
        { da: "a", a: "b", etichetta: "no" },
      ],
    });
    assert.equal(esito.schema.archi.length, 1);
    assert.equal(esito.schema.archi[0].etichetta, "sì");
    assert.equal(esito.scartati[0].motivo, "arco-ripetuto");
  });

  it("un arco al contrario NON e' un doppione: a→b e b→a convivono", () => {
    const esito = accetta({
      nodi: [nodo("a"), nodo("b")],
      archi: [
        { da: "a", a: "b" },
        { da: "b", a: "a" },
      ],
    });
    assert.equal(esito.schema.archi.length, 2);
    assert.deepEqual(esito.scartati, []);
  });

  it("l'etichetta vuota non diventa una chiave vuota sull'arco", () => {
    const esito = accetta({
      nodi: [nodo("a"), nodo("b")],
      archi: [{ da: "a", a: "b", etichetta: "   " }],
    });
    assert.deepEqual(esito.schema.archi, [{ da: "a", a: "b" }]);
  });
});

describe("la misura di una casella", () => {
  it("una decisione parte con la sua forma, non con quella del processo", () => {
    const decisione = misuraNodo({ id: "d", testo: "Ok?", tipo: "decisione" });
    const processo = misuraNodo({ id: "p", testo: "Ok?", tipo: "processo" });
    assert.notEqual(decisione.width, processo.width);
  });

  it("il testo lungo alza la casella invece di uscire dal bordo", () => {
    const corta = misuraNodo({ id: "a", testo: "Salva", tipo: "processo" });
    const lunga = misuraNodo({
      id: "b",
      testo: "Verifica il formato del file e poi calcola il totale",
      tipo: "processo",
    });
    assert.ok(
      lunga.height > corta.height,
      `la casella lunga (${lunga.height}) doveva essere piu' alta di ${corta.height}`,
    );
    // La larghezza NON cambia: due caselle di larghezza diversa nello stesso
    // livello fanno sembrare il diagramma storto.
    assert.equal(lunga.width, corta.width);
  });

  it("nessuna casella scende sotto la misura del catalogo", () => {
    const minima = misuraNodo({ id: "a", testo: "Sì", tipo: "processo" });
    assert.ok(minima.height >= 80);
  });
});
