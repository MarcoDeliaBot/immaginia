import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  CONTRASTO_MINIMO_HERO,
  CORPO_MINIMO_HERO,
  FOCALE_CENTRO,
  controllaFocale,
  focaleValida,
  osservazioniLeggibilita,
  ritaglioCentrato,
  zonaSicura,
  type OggettoDaControllare,
} from "@/features/hero/zone-sicure";
import {
  SCHERMI_ANTEPRIMA,
  ritagliPerSchermo,
  ritaglioPeggiore,
} from "@/features/hero/anteprima-responsive";

const SHOPIFY_DESKTOP = { w: 1600, h: 500 };
const ARTICOLO = { w: 1600, h: 900 };

describe("il ritaglio centrato", () => {
  it("toglie larghezza quando il contenitore e' piu' stretto del foglio", () => {
    // 1600×500 dentro un 1:1: resta un quadrato alto quanto il foglio.
    const r = ritaglioCentrato(SHOPIFY_DESKTOP, 1);
    assert.deepEqual(r, { left: 550, top: 0, width: 500, height: 500 });
  });

  it("toglie altezza quando il contenitore e' piu' largo del foglio", () => {
    // 1600×900 dentro un 21:9: resta tutta la larghezza e meno altezza.
    const r = ritaglioCentrato(ARTICOLO, 21 / 9);
    assert.equal(r.width, 1600);
    assert.ok(r.height < 900 && r.height > 600, `altezza inattesa: ${r.height}`);
    assert.equal(r.left, 0);
  });

  it("non ritaglia niente quando il rapporto combacia", () => {
    const r = ritaglioCentrato(ARTICOLO, 16 / 9);
    assert.deepEqual(r, { left: 0, top: 0, width: 1600, height: 900 });
  });
});

describe("la zona sicura", () => {
  it("e' centrata, sempre", () => {
    for (const piattaforma of ["web", "social", "shopify"] as const) {
      const z = zonaSicura(ARTICOLO, piattaforma);
      assert.equal(
        z.left * 2 + z.width,
        ARTICOLO.w,
        `${piattaforma}: non e' centrata in orizzontale`,
      );
      assert.equal(z.top * 2 + z.height, ARTICOLO.h, `${piattaforma}: non e' centrata in verticale`);
    }
  });

  it("su Shopify e' la piu' stretta: quel tema ritaglia dal panoramico al verticale", () => {
    const shopify = zonaSicura(SHOPIFY_DESKTOP, "shopify");
    const web = zonaSicura(SHOPIFY_DESKTOP, "web");
    assert.ok(
      shopify.width < web.width,
      `shopify ${shopify.width} doveva essere piu' stretta di web ${web.width}`,
    );
    // Il ritaglio 4:5 su un foglio alto 500 lascia 400 px di larghezza.
    assert.equal(shopify.width, 400);
  });

  it("non e' mai piu' grande del foglio", () => {
    const z = zonaSicura(ARTICOLO, "social");
    assert.ok(z.width <= ARTICOLO.w && z.height <= ARTICOLO.h);
  });
});

describe("il punto focale", () => {
  it("al centro sopravvive a tutto: e' il valore di partenza per questo", () => {
    const esito = controllaFocale(FOCALE_CENTRO, SHOPIFY_DESKTOP, "shopify");
    assert.equal(esito.dentro, true);
    assert.equal(esito.scostamentoX, 0);
  });

  it("in un angolo e' fuori, e dice DI QUANTO e da che parte", () => {
    const esito = controllaFocale({ x: 0, y: 0.5 }, SHOPIFY_DESKTOP, "shopify");
    assert.equal(esito.dentro, false);
    // La zona sicura e' larga 400 e comincia a 600: un punto a x=0 e' 600 px
    // a sinistra del bordo. Il segno dice la direzione.
    assert.equal(esito.scostamentoX, -600);
    assert.equal(esito.scostamentoY, 0, "in verticale e' dentro, e non va segnalato");
  });

  it("rifiuta un punto che non e' un punto del foglio", () => {
    assert.equal(focaleValida({ x: 0.5, y: 0.5 }), true);
    assert.equal(focaleValida({ x: 1.5, y: 0.5 }), false);
    assert.equal(focaleValida({ x: -0.1, y: 0 }), false);
    assert.equal(focaleValida({ x: Number.NaN, y: 0 }), false);
    assert.equal(focaleValida(null), false);
    assert.equal(focaleValida({ x: "0.5", y: 0.5 }), false);
  });
});

describe("il controllo di leggibilita'", () => {
  const dentro = zonaSicura(ARTICOLO, "web");
  const riquadroDentro = {
    left: dentro.left + 10,
    top: dentro.top + 10,
    width: 200,
    height: 60,
  };

  const testo = (extra: Partial<OggettoDaControllare>): OggettoDaControllare => ({
    tipo: "testo",
    testo: "Titolo",
    colore: "#000000",
    corpo: CORPO_MINIMO_HERO + 10,
    riquadro: riquadroDentro,
    ...extra,
  });

  it("non dice niente quando non c'e' niente da dire", () => {
    const trovate = osservazioniLeggibilita([testo({})], ARTICOLO, "web", "#ffffff");
    assert.deepEqual(trovate, []);
  });

  it("distingue «tutto fuori» da «a cavallo del bordo», e non e' una sfumatura", () => {
    const tuttoFuori = osservazioniLeggibilita(
      [testo({ riquadro: { left: 0, top: 0, width: 40, height: 30 } })],
      ARTICOLO,
      "shopify",
      "#ffffff",
    );
    assert.equal(tuttoFuori[0].motivo, "fuori-zona-sicura");

    const zona = zonaSicura(ARTICOLO, "shopify");
    const aCavallo = osservazioniLeggibilita(
      [
        testo({
          riquadro: { left: zona.left - 50, top: zona.top + 10, width: 200, height: 40 },
        }),
      ],
      ARTICOLO,
      "shopify",
      "#ffffff",
    );
    assert.equal(aCavallo[0].motivo, "a-cavallo-della-zona-sicura");
  });

  it("segnala il corpo troppo piccolo, col numero", () => {
    const trovate = osservazioniLeggibilita(
      [testo({ corpo: 14 })],
      ARTICOLO,
      "web",
      "#ffffff",
    );
    assert.equal(trovate.length, 1);
    assert.equal(trovate[0].motivo, "corpo-piccolo");
    assert.equal(trovate[0].valore, 14);
  });

  it("segnala il contrasto basso, e tace quando basta", () => {
    const basso = osservazioniLeggibilita(
      [testo({ colore: "#cccccc" })],
      ARTICOLO,
      "web",
      "#ffffff",
    );
    assert.equal(basso[0].motivo, "contrasto-basso");
    assert.ok(
      (basso[0].valore ?? 99) < CONTRASTO_MINIMO_HERO,
      "il valore riportato dev'essere quello che ha fatto scattare la regola",
    );

    const alto = osservazioniLeggibilita(
      [testo({ colore: "#111111" })],
      ARTICOLO,
      "web",
      "#ffffff",
    );
    assert.deepEqual(alto, []);
  });

  it("su un oggetto che non e' testo non guarda corpo ne' contrasto", () => {
    const trovate = osservazioniLeggibilita(
      [{ tipo: "altro", corpo: 4, colore: "#eeeeee", riquadro: riquadroDentro }],
      ARTICOLO,
      "web",
      "#ffffff",
    );
    assert.deepEqual(trovate, [], "una foto non ha un corpo del carattere");
  });

  it("NON tocca gli oggetti che riceve: propone, non corregge", () => {
    const oggetto = testo({ corpo: 8, colore: "#dddddd" });
    const copia = JSON.parse(JSON.stringify(oggetto));
    osservazioniLeggibilita([oggetto], ARTICOLO, "web", "#ffffff");
    assert.deepEqual(JSON.parse(JSON.stringify(oggetto)), copia);
  });
});

describe("l'anteprima responsive", () => {
  it("da' un ritaglio per ogni schermo dichiarato", () => {
    const righe = ritagliPerSchermo(SHOPIFY_DESKTOP);
    assert.equal(righe.length, SCHERMI_ANTEPRIMA.length);
  });

  it("la percentuale persa cresce man mano che lo schermo si stringe", () => {
    const perse = ritagliPerSchermo(SHOPIFY_DESKTOP).map((r) => r.persaPercento);
    for (let i = 1; i < perse.length; i += 1) {
      assert.ok(
        perse[i] >= perse[i - 1],
        `su un banner panoramico il ritaglio non puo' calare: ${perse.join(", ")}`,
      );
    }
  });

  it("non perde niente quando il rapporto combacia", () => {
    // 16:9 e' il secondo schermo: su un foglio 16:9 quella riga e' a zero.
    const riga = ritagliPerSchermo(ARTICOLO).find((r) => r.schermo.id === "laptop");
    assert.equal(riga?.persaPercento, 0);
  });

  it("il peggiore e' davvero il massimo", () => {
    const peggio = ritaglioPeggiore(SHOPIFY_DESKTOP);
    const massimo = Math.max(
      ...ritagliPerSchermo(SHOPIFY_DESKTOP).map((r) => r.persaPercento),
    );
    assert.equal(peggio.persaPercento, massimo);
  });

  it("arrotonda per DIFETTO: non si annuncia un taglio piu' grande del vero", () => {
    for (const riga of ritagliPerSchermo(SHOPIFY_DESKTOP)) {
      const area = riga.visibile.width * riga.visibile.height;
      const vero = ((SHOPIFY_DESKTOP.w * SHOPIFY_DESKTOP.h - area) /
        (SHOPIFY_DESKTOP.w * SHOPIFY_DESKTOP.h)) *
        100;
      assert.ok(
        riga.persaPercento <= vero,
        `dichiarato ${riga.persaPercento}, vero ${vero.toFixed(2)}`,
      );
    }
  });
});
