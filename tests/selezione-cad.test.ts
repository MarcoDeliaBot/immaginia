// Prove della SELEZIONE A RETTANGOLO, CONVENZIONE CAD (31/7).
//
// Il difetto che queste prove esistono per impedire non è un errore a schermo:
// è una selezione che prende un oggetto in più o in meno. Non lo si vede
// mentre succede — lo si scopre dopo aver spostato il gruppo sbagliato, quando
// non è più chiaro che cosa fosse selezionato. Una regola così si verifica
// contando, mai guardando.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  SOGLIA_VERSO_PX,
  TRATTEGGIO_INTERSEZIONE,
  aggiornaVerso,
  iniziaTrascinamento,
  regoleDelVerso,
  rientraNellaSelezione,
  type Riquadro,
} from "@/features/editor/utils/selezione-cad";

describe("il verso decide la regola", () => {
  it("verso destra è «finestra»", () => {
    const s = aggiornaVerso(iniziaTrascinamento(100), 100 + SOGLIA_VERSO_PX);
    assert.equal(s.verso, "finestra");
  });

  it("verso sinistra è «intersezione»", () => {
    const s = aggiornaVerso(iniziaTrascinamento(100), 100 - SOGLIA_VERSO_PX);
    assert.equal(s.verso, "intersezione");
  });

  it("sotto la soglia non decide: un trascinamento quasi verticale non sfarfalla", () => {
    let s = iniziaTrascinamento(100);
    for (const x of [101, 99, 102, 98, 100.5]) {
      s = aggiornaVerso(s, x);
      assert.equal(s.verso, null, `x=${x} non deve decidere`);
    }
  });

  it("un clic (nessun movimento) resta indeciso, quindi non accende mai «finestra»", () => {
    // Con `fullyContained` acceso, un rettangolo di misura zero non seleziona
    // NIENTE in Fabric: è il motivo per cui la soglia protegge anche il clic.
    const s = aggiornaVerso(iniziaTrascinamento(250), 250);
    assert.equal(s.verso, null);
    assert.equal(regoleDelVerso(s.verso).selectionFullyContained, false);
  });
});

describe("deciso una volta, non cambia più", () => {
  it("tornare indietro col mouse NON ribalta la regola", () => {
    // Si va a destra (finestra), poi si torna ben oltre il punto di partenza.
    // Se il verso seguisse il mouse, qui diventerebbe «intersezione» e gli
    // oggetti sfiorati entrerebbero nella selezione a metà gesto.
    let s = aggiornaVerso(iniziaTrascinamento(100), 300);
    assert.equal(s.verso, "finestra");
    s = aggiornaVerso(s, -500);
    assert.equal(s.verso, "finestra", "il verso non si ribalta");
  });

  it("e vale anche nel senso opposto", () => {
    let s = aggiornaVerso(iniziaTrascinamento(100), -100);
    assert.equal(s.verso, "intersezione");
    s = aggiornaVerso(s, 900);
    assert.equal(s.verso, "intersezione");
  });
});

describe("col dito resta l'intersezione", () => {
  it("nessun movimento lo fa decidere: il verso non è un gesto deliberato", () => {
    let s = iniziaTrascinamento(100, true);
    s = aggiornaVerso(s, 900);
    assert.equal(s.verso, null);
    assert.equal(regoleDelVerso(s.verso).selectionFullyContained, false);
  });
});

describe("l'aspetto del rettangolo dice quale regola è attiva", () => {
  it("la finestra è continua", () => {
    assert.deepEqual(regoleDelVerso("finestra"), {
      selectionFullyContained: true,
      selectionDashArray: [],
    });
  });

  it("l'intersezione è tratteggiata", () => {
    const r = regoleDelVerso("intersezione");
    assert.equal(r.selectionFullyContained, false);
    assert.deepEqual(r.selectionDashArray, TRATTEGGIO_INTERSEZIONE);
  });

  it("indeciso: intersezione (come è sempre stato) e rettangolo CONTINUO", () => {
    // Il tratteggio prima di aver deciso annuncerebbe una regola che potrebbe
    // non essere quella.
    assert.deepEqual(regoleDelVerso(null), {
      selectionFullyContained: false,
      selectionDashArray: [],
    });
  });
});

describe("che cosa prende davvero il rettangolo", () => {
  const selezione: Riquadro = { x1: 0, y1: 0, x2: 100, y2: 100 };
  const dentro: Riquadro = { x1: 10, y1: 10, x2: 40, y2: 40 };
  const aCavallo: Riquadro = { x1: 80, y1: 80, x2: 200, y2: 200 };
  const fuori: Riquadro = { x1: 300, y1: 300, x2: 400, y2: 400 };

  it("finestra: prende solo ciò che è interamente dentro", () => {
    assert.equal(rientraNellaSelezione(dentro, selezione, "finestra"), true);
    assert.equal(rientraNellaSelezione(aCavallo, selezione, "finestra"), false);
    assert.equal(rientraNellaSelezione(fuori, selezione, "finestra"), false);
  });

  it("intersezione: prende anche ciò che è a cavallo", () => {
    assert.equal(rientraNellaSelezione(dentro, selezione, "intersezione"), true);
    assert.equal(rientraNellaSelezione(aCavallo, selezione, "intersezione"), true);
    assert.equal(rientraNellaSelezione(fuori, selezione, "intersezione"), false);
  });

  it("«anche solo sfiorato»: i bordi che si toccano contano", () => {
    // Sono le parole della richiesta di Marco: un oggetto che tocca il bordo
    // per un pixel entra nell'intersezione e resta fuori dalla finestra.
    const sfiorato: Riquadro = { x1: 100, y1: 50, x2: 180, y2: 60 };
    assert.equal(rientraNellaSelezione(sfiorato, selezione, "intersezione"), true);
    assert.equal(rientraNellaSelezione(sfiorato, selezione, "finestra"), false);
  });

  it("le due regole DIFFERISCONO: è tutto il senso della funzione", () => {
    // Se un giorno qualcuno collegasse male le due strade, questa diventa rossa
    // mentre tutte le altre potrebbero restare verdi.
    const conFinestra = [dentro, aCavallo, fuori].filter((o) =>
      rientraNellaSelezione(o, selezione, "finestra"),
    ).length;
    const conIntersezione = [dentro, aCavallo, fuori].filter((o) =>
      rientraNellaSelezione(o, selezione, "intersezione"),
    ).length;
    assert.equal(conFinestra, 1);
    assert.equal(conIntersezione, 2);
  });

  it("indeciso si comporta come l'intersezione", () => {
    assert.equal(rientraNellaSelezione(aCavallo, selezione, null), true);
  });
});
