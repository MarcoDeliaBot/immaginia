// Prove della giuntura fra n8n e la fabbrica template (4/8, voce 9).
//
// Il codice che sta dentro un workflow n8n non lo prova nessuno: vive in un
// JSON, su una macchina in casa, e si scopre rotto quando il template esce
// storto. Per questo la logica sta in un modulo puro — e queste prove sono la
// ragione per cui ci sta.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import {
  controllaSeme,
  corpoIngest,
  fabricDelSeme,
  type SemeTemplate,
} from "../src/features/templates/n8n-payload";

const buono: SemeTemplate = {
  nome: "Saldi estivi",
  larghezza: 1080,
  altezza: 1080,
  titolo: "SALDI",
  sottotitolo: "fino al 50%",
  sfondo: "#0f1115",
  testo: "#ffffff",
};

describe("seme del template", () => {
  it("un seme buono passa", () => {
    assert.equal(controllaSeme(buono), null);
  });

  // `controllaSeme` torna `string | null`: qui si pretende il motivo, e lo si
  // dice al tipo invece di ignorarlo con un `!`.
  const motivo = (s: SemeTemplate): string => {
    const m = controllaSeme(s);
    assert.ok(m, "ci si aspettava un motivo, non null");
    return m;
  };

  it("il motivo dice QUALE campo è sbagliato, perché lo legge n8n", () => {
    // ⚠️ Un workflow che fallisce senza dire perché manda a cercare nei log di
    // Immaginia un errore che sta nei dati di partenza.
    assert.match(motivo({ ...buono, larghezza: 10 }), /larghezza/);
    assert.match(motivo({ ...buono, altezza: 99999 }), /altezza/);
    assert.match(motivo({ ...buono, sfondo: "rosso" }), /sfondo/);
    assert.match(motivo({ ...buono, nome: "  " }), /nome/);
  });

  it("le misure limite dello schema della rotta sono accettate", () => {
    assert.equal(controllaSeme({ ...buono, larghezza: 50, altezza: 8000 }), null);
  });
});

describe("il foglio Fabric", () => {
  it("i Textbox portano `styles: {}`, o Fabric non li rilegge", () => {
    // Gotcha scritto in CLAUDE.md: un template che si crea e non si apre è
    // peggio di un template che manca.
    const f = JSON.parse(fabricDelSeme(buono));
    assert.equal(f.objects.length, 2);
    for (const o of f.objects) assert.deepEqual(o.styles, {});
  });

  it("senza sottotitolo c'è un oggetto solo, non uno vuoto", () => {
    const f = JSON.parse(fabricDelSeme({ ...buono, sottotitolo: "  " }));
    assert.equal(f.objects.length, 1);
    assert.equal(f.objects[0].text, "SALDI");
  });

  it("il testo sta dentro il foglio, con i margini", () => {
    const f = JSON.parse(fabricDelSeme(buono));
    for (const o of f.objects) {
      assert.ok(o.left > 0, "il testo non tocca il bordo sinistro");
      assert.ok(o.left + o.width <= buono.larghezza, "il testo non esce a destra");
      assert.ok(o.top > 0 && o.top < buono.altezza, "il testo sta dentro in altezza");
    }
  });

  it("lo sfondo è quello chiesto", () => {
    assert.equal(JSON.parse(fabricDelSeme(buono)).background, "#0f1115");
  });
});

describe("il corpo per /api/templates/ingest", () => {
  it("porta i campi che la rotta pretende", () => {
    const c = corpoIngest(buono);
    assert.equal(c.name, "Saldi estivi");
    assert.equal(c.width, 1080);
    assert.equal(c.height, 1080);
    assert.equal(typeof c.json, "string");
    assert.ok(c.json.length > 2, "lo schema pretende almeno 2 caratteri");
  });

  it("`upsertByName` è SEMPRE vero: n8n riprova da solo", () => {
    // Senza, ogni ritentativo lascia un doppione in galleria — e i doppioni
    // non li vede chi guarda i log, li vede chi cerca un modello.
    assert.equal(corpoIngest(buono).upsertByName, true);
  });

  it("un seme sbagliato non parte affatto, e lo dice", () => {
    assert.throws(
      () => corpoIngest({ ...buono, sfondo: "blu" }),
      /seme non valido: sfondo/,
    );
  });
});

// ═══ IL WORKFLOW GENERATO ════════════════════════════════════════════════════
//
// ⚠️ Questa è la prova che conta più di tutte le altre messe insieme: le prove
// qui sopra guardano il MODULO, e il modulo non è ciò che gira in casa. Quello
// che gira è il codice **dentro il JSON del workflow** — e fra i due c'è uno
// script che toglie i tipi. Se quella trasformazione producesse JavaScript
// rotto, tutti gli unitari resterebbero verdi e la fabbrica non sfornerebbe
// niente, in silenzio, su una macchina che nessuno guarda.
//
// Qui il codice si esegue **come lo esegue n8n**: `new Function` con un
// `$input` finto.
describe("il codice dentro il workflow n8n", () => {
  const workflow = JSON.parse(
    readFileSync(new URL("../n8n/template-factory.json", import.meta.url), "utf8"),
  );
  const nodo = workflow.nodes.find((n: { id: string }) => n.id === "corpo");
  const esegui = (semi: unknown[]) =>
    new Function("$input", nodo.parameters.jsCode)({ all: () => semi });

  it("è JavaScript valido e si esegue", () => {
    const out = esegui([{ json: { ...buono } }]);
    assert.equal(out.length, 1);
    assert.equal(out[0].json.name, "Saldi estivi");
    assert.equal(out[0].json.upsertByName, true);
  });

  it("produce lo stesso corpo del modulo: la copia non è divergente", () => {
    const daWorkflow = esegui([{ json: { ...buono } }])[0].json;
    assert.deepEqual(daWorkflow, corpoIngest(buono));
  });

  it("un seme storto viene scartato con il motivo, senza fermare gli altri", () => {
    // Una riga sbagliata in un foglio di calcolo non deve buttare via il
    // lavoro delle altre venti.
    const out = esegui([
      { json: { ...buono, larghezza: 5 } },
      { json: { ...buono, nome: "Buono" } },
    ]);
    assert.equal(out.length, 2);
    assert.equal(out[0].json.scartato, true);
    assert.match(out[0].json.motivo, /larghezza/);
    assert.equal(out[1].json.name, "Buono");
  });

  it("il nodo dichiara di essere generato, così nessuno lo modifica a mano", () => {
    assert.match(nodo.notes, /GENERATO da scripts\/build-n8n-workflow\.mjs/);
  });
});
