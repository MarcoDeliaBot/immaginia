import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  COLLEZIONI_ICONIFY,
  LICENZE_DISTINTE_ICONIFY,
  LICENZE_PERMESSE,
  TOTALE_ICONE_ICONIFY,
  descrizioneIconify,
  filtraRisultatoIconify,
  nomeIconaIconify,
  urlRicercaIconify,
  urlSvgIconify,
} from "../src/features/editor/utils/icone-iconify";

// ─────────────────────────────────────────────────────────────────────────────
// IL CATALOGO LUNGO (censimento bucket 1) — la promessa è doppiamente vincolata.
//
// Da un lato il pannello DICHIARA «oltre {tot} icone»: se la tabella si
// svuotasse, la frase resterebbe e diverrebbe falsa come la voce 104. Dall'altro
// la ricerca passa dai PREFISSI della tabella: un prefisso copy-left che
// si infiltrasse qui finirebbe dentro progetti esportati di persone che non
// hanno mai visto una licenza. Entrambe le cose si provano qui, sui dati —
// non sulla rete: i test che chiamano api.iconify.design dipenderebbero dal
// wifi di chi li esegue, e una suite che fallisce per il fuori casa non
// protegge niente.
// ─────────────────────────────────────────────────────────────────────────────

describe("icone-iconify — la tabella delle collezioni", () => {
  it("non ha prefissi doppi", () => {
    const prefissi = COLLEZIONI_ICONIFY.map((c) => c.prefisso);
    assert.equal(new Set(prefissi).size, prefissi.length);
  });

  it("non contiene che licenze permesse", () => {
    for (const c of COLLEZIONI_ICONIFY) {
      assert.ok(
        (LICENZE_PERMESSE as readonly string[]).includes(c.licenza),
        `${c.prefisso} porta la licenza ${c.licenza}, fuori dall'elenco ammesso`,
      );
    }
  });

  it("non contiene collezioni minuscole (la tabella paga in byte)", () => {
    for (const c of COLLEZIONI_ICONIFY) {
      if (c.licenza === "OFL-1.1") {
        assert.ok(c.icone >= 100, `${c.prefisso} (OFL) porta ${c.icone} icone`);
      } else {
        assert.ok(c.icone >= 500, `${c.prefisso} porta ${c.icone} icone`);
      }
    }
  });

  it("l'allegato OFL porta le sette collezioni della fotografia del 29/8", () => {
    const ofl = COLLEZIONI_ICONIFY.filter((c) => c.licenza === "OFL-1.1");
    assert.equal(ofl.length, 7, `sette collezioni OFL (${ofl.map((c) => c.prefisso).join(", ")})`);
    assert.equal(
      ofl.reduce((s, c) => s + c.icone, 0),
      2_634,
      "il totale OFL dichiarato nell'intestazione",
    );
  });

  it("sostiene il numero che il pannello dichiara", () => {
    const somma = COLLEZIONI_ICONIFY.reduce((s, c) => s + c.icone, 0);
    assert.equal(TOTALE_ICONE_ICONIFY, somma);
    assert.ok(TOTALE_ICONE_ICONIFY > 200_000, `totale ${TOTALE_ICONE_ICONIFY}`);
  });

  it("la nota licenze elenca tutti i token SPDX usati, e solo ammesse", () => {
    const usate = new Set(COLLEZIONI_ICONIFY.map((c) => c.licenza));
    const elencate = LICENZE_DISTINTE_ICONIFY.split(" · ");
    assert.deepEqual(new Set(elencate), usate);
    for (const token of elencate) {
      assert.ok((LICENZE_PERMESSE as readonly string[]).includes(token));
    }
  });
});

describe("icone-iconify — gli URL che partono verso l'API", () => {
  it("la ricerca porta i prefissi ammessi, e solo quelli", () => {
    const url = urlRicercaIconify("nuvola");
    assert.ok(url.startsWith("https://api.iconify.design/search?query=nuvola"));
    assert.ok(url.includes("limit=48"));
    const prefissi = new URL(url).searchParams.get("prefixes")!.split(",");
    const ammessi = new Set(COLLEZIONI_ICONIFY.map((c) => c.prefisso));
    assert.equal(prefissi.length, ammessi.size);
    for (const p of prefissi) assert.ok(ammessi.has(p));
  });

  it("la query si codifica: i caratteri strani restano nell'URL", () => {
    const url = urlRicercaIconify("cuore amore");
    assert.ok(url.includes("query=cuore%20amore"));
  });

  it("l'SVG ha il colore della tela già dentro", () => {
    assert.equal(
      urlSvgIconify("mdi:cloud"),
      "https://api.iconify.design/mdi/cloud.svg?color=%231A1533&height=140",
    );
    assert.equal(
      urlSvgIconify("mdi:cloud", "#453F5C"),
      "https://api.iconify.design/mdi/cloud.svg?color=%23453F5C&height=140",
    );
  });

  it("rifiuta id che non tornano: prefissi estranei e traversie di percorso", () => {
    assert.equal(
      urlSvgIconify("fa:home"),
      "https://api.iconify.design/fa/home.svg?color=%231A1533&height=140",
      "fa è nell'allegato OFL (voce 251): passa",
    );
    assert.equal(
      urlSvgIconify("openmoji:heart"),
      null,
      "openmoji è CC-BY-SA-4.0, copy-left: resta fuori",
    );
    assert.equal(urlSvgIconify("nope:x"), null);
    assert.equal(urlSvgIconify("mdi:"), null);
    assert.equal(urlSvgIconify(":cloud"), null);
    assert.equal(urlSvgIconify("mdi:../segreti"), null);
    assert.equal(urlSvgIconify("mdi:due parole"), null);
  });
});

describe("icone-iconify — il filtro degli id restituiti", () => {
  it("tiene solo i prefissi della tabella, anche se l'API ne mandassero altri", () => {
    assert.deepEqual(
      filtraRisultatoIconify(["mdi:cloud", "openmoji:heart", "zz:strano", "ph:heart"]),
      ["mdi:cloud", "ph:heart"],
    );
  });

  it("risultati vuoti o malformati non rompono nulla", () => {
    assert.deepEqual(filtraRisultatoIconify([]), []);
    assert.deepEqual(filtraRisultatoIconify(["senza-punti", "", "mdi:"]), []);
  });
});

describe("icone-iconify — le etichette che spiegano da dove viene un'icona", () => {
  it("descrizione: prefisso, nome della collezione, token SPDX", () => {
    const d = descrizioneIconify("mdi:cloud");
    assert.ok(d.includes("mdi:cloud"));
    assert.ok(d.includes("Material Design Icons"));
    assert.ok(d.includes("Apache-2.0"));
  });

  it("nome: solo la parte dopo i due punti, per l'oggetto sul foglio", () => {
    assert.equal(nomeIconaIconify("mdi:cloud-outline"), "cloud-outline");
  });
});
