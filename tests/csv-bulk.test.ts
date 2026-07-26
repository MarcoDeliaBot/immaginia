import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  applyRow,
  bulkPlan,
  BULK_MAX,
  detectDelimiter,
  matchColumns,
  parseCsv,
  placeholdersOf,
} from "../src/features/editor/utils/csv-bulk";

// ─────────────────────────────────────────────────────────────────────────────
// I quattro modi di sbagliare un CSV. Nessuno di questi dà errore: danno tutti
// una tabella sbagliata, e il difetto si scopre guardando duecento grafiche.
// ─────────────────────────────────────────────────────────────────────────────

describe("il separatore si riconosce, non si presume", () => {
  it("la virgola", () => {
    assert.equal(detectDelimiter("nome,prezzo\nMela,2"), ",");
  });

  it("il punto e virgola: è così che esporta Excel in italiano", () => {
    // Il difetto che questo impedisce: leggere il file di mezza Europa come
    // una colonna sola. Nessun errore, nessun avviso, una tabella inutile.
    assert.equal(detectDelimiter("nome;prezzo\nMela;2,50"), ";");
  });

  it("il tabulatore, che è quello che esce da un copia-incolla", () => {
    assert.equal(detectDelimiter("nome\tprezzo\nMela\t2"), "\t");
  });

  it("una virgola dentro un titolo non fa vincere la virgola", () => {
    const csv = '"Prodotto, con virgola";prezzo\n"Mela, rossa";2';
    assert.equal(detectDelimiter(csv), ";");
  });

  it("colonna unica: nessun separatore è una risposta legittima", () => {
    assert.equal(detectDelimiter("nome\nMela\nPera"), ",");
    assert.deepEqual(parseCsv("nome\nMela\nPera").rows, [["Mela"], ["Pera"]]);
  });
});

describe("le virgolette", () => {
  it('"Rossi, Mario" è UN campo, non due', () => {
    // Sfalsare di una colonna manda il prezzo sotto «descrizione», e non se ne
    // accorge nessuno finché non guarda le grafiche.
    const { rows } = parseCsv('nome,ruolo\n"Rossi, Mario",Direttore');
    assert.deepEqual(rows, [["Rossi, Mario", "Direttore"]]);
  });

  it("due virgolette di fila sono una virgoletta vera", () => {
    const { rows } = parseCsv('frase\n"Ha detto ""sì"" subito"');
    assert.deepEqual(rows, [['Ha detto "sì" subito']]);
  });

  it("un a capo dentro le virgolette non spezza la riga", () => {
    const { rows } = parseCsv('nome,note\nMela,"prima riga\nseconda riga"');
    assert.equal(rows.length, 1);
    assert.equal(rows[0][1], "prima riga\nseconda riga");
  });

  it("il separatore dentro le virgolette non separa, qualunque sia", () => {
    const { rows } = parseCsv('a;b\n"uno;due";tre');
    assert.deepEqual(rows, [["uno;due", "tre"]]);
  });
});

describe("le insidie del file salvato da Excel", () => {
  it("il BOM sparisce, o la prima colonna non funziona mai", () => {
    // È sempre e solo la PRIMA a non funzionare, e sembra una maledizione.
    const { headers } = parseCsv("﻿nome,prezzo\nMela,2");
    assert.deepEqual(headers, ["nome", "prezzo"]);
  });

  it("le righe con CRLF si leggono come le altre", () => {
    const { headers, rows } = parseCsv("nome,prezzo\r\nMela,2\r\nPera,3\r\n");
    assert.deepEqual(headers, ["nome", "prezzo"]);
    assert.deepEqual(rows, [["Mela", "2"], ["Pera", "3"]]);
  });

  it("le righe vuote in fondo non diventano grafiche bianche", () => {
    const { rows } = parseCsv("nome\nMela\n\n\n");
    assert.deepEqual(rows, [["Mela"]]);
  });

  it("gli spazi attorno alle intestazioni non contano", () => {
    assert.deepEqual(parseCsv(" nome , prezzo \nMela,2").headers, ["nome", "prezzo"]);
  });

  it("file vuoto: nessuna intestazione, nessuna riga, nessun crollo", () => {
    assert.deepEqual(parseCsv(""), { headers: [], rows: [] });
    assert.deepEqual(parseCsv("\n\n"), { headers: [], rows: [] });
  });

  it("solo intestazioni: zero grafiche, e non è un errore", () => {
    const table = parseCsv("nome,prezzo");
    assert.deepEqual(table.headers, ["nome", "prezzo"]);
    assert.equal(table.rows.length, 0);
  });
});

describe("i segnaposto nel disegno", () => {
  it("si trovano, anche con gli spazi dentro le graffe", () => {
    assert.deepEqual(placeholdersOf("Ciao {{nome}}, costa {{ prezzo }}"), [
      "nome",
      "prezzo",
    ]);
  });

  it("lo stesso segnaposto ripetuto si conta una volta", () => {
    assert.deepEqual(placeholdersOf("{{nome}} — {{nome}}"), ["nome"]);
  });

  it("un testo senza graffe non ne ha", () => {
    assert.deepEqual(placeholdersOf("Solo testo"), []);
  });
});

describe("l'abbinamento fra segnaposto e colonne", () => {
  it("non pretende maiuscole, accenti e spazi identici", () => {
    // Nessuno scrive `{{Prezzo}}` e intitola la colonna esattamente «Prezzo».
    const { mapping, missing } = matchColumns(
      ["Prezzo", "città", "nome prodotto"],
      ["prezzo", "CITTA", "Nome_Prodotto"],
    );
    assert.deepEqual(missing, []);
    assert.deepEqual(mapping, { Prezzo: 0, "città": 1, "nome prodotto": 2 });
  });

  it("dice quali segnaposto non hanno una colonna", () => {
    // Da dire PRIMA di creare duecento grafiche col buco.
    const { missing } = matchColumns(["nome", "sconto"], ["nome", "prezzo"]);
    assert.deepEqual(missing, ["sconto"]);
  });

  it("due colonne omonime: vince la prima, che è quella che si vede", () => {
    const { mapping } = matchColumns(["nome"], ["nome", "Nome"]);
    assert.equal(mapping["nome"], 0);
  });
});

describe("la sostituzione riga per riga", () => {
  const mapping = { nome: 0, prezzo: 1 };

  it("mette i valori al posto dei segnaposto", () => {
    assert.equal(
      applyRow("{{nome}} costa {{prezzo}} euro", ["Mela", "2,50"], mapping),
      "Mela costa 2,50 euro",
    );
  });

  it("un segnaposto senza colonna RESTA VISIBILE, non sparisce", () => {
    // Sparire in silenzio produrrebbe duecento grafiche con un buco, e nessuno
    // saprebbe che cosa è andato storto. Lasciato lì, si vede al primo sguardo.
    assert.equal(applyRow("{{nome}} — {{sconto}}", ["Mela"], mapping), "Mela — {{sconto}}");
  });

  it("una cella vuota diventa vuota, non «undefined»", () => {
    assert.equal(applyRow("[{{prezzo}}]", ["Mela"], mapping), "[]");
  });

  it("gli spazi dentro le graffe non impediscono la sostituzione", () => {
    assert.equal(applyRow("{{ nome }}", ["Mela"], mapping), "Mela");
  });
});

describe("che cosa succederà se premo «crea»", () => {
  const table = { headers: ["nome", "prezzo"], rows: Array.from({ length: 250 }, () => ["x", "1"]) };

  it("il limite si dice, non si tronca in silenzio", () => {
    // Troncare senza dirlo farebbe credere che il file fosse più corto.
    const plan = bulkPlan(table, ["nome"]);
    assert.equal(plan.count, BULK_MAX);
    assert.equal(plan.skipped, 250 - BULK_MAX);
  });

  it("sotto il limite non si scarta niente", () => {
    const plan = bulkPlan({ headers: ["nome"], rows: [["a"], ["b"]] }, ["nome"]);
    assert.deepEqual(plan, { count: 2, skipped: 0, missing: [] });
  });

  it("i segnaposto orfani si annunciano prima", () => {
    const plan = bulkPlan({ headers: ["nome"], rows: [["a"]] }, ["nome", "prezzo"]);
    assert.deepEqual(plan.missing, ["prezzo"]);
  });

  it("un limite assurdo non crea né meno di zero né più del tetto", () => {
    assert.equal(bulkPlan(table, [], -5).count, 0);
    assert.equal(bulkPlan(table, [], 10_000).count, BULK_MAX);
  });
});
