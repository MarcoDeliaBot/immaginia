import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  sorgenteTrascinata,
  trascinaUnImmagine,
  urlTrascinato,
} from "../src/features/editor/utils/editor-drop";

// ─────────────────────────────────────────────────────────────────────────────
// CHE COSA E' STATO TRASCINATO (16/8, segnalazione Marco).
//
// ── PERCHE' QUESTE PROVE STANNO QUI E NON IN UN BROWSER ──
// La via «trascino il file dal computer» **non è automatizzabile con un gesto
// vero**: nessun browser lascia simulare il trascinamento di un file dal
// sistema operativo, e l'unico modo sarebbe fabbricare un `DataTransfer` e
// sparare l'evento a mano — cioè provare la sonda invece del prodotto. Il
// gesto è provato nel browser in `e2e/smoke-collage-drop.mjs`, con il mouse
// vero e partendo dal pannello Immagini; il RAMO che riconosce un file, e
// quello che riconosce un indirizzo, si provano qui.
//
// ⚠️ La decisione del sorvolo si prende sui soli TIPI, e va provata come tale:
// nel sorvolo il browser non lascia leggere né i file né le stringhe, e una
// prova che passasse `files` popolati direbbe verde su una condizione che nel
// prodotto non si verifica mai.
// ─────────────────────────────────────────────────────────────────────────────

/** Un `DataTransfer` quanto basta: i tipi, i file, e le due stringhe. */
const trasferimento = (dati: {
  files?: { type: string; nome?: string }[];
  uriList?: string;
  html?: string;
}) =>
  ({
    files: (dati.files ?? []) as unknown as FileList,
    getData: (tipo: string) =>
      tipo === "text/uri-list" ? dati.uriList ?? "" : tipo === "text/html" ? dati.html ?? "" : "",
  }) as unknown as DataTransfer;

describe("il sorvolo si decide sui tipi, che è l'unica cosa leggibile", () => {
  it("accetta i file, la lista di indirizzi e l'html", () => {
    assert.equal(trascinaUnImmagine(["Files"]), true);
    assert.equal(trascinaUnImmagine(["text/uri-list", "text/plain"]), true);
    assert.equal(trascinaUnImmagine(["text/html", "text/plain"]), true);
  });

  it("NON accetta il solo testo: lo porta con sé anche il riordino dei livelli", () => {
    // Accettarlo vorrebbe dire prendersi il rilascio di una riga del pannello
    // Livelli o di una miniatura di pagina, per poi non farci niente — cioè
    // togliere il gesto a chi lo sa gestire.
    assert.equal(trascinaUnImmagine(["text/plain"]), false);
    assert.equal(trascinaUnImmagine([]), false);
    assert.equal(trascinaUnImmagine(undefined), false);
  });
});

describe("un file dal computer", () => {
  it("vince sulle stringhe: è il contenuto vero", () => {
    const sorgente = sorgenteTrascinata(
      trasferimento({
        files: [{ type: "image/png" }],
        uriList: "https://esempio.test/altra.jpg",
      }),
    );
    assert.equal(sorgente?.tipo, "file");
  });

  it("un file che non è un'immagine non è una sorgente", () => {
    // Un PDF trascinato sul foglio non deve diventare una foto rotta.
    assert.equal(sorgenteTrascinata(trasferimento({ files: [{ type: "application/pdf" }] })), null);
  });

  it("fra più file prende il primo che è un'immagine", () => {
    const sorgente = sorgenteTrascinata(
      trasferimento({ files: [{ type: "text/csv" }, { type: "image/jpeg", nome: "foto.jpg" }] }),
    );
    assert.equal(sorgente?.tipo, "file");
    assert.equal((sorgente as { file: { nome?: string } }).file.nome, "foto.jpg");
  });
});

describe("un indirizzo trascinato", () => {
  it("legge la prima riga utile, non la stringa intera", () => {
    // `text/uri-list` è una lista, e le righe che iniziano per `#` sono
    // commenti: prenderla tutta funzionerebbe finché qualcuno non trascina da
    // un programma che ne manda due.
    assert.equal(
      urlTrascinato(trasferimento({ uriList: "# commento\r\nhttps://esempio.test/f.jpg\r\n" })),
      "https://esempio.test/f.jpg",
    );
  });

  it("prende il `data:` di una foto incorporata", () => {
    assert.equal(
      urlTrascinato(trasferimento({ uriList: "data:image/png;base64,AAA" })),
      "data:image/png;base64,AAA",
    );
  });

  it("ripiega sull'html quando la sorgente manda solo quello", () => {
    assert.equal(
      urlTrascinato(trasferimento({ html: '<a href="x"><img src="https://esempio.test/g.png"></a>' })),
      "https://esempio.test/g.png",
    );
  });

  it("rifiuta ciò che la pagina non potrebbe caricare", () => {
    // Un `file:///` trascinato da un gestore di file non è raggiungibile dalla
    // pagina: accettarlo prometterebbe un inserimento che finisce in silenzio.
    assert.equal(urlTrascinato(trasferimento({ uriList: "file:///C:/foto.jpg" })), null);
    assert.equal(urlTrascinato(trasferimento({ uriList: "https://esempio.test/pagina" })), "https://esempio.test/pagina");
    assert.equal(urlTrascinato(trasferimento({ uriList: "javascript:alert(1)" })), null);
    assert.equal(urlTrascinato(trasferimento({ html: "<b>niente foto</b>" })), null);
  });

  it("senza niente da trascinare non c'è sorgente", () => {
    assert.equal(sorgenteTrascinata(trasferimento({})), null);
    assert.equal(sorgenteTrascinata(null), null);
    assert.equal(urlTrascinato(undefined), null);
  });
});
