import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  auditDisegno,
  canaliDi,
  contrasto,
  corpoEffettivo,
  leggiAudit,
  serializzaAudit,
} from "../src/features/quality/design-audit";

const PAGINA = { larghezza: 1000, altezza: 1000 };
const fondo = (fill: string) => ({
  type: "rect",
  name: "clip",
  left: 0,
  top: 0,
  width: 1000,
  height: 1000,
  fill,
});
const testo = (fill: string, fontSize: number, extra: Record<string, unknown> = {}) => ({
  type: "textbox",
  left: 100,
  top: 100,
  width: 400,
  height: 60,
  fill,
  fontSize,
  ...extra,
});
const disegno = (objects: unknown[]) => JSON.stringify({ objects });
const esito = (json: unknown, id: string, opzioni = PAGINA) =>
  auditDisegno(json, opzioni).controlli.find((c) => c.id === id);

describe("Motore qualità · i colori e il contrasto", () => {
  it("legge le forme di colore che Fabric produce davvero", () => {
    assert.deepEqual(canaliDi("#fff"), [255, 255, 255]);
    assert.deepEqual(canaliDi("#FF0000"), [255, 0, 0]);
    assert.deepEqual(canaliDi("rgba(0,0,0,0.5)"), [0, 0, 0]);
    assert.equal(canaliDi("transparent"), null);
    assert.equal(canaliDi(undefined), null);
  });

  it("calcola il contrasto WCAG", () => {
    assert.equal(contrasto("#000000", "#ffffff"), 21);
    assert.equal(contrasto("#ffffff", "#ffffff"), 1);
  });

  it("torna null quando uno dei due non è un colore pieno", () => {
    // Un testo sopra una foto non si giudica da qui: un numero inventato
    // sarebbe peggio di un numero mancante.
    assert.equal(contrasto("#000", undefined), null);
  });
});

describe("Motore qualità · testo leggibile", () => {
  it("promuove un testo grande e ben staccato", () => {
    const c = esito(disegno([fondo("#ffffff"), testo("#111111", 48)]), "testo");
    assert.equal(c?.esito, "ok");
  });

  it("boccia il testo troppo piccolo PER QUEL FOGLIO", () => {
    // 8pt su un foglio da 1000px sono un capello: la soglia è relativa, perché
    // 8pt su un biglietto da visita si leggono benissimo.
    const c = esito(disegno([fondo("#ffffff"), testo("#111111", 8)]), "testo");
    assert.equal(c?.esito, "warn");
    assert.equal(c?.quante, 1);
  });

  it("tiene conto dell'ingrandimento, non del solo fontSize", () => {
    // Un 8pt scalato ×4 si vede: giudicare `fontSize` da solo lo boccerebbe.
    const c = esito(
      disegno([fondo("#ffffff"), testo("#111111", 8, { scaleY: 4 })]),
      "testo",
    );
    assert.equal(c?.esito, "ok");
    assert.equal(corpoEffettivo({ fontSize: 8, scaleY: 4 }), 32);
  });

  it("boccia il grigio chiaro su bianco, che è il caso vero", () => {
    const c = esito(disegno([fondo("#ffffff"), testo("#bbbbbb", 48)]), "testo");
    assert.equal(c?.esito, "warn");
  });

  it("usa lo sfondo VERO, non il bianco: bianco su nero va bene", () => {
    // Senza leggere il fondo, un titolo bianco su pagina nera risulterebbe
    // illeggibile — cioè il contrario della verità.
    const c = esito(disegno([fondo("#000000"), testo("#ffffff", 48)]), "testo");
    assert.equal(c?.esito, "ok");
  });

  it("senza testi il controllo non compare", () => {
    const controlli = auditDisegno(
      disegno([fondo("#fff"), { type: "rect", left: 100, top: 100, width: 200, height: 200, fill: "#f00" }]),
      PAGINA,
    ).controlli;
    assert.equal(controlli.some((c) => c.id === "testo"), false);
  });
});

describe("Motore qualità · colori, brand, margini, risoluzione", () => {
  it("oltre sei tinte segnala: non è più una tavolozza", () => {
    const tinte = ["#111", "#222", "#333", "#444", "#555", "#666", "#777"].map((fill, i) => ({
      type: "rect",
      left: 100 + i,
      top: 100,
      width: 50,
      height: 50,
      fill,
    }));
    assert.equal(esito(disegno([fondo("#fff"), ...tinte]), "colori")?.esito, "warn");
  });

  it("il controllo «brand» non esiste senza un Brand Kit", () => {
    // Senza termine di paragone non si inventa un verdetto: a valle resterà
    // «Non verificato», che è la stessa scelta di sempre.
    const senza = auditDisegno(disegno([fondo("#fff"), testo("#000", 40)]), PAGINA);
    assert.equal(senza.controlli.some((c) => c.id === "brand"), false);
  });

  it("basta UN colore del kit: non è un divieto di usarne altri", () => {
    const json = disegno([
      fondo("#ffffff"),
      { type: "rect", left: 100, top: 100, width: 50, height: 50, fill: "#8b1a1a" },
      { type: "rect", left: 200, top: 100, width: 50, height: 50, fill: "#123456" },
    ]);
    const con = auditDisegno(json, { ...PAGINA, coloriBrand: ["#8b1a1a"] });
    assert.equal(con.controlli.find((c) => c.id === "brand")?.esito, "ok");
    const senzaMatch = auditDisegno(json, { ...PAGINA, coloriBrand: ["#00ff00"] });
    assert.equal(senzaMatch.controlli.find((c) => c.id === "brand")?.esito, "warn");
  });

  it("segnala chi esce dal foglio, ma non lo sfondo a pagina piena", () => {
    // Lo sfondo esce APPOSTA: è la ragione per cui esiste.
    const soloFondo = esito(disegno([fondo("#fff"), testo("#000", 40)]), "margini");
    assert.equal(soloFondo?.esito, "ok");
    const fuori = esito(
      disegno([fondo("#fff"), { type: "rect", left: -40, top: 100, width: 200, height: 100, fill: "#f00" }]),
      "margini",
    );
    assert.equal(fuori?.esito, "warn");
  });

  it("segnala le immagini ingrandite oltre i loro pixel", () => {
    const sgranata = esito(
      disegno([fondo("#fff"), { type: "image", left: 100, top: 100, width: 200, height: 200, scaleX: 2, scaleY: 2 }]),
      "risoluzione",
    );
    assert.equal(sgranata?.esito, "warn");
    const giusta = esito(
      disegno([fondo("#fff"), { type: "image", left: 100, top: 100, width: 200, height: 200, scaleX: 1, scaleY: 1 }]),
      "risoluzione",
    );
    assert.equal(giusta?.esito, "ok");
  });
});

describe("Motore qualità · non lancia mai, e non inventa", () => {
  it("JSON vuoto o rotto: nessun controllo, non «va tutto bene»", () => {
    assert.deepEqual(auditDisegno("", PAGINA).controlli, []);
    assert.deepEqual(auditDisegno("{ rotto", PAGINA).controlli, []);
    assert.deepEqual(auditDisegno(null, PAGINA).controlli, []);
    assert.deepEqual(auditDisegno(disegno([]), PAGINA).controlli, []);
  });

  it("legge anche i progetti a più pagine", () => {
    const deck = JSON.stringify({
      v: 2,
      pages: [{ id: "p1", json: disegno([fondo("#ffffff"), testo("#111111", 48)]) }],
    });
    assert.equal(esito(deck, "testo")?.esito, "ok");
  });
});

describe("Motore qualità · il verdetto si salva e si rilegge", () => {
  it("andata e ritorno senza perdere niente", () => {
    const audit = auditDisegno(
      disegno([fondo("#ffffff"), testo("#bbbbbb", 8)]),
      PAGINA,
    );
    const riletto = leggiAudit(serializzaAudit(audit));
    assert.deepEqual(riletto, audit);
  });

  it("resta piccolo: si salva accanto al progetto, non al posto suo", () => {
    // Il disegno pesa; il verdetto deve pesare decine di byte, altrimenti
    // tornerebbe il problema di egress che ha svuotato la quota il 26/7.
    const audit = auditDisegno(disegno([fondo("#fff"), testo("#000", 40)]), PAGINA);
    assert.ok(serializzaAudit(audit).length < 200);
  });

  it("un valore rovinato dà null, non un'eccezione", () => {
    assert.equal(leggiAudit("non json"), null);
    assert.equal(leggiAudit(""), null);
    assert.equal(leggiAudit(JSON.stringify({ v: 99, c: [] })), null);
  });
});
