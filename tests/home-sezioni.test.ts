import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  ORDINE_PREDEFINITO,
  SEZIONI_HOME,
  destinazioneAmmessa,
  immagineAmmessa,
  migraRiscrittureVecchie,
  ripulisciSezioniHome,
  risolviOrdine,
  sezioniHomeVuote,
  sezioniVisibili,
  type SezioniHome,
} from "../src/lib/home-sezioni";

const modello = (over: Partial<SezioniHome> = {}): SezioniHome => ({
  testi: {},
  azioni: {},
  immagini: {},
  ordine: [],
  nascoste: [],
  ...over,
});

describe("registro delle sezioni storiche", () => {
  it("ha sette sezioni, e l'ordine è quello del documento", () => {
    assert.deepEqual(ORDINE_PREDEFINITO, [
      "hero",
      "benefits",
      "gratis",
      "how",
      "template",
      "prezzi",
      "close",
    ]);
  });

  it("non ha due campi con la stessa chiave", () => {
    const chiavi = SEZIONI_HOME.flatMap((s) => s.campi.map((c) => c.chiave));
    assert.equal(new Set(chiavi).size, chiavi.length);
  });

  it("ogni chiave comincia con l'id della sua sezione", () => {
    for (const sezione of SEZIONI_HOME) {
      for (const campo of sezione.campi) {
        assert.ok(
          campo.chiave.startsWith(`${sezione.id}.`),
          `${campo.chiave} non appartiene a ${sezione.id}`,
        );
      }
    }
  });
});

describe("destinazioni ammesse", () => {
  it("accetta i percorsi interni e le àncore", () => {
    assert.equal(destinazioneAmmessa("/modelli"), "/modelli");
    assert.equal(destinazioneAmmessa("#gratis"), "#gratis");
  });

  it("rifiuta ciò che porta fuori o esegue codice", () => {
    // ⚠️ Non è pedanteria: un `javascript:` in un href È esecuzione di codice,
    // e un indirizzo esterno scelto dal pannello è phishing ospitato su una
    // nostra pagina pubblica.
    for (const cattivo of [
      "javascript:alert(1)",
      "https://evil.example",
      "//evil.example",
      "data:text/html,<script>",
      'javascript:void(0)"onmouseover="alert(1)',
      "",
      "   ",
    ]) {
      assert.equal(destinazioneAmmessa(cattivo), undefined, cattivo);
    }
  });

  it("rifiuta le virgolette, che uscirebbero dall'attributo", () => {
    assert.equal(destinazioneAmmessa('/x" onload="alert(1)'), undefined);
  });
});

describe("immagini ammesse", () => {
  it("accetta solo i file nostri, dove diciamo noi", () => {
    assert.equal(immagineAmmessa("/templates/mega-sale.png"), "/templates/mega-sale.png");
    assert.equal(immagineAmmessa("/hero-campaign.png"), "/hero-campaign.png");
  });

  it("rifiuta tutto il resto", () => {
    for (const cattivo of [
      "https://evil.example/x.png",
      "//evil.example/x.png",
      "/api/admin/migrate",
      "/templates/../../etc/passwd",
      "/templates/x.png?a=1",
      "/templates/x.png#y",
      "data:image/svg+xml,<svg onload=alert(1)>",
      "",
    ]) {
      assert.equal(immagineAmmessa(cattivo), undefined, cattivo);
    }
  });
});

describe("ripulitura", () => {
  it("butta le chiavi che non esistono e le lingue che non esistono", () => {
    const pulito = ripulisciSezioniHome({
      testi: {
        it_it: { "hero.lead": "ciao", "campo.inventato": "x" },
        klingon: { "hero.lead": "Qapla'" },
      },
      azioni: { "hero.cta": "/sign-up", "campo.inventato": "/x" },
      immagini: { "hero.foto": "/templates/mega-sale.png", "hero.lead": "/x.png" },
      ordine: ["close", "non-esiste", "close"],
      nascoste: ["prezzi", "non-esiste"],
    });
    assert.deepEqual(Object.keys(pulito.testi), ["it_it"]);
    assert.deepEqual(Object.keys(pulito.testi.it_it), ["hero.lead"]);
    assert.deepEqual(Object.keys(pulito.azioni), ["hero.cta"]);
    assert.deepEqual(Object.keys(pulito.immagini), ["hero.foto"]);
    assert.deepEqual(pulito.ordine, ["close"]);
    assert.deepEqual(pulito.nascoste, ["prezzi"]);
  });

  it("una destinazione non ammessa sparisce invece di essere salvata", () => {
    const pulito = ripulisciSezioniHome({
      azioni: { "hero.cta": "https://evil.example" },
    });
    assert.deepEqual(pulito.azioni, {});
  });

  it("taglia i testi alla lunghezza dichiarata", () => {
    const pulito = ripulisciSezioniHome({
      testi: { it_it: { "hero.pill": "x".repeat(500) } },
    });
    assert.equal((pulito.testi.it_it["hero.pill"] as string).length, 80);
  });

  it("le righe del titolo restano righe, e quelle vuote spariscono", () => {
    const pulito = ripulisciSezioniHome({
      testi: {
        it_it: {
          "hero.title": [
            { testo: "Crea", evidenzia: false },
            { testo: "   ", evidenzia: true },
            { testo: "gratis", evidenzia: true },
          ],
        },
      },
    });
    assert.deepEqual(pulito.testi.it_it["hero.title"], [
      { testo: "Crea", evidenzia: false },
      { testo: "gratis", evidenzia: true },
    ]);
  });

  it("non lancia su niente di quello che potrebbe arrivare", () => {
    for (const schifezza of [null, undefined, 42, "stringa", [], { testi: 7 }]) {
      assert.doesNotThrow(() => ripulisciSezioniHome(schifezza));
    }
  });
});

describe("ordine e visibilità", () => {
  it("senza ordine salvato vale quello del documento", () => {
    assert.deepEqual(risolviOrdine(undefined), ORDINE_PREDEFINITO);
    assert.deepEqual(risolviOrdine([]), ORDINE_PREDEFINITO);
  });

  it("un ordine parziale mette in coda le sezioni non nominate", () => {
    // ⚠️ Serve davvero: un contenuto salvato PRIMA che una sezione esistesse
    // non la nomina, e non deve poterla far sparire dalla pagina.
    assert.deepEqual(risolviOrdine(["close", "hero"]), [
      "close",
      "hero",
      "benefits",
      "gratis",
      "how",
      "template",
      "prezzi",
    ]);
  });

  it("nascondere toglie dalla lista", () => {
    const visibili = sezioniVisibili(modello({ nascoste: ["prezzi", "how"] }));
    assert.ok(!visibili.includes("prezzi"));
    assert.ok(!visibili.includes("how"));
    assert.equal(visibili.length, 5);
  });

  it("nascondere TUTTO non svuota la home: la visibilità viene ignorata", () => {
    // La homepage non deve MAI dipendere da questa tabella per esistere. Una
    // home vuota è un guasto pubblico, non una scelta editoriale.
    const visibili = sezioniVisibili(modello({ nascoste: [...ORDINE_PREDEFINITO] }));
    assert.deepEqual(visibili, ORDINE_PREDEFINITO);
  });
});

describe("modello vuoto", () => {
  it("riconosce il niente, comunque sia scritto", () => {
    assert.ok(sezioniHomeVuote(null));
    assert.ok(sezioniHomeVuote(modello()));
    assert.ok(sezioniHomeVuote(modello({ testi: { it_it: {} } })));
  });

  it("un solo campo scritto basta a non essere vuoto", () => {
    assert.ok(!sezioniHomeVuote(modello({ testi: { it_it: { "hero.pill": "x" } } })));
    assert.ok(!sezioniHomeVuote(modello({ nascoste: ["prezzi"] })));
  });
});

describe("migrazione delle riscritture del 26/7", () => {
  const lingue = ["it_it", "en_us", "ja_jp"];

  it("copia la riscrittura in TUTTE le lingue, perché così si comportava", () => {
    // ⚠️ Metterla solo sull'italiano sarebbe più corretto — e cambierebbe ciò
    // che vedono i visitatori il giorno del rilascio. Le vecchie riscritture
    // venivano applicate DOPO la traduzione, quindi valevano per tutte.
    const nuovo = migraRiscrittureVecchie(
      { close: { heading: "Titolo nuovo", body: "Testo nuovo" } },
      lingue,
    );
    for (const lingua of lingue) {
      assert.equal(nuovo.testi[lingua]["close.title"], "Titolo nuovo");
      assert.equal(nuovo.testi[lingua]["close.lead"], "Testo nuovo");
    }
  });

  it("il titolo di apertura diventa UNA riga, senza inventare gli a capo", () => {
    const nuovo = migraRiscrittureVecchie(
      { hero: { heading: "Una frase sola" } },
      ["it_it"],
    );
    assert.deepEqual(nuovo.testi.it_it["hero.title"], [
      { testo: "Una frase sola", evidenzia: false },
    ]);
  });

  it("senza riscritture vecchie non produce niente", () => {
    assert.ok(sezioniHomeVuote(migraRiscrittureVecchie(undefined, lingue)));
    assert.ok(sezioniHomeVuote(migraRiscrittureVecchie({}, lingue)));
  });
});
