// ─────────────────────────────────────────────────────────────────────────────
// IL CURSORE NON FIDATO E L'INTERRUTTORE DEL ROLLOUT (voce 38, P0 2 e 8).
//
// Due domande, e sono quelle che una revisione ha posto per prime:
//   · un cursore che non abbiamo emesso noi, o emesso per un'altra domanda,
//     riesce a farsi servire una fila che non gli spetta?
//   · con la configurazione appena installata, qualcuno vede il feed nuovo?
// ─────────────────────────────────────────────────────────────────────────────

import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { describe, it } from "node:test";

import {
  CONFIGURAZIONE_INIZIALE,
  assegnaVersione,
  configurazioneDaAmbiente,
  normalizzaConfigurazione,
} from "../src/lib/feed/configurazione";
import {
  LUNGHEZZA_MASSIMA_CURSORE,
  canonizzaFiltri,
  componiCursore,
  firmeUguali,
  leggiCursore,
  legameCombacia,
  type LegameCursore,
} from "../src/lib/feed/cursore";

const firma = (dato: string) =>
  createHmac("sha256", "segreto-di-prova").update(dato).digest("base64url").slice(0, 43);
const altraFirma = (dato: string) =>
  createHmac("sha256", "un-altro-segreto").update(dato).digest("base64url").slice(0, 43);

const ID = "0123456789abcdef0123456789abcdef";
const legame: LegameCursore = {
  semePseudonimo: "aaaaaaaaaaaaaaaa",
  sort: "quality",
  limite: 24,
  improntaFiltri: "bbbbbbbbbbbbbbbb",
  epoca: 1,
};

describe("cursore: quello che non abbiamo emesso non entra", () => {
  it("un cursore nostro si rilegge", () => {
    const testo = componiCursore(ID, firma);
    assert.equal(leggiCursore(testo, firma)?.id, ID);
    assert.ok(testo.length <= LUNGHEZZA_MASSIMA_CURSORE);
  });

  it("non contiene niente: solo formato, id casuale e firma", () => {
    const testo = componiCursore(ID, firma);
    const parti = testo.split(".");
    assert.equal(parti.length, 3);
    assert.equal(parti[0], "v1");
    assert.equal(parti[1], ID);
    // ⚠️ La prova che conta: nel cursore non compare NIENTE dell'identità.
    // La prima versione ci metteva un'impronta dell'IP, invertibile.
    for (const segreto of [legame.semePseudonimo, legame.improntaFiltri, "quality", "24"]) {
      assert.ok(!testo.includes(segreto), `il cursore non deve contenere «${segreto}»`);
    }
  });

  it("spazzatura, formati sbagliati e lunghezze assurde si scartano senza database", () => {
    for (const brutto of [
      null,
      undefined,
      "",
      "niente",
      "v1.corto.firma",
      `v2.${ID}.${firma("x")}`,
      `v1.${ID.toUpperCase()}.${firma("x")}`,
      `v1.${ID}`,
      `v1.${ID}.${firma("x")}.extra`,
      "v1." + "a".repeat(200) + ".x",
    ]) {
      assert.equal(leggiCursore(brutto as string, firma), null, `accettato: ${brutto}`);
    }
    assert.equal(
      leggiCursore("v1." + ID + "." + "a".repeat(LUNGHEZZA_MASSIMA_CURSORE), firma),
      null,
      "oltre la lunghezza massima non si analizza nemmeno",
    );
  });

  it("un cursore firmato con un altro segreto non vale", () => {
    assert.equal(leggiCursore(componiCursore(ID, altraFirma), firma), null);
  });

  it("il legame impedisce il trapianto: cambiando UNA cosa la scorsa ricomincia", () => {
    assert.ok(legameCombacia(ID, legame, { ...legame }, firma));
    const varianti: Partial<LegameCursore>[] = [
      { semePseudonimo: "cccccccccccccccc" },
      { sort: "recent" },
      { limite: 60 },
      { improntaFiltri: "dddddddddddddddd" },
      { epoca: 2 },
    ];
    for (const variante of varianti) {
      assert.equal(
        legameCombacia(ID, legame, { ...legame, ...variante }, firma),
        false,
        `trapianto riuscito cambiando ${Object.keys(variante)[0]}`,
      );
    }
  });

  it("l'epoca è ciò che rende immediato un rollback", () => {
    // Stesso visitatore, stessa domanda, stesso cursore: cambia solo l'epoca
    // perché qualcuno è tornato indietro. Il cursore deve smettere di valere
    // subito, non «da quando quella persona ricomincia».
    assert.equal(legameCombacia(ID, legame, { ...legame, epoca: legame.epoca + 1 }, firma), false);
  });

  it("i filtri si normalizzano, o due ricerche uguali darebbero scorse diverse", () => {
    assert.equal(canonizzaFiltri({ q: "  Mare  " }), canonizzaFiltri({ q: "mare" }));
    assert.equal(canonizzaFiltri({ kind: "POST" }), canonizzaFiltri({ kind: "post" }));
    assert.notEqual(canonizzaFiltri({ q: "mare" }), canonizzaFiltri({ q: "montagna" }));
    assert.equal(canonizzaFiltri({}), canonizzaFiltri({ q: null, kind: null, tag: null }));
  });

  it("il confronto delle firme non esce presto sulla prima differenza", () => {
    assert.ok(firmeUguali("abc", "abc"));
    assert.ok(!firmeUguali("abc", "abd"));
    assert.ok(!firmeUguali("abc", "abcd"));
    assert.ok(firmeUguali("", ""));
  });
});

describe("rollout: appena installato non lo vede nessuno", () => {
  it("la configurazione di partenza è spenta e a zero", () => {
    assert.equal(CONFIGURAZIONE_INIZIALE.acceso, false);
    assert.equal(CONFIGURAZIONE_INIZIALE.rollout, 0);
    for (let impronta = 0; impronta < 100; impronta += 1) {
      const esito = assegnaVersione(CONFIGURAZIONE_INIZIALE, impronta);
      assert.equal(esito.nuovo, false);
      assert.equal(esito.versione, null);
      assert.equal(esito.motivo, "spento");
    }
  });

  it("l'interruttore vince sulla percentuale: non serve azzerare anche quella", () => {
    const configurazione = { ...CONFIGURAZIONE_INIZIALE, acceso: false, rollout: 100 };
    assert.equal(assegnaVersione(configurazione, 0).nuovo, false);
    assert.equal(assegnaVersione(configurazione, 0).motivo, "spento");
  });

  it("la percentuale è una percentuale, e la stessa impronta cade sempre dallo stesso lato", () => {
    const configurazione = { ...CONFIGURAZIONE_INIZIALE, acceso: true, rollout: 30 };
    const dentro = Array.from({ length: 100 }, (_, i) => assegnaVersione(configurazione, i))
      .filter((e) => e.nuovo).length;
    assert.equal(dentro, 30);
    assert.deepEqual(assegnaVersione(configurazione, 7), assegnaVersione(configurazione, 7));
  });

  it("una versione STORICA si serve per nome, senza riaccendere la lotteria", () => {
    const configurazione = {
      ...CONFIGURAZIONE_INIZIALE,
      acceso: true,
      rollout: 100,
      versione: "musa-v2.0",
    };
    const esito = assegnaVersione(configurazione, 5);
    assert.equal(esito.nuovo, false);
    assert.equal(esito.versione, "musa-v2.0");
    assert.equal(esito.motivo, "versione-storica");
  });

  it("una configurazione rotta non serve un feed rotto: si ripulisce", () => {
    const ripulita = normalizzaConfigurazione({
      acceso: "true",
      versione: "musa-v9.9-inesistente",
      rollout: 500,
      epoca: -3,
    });
    assert.equal(ripulita.acceso, true);
    assert.equal(ripulita.versione, "musa-v3.0");
    assert.equal(ripulita.rollout, 100);
    assert.equal(ripulita.epoca, 1);
    assert.deepEqual(normalizzaConfigurazione(null), {
      acceso: false,
      versione: "musa-v3.0",
      rollout: 0,
      epoca: 1,
    });
  });

  it("l'ambiente serve al primo avvio, e resta spento se non dice niente", () => {
    assert.deepEqual(configurazioneDaAmbiente({}), {
      acceso: false,
      versione: "musa-v3.0",
      rollout: 0,
      epoca: 1,
    });
    assert.deepEqual(
      configurazioneDaAmbiente({ FEED_ACCESO: "true", FEED_ROLLOUT: "10", FEED_EPOCA: "4" }),
      { acceso: true, versione: "musa-v3.0", rollout: 10, epoca: 4 },
    );
  });
});
