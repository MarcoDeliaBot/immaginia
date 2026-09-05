import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";

import { oggettiPro, violazioniPro } from "../src/lib/server/rifiuto-pro";

// ─────────────────────────────────────────────────────────────────────────────
// IL MURO SERVER-SIDE PER GLI OGGETTI PRO (159) — il modulo è PURO: json
// salvato + json in arrivo dentro, violazioni fuori. La lista delle proprietà
// bloccate è COPIATA da `applicaVincoliPro` (114): movimento, scala, rotazione
// e testo. Il riempimento NON è bloccato tranche 0 — ed è la controprova (e).
// I cinque casi della lettera, più l'impronta per i progetti senza objectId.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));
const ROTTE = join(QUI, "..", "src", "app", "api", "[[...route]]");

const pro = (objectId: string, extra: Record<string, unknown> = {}) => ({
  objectId,
  type: "Rect",
  left: 10,
  top: 20,
  width: 100,
  height: 50,
  scaleX: 1,
  scaleY: 1,
  angle: 0,
  immaginiaPro: true,
  ...extra,
});
const nonPro = (objectId: string, extra: Record<string, unknown> = {}) => ({
  objectId,
  type: "Rect",
  left: 0,
  top: 0,
  width: 30,
  height: 30,
  fill: "#ff0000",
  ...extra,
});
const documento = (...oggetti: unknown[]) => JSON.stringify({ objects: oggetti });

describe("rifiuto-pro (159): i cinque casi della lettera, sul modulo puro", () => {
  const salvato = documento(pro("pro-a"), pro("pro-b"), nonPro("semplice"));

  test("(a) un oggetto Pro spostato → [modificato]", () => {
    const arrivo = documento(
      pro("pro-a", { left: 999 }),
      pro("pro-b"),
      nonPro("semplice"),
    );
    const violazioni = violazioniPro(salvato, arrivo);
    assert.deepEqual(
      violazioni,
      [{ id: "id:pro-a", tipo: "modificato" }],
      `arrivate ${JSON.stringify(violazioni)}`,
    );
  });

  test("(b) un oggetto Pro tolto → [rimosso]", () => {
    const arrivo = documento(pro("pro-a"), nonPro("semplice"));
    const violazioni = violazioniPro(salvato, arrivo);
    assert.deepEqual(violazioni, [{ id: "id:pro-b", tipo: "rimosso" }]);
  });

  test("(c) il colore di un oggetto NON Pro cambia → nessuna violazione", () => {
    const arrivo = documento(
      pro("pro-a"),
      pro("pro-b"),
      nonPro("semplice", { fill: "#00ff00" }),
    );
    assert.deepEqual(violazioniPro(salvato, arrivo), []);
  });

  test("(d) un TERZO oggetto Pro aggiunto → lecito (applicare è lecito)", () => {
    const arrivo = documento(
      pro("pro-a"),
      pro("pro-b"),
      nonPro("semplice"),
      pro("pro-nuovo"),
    );
    assert.deepEqual(violazioniPro(salvato, arrivo), []);
  });

  test("(e) il riempimento di un oggetto Pro cambia → non è tra i vincoli tranche 0", () => {
    const arrivo = documento(
      pro("pro-a", { fill: "#00ff00" }),
      pro("pro-b"),
      nonPro("semplice"),
    );
    assert.deepEqual(violazioniPro(salvato, arrivo), []);
  });

  test("il testo di un oggetto Pro cambia → modificato (editable=false lo blocca)", () => {
    const salvatoConTesto = documento(
      { objectId: "t1", type: "Textbox", text: "vecchio", immaginiaPro: true },
    );
    const arrivoBuono = documento(
      { objectId: "t1", type: "Textbox", text: "vecchio", immaginiaPro: true },
    );
    const arrivoCambiato = documento(
      { objectId: "t1", type: "Textbox", text: "nuovo", immaginiaPro: true },
    );
    assert.deepEqual(violazioniPro(salvatoConTesto, arrivoBuono), []);
    const violazioni = violazioniPro(salvatoConTesto, arrivoCambiato);
    assert.deepEqual(violazioni, [{ id: "id:t1", tipo: "modificato" }]);
  });
});

describe("rifiuto-pro (159): l'impronta per chi non ha objectId", () => {
  const senzaId = (left: number, extra: Record<string, unknown> = {}) => ({
    type: "Rect",
    left,
    top: 20,
    width: 100,
    height: 50,
    text: undefined,
    immaginiaPro: true,
    ...extra,
  });

  test("due oggetti identici senza objectId si riconoscono dall'impronta", () => {
    const salvato = documento(senzaId(10));
    const arrivo = documento(senzaId(10));
    assert.deepEqual(violazioniPro(salvato, arrivo), []);
  });

  test("uno spostato cambia l'impronta → è un oggetto diverso: rimosso + lecito-nuovo", () => {
    const salvato = documento(senzaId(10));
    const arrivo = documento(senzaId(999));
    const violazioni = violazioniPro(salvato, arrivo);
    assert.equal(violazioni.length, 1);
    assert.equal(violazioni[0].tipo, "rimosso");
    assert.ok(violazioni[0].id.startsWith("impronta:"), "la chiave non è l'impronta");
  });
});

describe("rifiuto-pro (159): le pagine multiple e il json marcio", () => {
  test("un oggetto Pro dentro pages[0].objects è coperto", () => {
    const salvato = JSON.stringify({
      pages: [{ objects: [pro("in-pagina")] }],
    });
    const arrivo = JSON.stringify({
      pages: [{ objects: [pro("in-pagina", { left: 777 })] }],
    });
    const violazioni = violazioniPro(salvato, arrivo);
    assert.equal(violazioni.length, 1);
    assert.equal(violazioni[0].tipo, "modificato");
  });

  test("json che non si riesce a leggere: nessuna violazione finta", () => {
    assert.deepEqual(violazioniPro("{marcio", documento(pro("pro-a"))), []);
    assert.deepEqual(violazioniPro(documento(pro("pro-a")), "{marcio"), []);
  });
});

describe("rifiuto-pro (159): il cablaggio in projects.ts", () => {
  // ⚠️ I fine riga si normalizzano: su Windows il checkout è CRLF e le
  // occorrenze cercate qui sotto usano \n — senza normalizzare la guardia
  // sarebbe rossa solo su una macchina, che è la peggior forma di cancello.
  const ROTTE = readFileSync(
    join(QUI, "..", "src", "app", "api", "[[...route]]", "projects.ts"),
    "utf8",
  ).replace(/\r\n/g, "\n");

  test("la PATCH ha il rifiuto, PRIMA dell'offload e della scrittura", () => {
    assert.ok(ROTTE.includes('"contenuto-pro-bloccato"'), "manca il 403 col codice");
    const violazioni = ROTTE.indexOf("violazioniPro(salvato.json, values.json)");
    assert.ok(violazioni > 0, "manca la chiamata a violazioniPro");
    // nel tratto di file DOPO il rifiuto devono restare l'offload e LA scrittura
    // della PATCH (i .update delle rotte precedenti non contano)
    const dopo = ROTTE.slice(violazioni);
    const offloadDopo = dopo.indexOf("await offloadInlineImages(");
    const scritturaDopo = dopo.indexOf(".update(projects)");
    assert.ok(offloadDopo > 0, "l'offload non arriva dopo il rifiuto");
    assert.ok(scritturaDopo > 0, "la scrittura non arriva dopo il rifiuto");
  });

  test("il rifiuto vale solo a chi non può usare il Pro (puoUsareIlPro prima)", () => {
    const chiamata = ROTTE.indexOf("puoUsareIlPro(\n          auth.token.id,");
    const negazione = ROTTE.indexOf("if (!puoPro) {");
    assert.ok(chiamata > 0 && negazione > chiamata, "manca la guardia puoUsareIlPro");
  });
});
