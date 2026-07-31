// Prove dei FORMATI HERO (31/7, richiesta di Marco: «manca il formato HERO»).
//
// Il difetto che queste prove esistono per impedire non è un errore a schermo:
// è una misura sbagliata. Non dà nessun sintomo — l'editor si apre, il disegno
// si fa, l'esportazione riesce — e si scopre a pubblicazione fatta, quando il
// banner sul sito è tagliato. È lo stesso motivo per cui il 29/7 le misure dei
// social sono state spostate in un file solo.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  FORMATI_HERO,
  LATO_MAX,
  LATO_MIN,
  latoValido,
  leggiMisura,
  orientamentoDi,
  rapportoLeggibile,
  vuoleNotaShopify,
} from "@/features/hero/formati-hero";

describe("le misure sono quelle dichiarate", () => {
  // Scritte a mano QUI, apposta: una prova che rileggesse l'elenco per
  // confrontarlo con se stesso sarebbe verde per costruzione. Se qualcuno
  // cambia una misura nel registro, deve cambiarla anche qui — cioè deve
  // accorgersene.
  const ATTESE: Record<string, [number, number]> = {
    "np.f.heroArticolo": [1600, 900],
    "np.f.heroFullHd": [1920, 1080],
    "np.f.heroOpenGraph": [1200, 630],
    "np.f.heroShopifyDesktop": [1600, 500],
    "np.f.heroShopifyMobile": [800, 1200],
  };

  it("ci sono tutti e cinque i preset, e nessuno in più", () => {
    assert.equal(FORMATI_HERO.length, 5);
    assert.deepEqual(
      FORMATI_HERO.map((f) => f.key).sort(),
      Object.keys(ATTESE).sort(),
    );
  });

  for (const [key, [w, h]] of Object.entries(ATTESE)) {
    it(`${key} è ${w}×${h}`, () => {
      const f = FORMATI_HERO.find((x) => x.key === key);
      assert.ok(f, `manca ${key}`);
      assert.equal(f.w, w);
      assert.equal(f.h, h);
    });
  }

  it("nessun preset sfora i limiti che l'editor sa disegnare", () => {
    for (const f of FORMATI_HERO) {
      assert.ok(latoValido(f.w), `${f.key}: larghezza fuori limiti`);
      assert.ok(latoValido(f.h), `${f.key}: altezza fuori limiti`);
    }
  });
});

describe("la nota Shopify compare dove serve, e solo lì", () => {
  it("le due hero Shopify la vogliono", () => {
    const shopify = FORMATI_HERO.filter(vuoleNotaShopify);
    assert.equal(shopify.length, 2);
    assert.deepEqual(shopify.map((f) => f.key).sort(), [
      "np.f.heroShopifyDesktop",
      "np.f.heroShopifyMobile",
    ]);
  });

  it("l'hero di un articolo NON la vuole: lì il ritaglio del tema non c'entra", () => {
    const articolo = FORMATI_HERO.find((f) => f.key === "np.f.heroArticolo");
    assert.ok(articolo);
    assert.equal(vuoleNotaShopify(articolo), false);
  });
});

describe("il formato personalizzato non accetta misure che rompono l'editor", () => {
  it("rifiuta zero, negativi e numeri non interi", () => {
    for (const n of [0, -1, -1600, 12.5, 1600.5]) {
      assert.equal(latoValido(n), false, `${n} non deve passare`);
    }
  });

  it("rifiuta NaN e infinito, che passerebbero un controllo «> 0»", () => {
    // Un lato `Infinity` arriva al canvas e la scheda muore senza dire niente:
    // è il caso che un `if (n > 0)` lascerebbe passare.
    assert.equal(latoValido(Number.NaN), false);
    assert.equal(latoValido(Number.POSITIVE_INFINITY), false);
  });

  it("rifiuta sotto il minimo e sopra il massimo, accetta i bordi", () => {
    assert.equal(latoValido(LATO_MIN - 1), false);
    assert.equal(latoValido(LATO_MAX + 1), false);
    assert.equal(latoValido(LATO_MIN), true);
    assert.equal(latoValido(LATO_MAX), true);
  });
});

describe("leggere una misura scritta a mano", () => {
  it("una misura buona si legge", () => {
    assert.deepEqual(leggiMisura("1600", "900"), { w: 1600, h: 900 });
  });

  it("«1600px» NON si legge: il campo è numerico, quel testo è un errore", () => {
    // `parseInt("1600px")` darebbe 1600, cioè indovinerebbe. Indovinare qui
    // vuol dire consegnare una misura che l'utente non ha scritto.
    assert.equal(leggiMisura("1600px", "900"), null);
  });

  it("la virgola decimale non si arrotonda di nascosto", () => {
    assert.equal(leggiMisura("1600,5", "900"), null);
    assert.equal(leggiMisura("1600.5", "900"), null);
  });

  it("vuoto, spazi e testo danno null invece di un foglio a caso", () => {
    for (const [a, b] of [["", "900"], ["   ", "900"], ["abc", "900"], ["900", ""]]) {
      assert.equal(leggiMisura(a, b), null, `"${a}" × "${b}"`);
    }
  });

  it("gli spazi intorno a un numero valido si tollerano", () => {
    assert.deepEqual(leggiMisura(" 1600 ", " 900 "), { w: 1600, h: 900 });
  });
});

describe("orientamento e rapporto, cioè quello che si mostra accanto ai numeri", () => {
  it("riconosce orizzontale, verticale e quadrato", () => {
    assert.equal(orientamentoDi({ w: 1600, h: 900 }), "orizzontale");
    assert.equal(orientamentoDi({ w: 800, h: 1200 }), "verticale");
    assert.equal(orientamentoDi({ w: 500, h: 500 }), "quadrato");
  });

  it("i rapporti noti si scrivono come li scrivono le persone", () => {
    assert.equal(rapportoLeggibile({ w: 1600, h: 900 }), "16:9");
    assert.equal(rapportoLeggibile({ w: 1920, h: 1080 }), "16:9");
    assert.equal(rapportoLeggibile({ w: 800, h: 1200 }), "2:3");
    assert.equal(rapportoLeggibile({ w: 500, h: 500 }), "1:1");
  });

  it("un rapporto che nessuno riconosce non si mostra affatto", () => {
    // «1600 × 500 (16:5)» è rumore che fa sembrare rotta l'interfaccia: la
    // hero Shopify desktop non ha un rapporto che qualcuno chiami per nome.
    assert.equal(rapportoLeggibile({ w: 1600, h: 500 }), null);
    assert.equal(rapportoLeggibile({ w: 1600, h: 700 }), null);
  });

  it("uno scarto di un pixel resta 16:9, ed è il motivo della tolleranza", () => {
    // Scritta dopo che questa prova mi ha corretto: avevo previsto `null` per
    // 1600×901, e sbagliavo. 1600/901 dista lo 0,11% da 16:9 — cioè è 16:9 per
    // qualunque occhio. Una tolleranza stretta al punto da rifiutarlo
    // toglierebbe l'etichetta proprio alle misure vere, che quasi mai sono
    // frazioni esatte.
    assert.equal(rapportoLeggibile({ w: 1600, h: 901 }), "16:9");
  });

  it("1200×630 (Open Graph) resta senza etichetta: non è 1,91:1 esatto", () => {
    // Volutamente: fingere un rapporto tondo su una misura che non lo è
    // sarebbe una comodità che insegna una cosa falsa.
    assert.equal(rapportoLeggibile({ w: 1200, h: 630 }), null);
  });
});

describe("le hero entrano nella ricerca dei formati", () => {
  it("cercando «hero» si trovano, e vengono da UN elenco solo", async () => {
    const { DESIGN_FORMATS } = await import("@/features/projects/formats");
    const chiaviHero = FORMATI_HERO.map((f) => f.key);
    for (const k of chiaviHero) {
      const trovato = DESIGN_FORMATS.filter((f) => f.key === k);
      assert.equal(trovato.length, 1, `${k} deve comparire una volta sola`);
    }
  });
});
