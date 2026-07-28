import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  caricamentoHaPersoImmagini,
  immaginiSenzaSorgente,
  immaginiTotali,
  salvataggioSicuro,
} from "../src/features/editor/utils/save-guard-images";

const doc = (objects: unknown[]) => JSON.stringify({ objects });
const img = (src: unknown) => ({ type: "image", left: 10, top: 10, width: 100, height: 100, src });

describe("Salvataggio: non si cancella un'immagine", () => {
  it("riconosce l'immagine che ha perso l'indirizzo", () => {
    // È esattamente ciò che Fabric scrive quando l'elemento non si è caricato.
    assert.equal(immaginiSenzaSorgente(doc([img("")])), 1);
    assert.equal(immaginiSenzaSorgente(doc([img("   ")])), 1);
    assert.equal(immaginiSenzaSorgente(doc([img(undefined)])), 1);
  });

  it("non se la prende con le immagini sane", () => {
    assert.equal(immaginiSenzaSorgente(doc([img("https://esempio/a.png")])), 0);
    assert.equal(immaginiSenzaSorgente(doc([img("data:image/png;base64,AAA")])), 0);
  });

  it("guarda anche dentro le pagine di un progetto multipagina", () => {
    // Fermarsi al primo livello proteggerebbe solo la prima pagina: su un deck
    // di otto pagine vorrebbe dire quasi niente.
    const deck = JSON.stringify({
      v: 2,
      pages: [
        { id: "p1", json: doc([img("https://esempio/ok.png")]) },
        { id: "p2", json: doc([img("")]) },
      ],
    });
    assert.equal(immaginiSenzaSorgente(deck), 1);
  });

  it("un JSON rotto o vuoto non conta come danno", () => {
    // Non deve bloccare i salvataggi per un documento che non sa leggere.
    assert.equal(immaginiSenzaSorgente(""), 0);
    assert.equal(immaginiSenzaSorgente("{ rotto"), 0);
    assert.equal(immaginiSenzaSorgente(null), 0);
  });
});

describe("Salvataggio: si blocca il peggioramento, non lo stato", () => {
  it("blocca il salvataggio che fa sparire un'immagine", () => {
    const prima = doc([img("https://esempio/donna.jpg")]);
    const dopo = doc([img("")]);
    assert.equal(salvataggioSicuro(dopo, prima), false);
  });

  it("lascia passare un salvataggio normale", () => {
    const prima = doc([img("https://esempio/a.png")]);
    const dopo = doc([img("https://esempio/a.png"), { type: "textbox", text: "ciao" }]);
    assert.equal(salvataggioSicuro(dopo, prima), true);
  });

  it("chi ha già un'immagine rotta può continuare a lavorare", () => {
    // Bloccare in assoluto vorrebbe dire che chi ha subito il danno ieri non
    // può più salvare niente: si impedisce il PEGGIORAMENTO, non lo stato.
    const prima = doc([img(""), img("https://esempio/b.png")]);
    const dopo = doc([img(""), img("https://esempio/b.png"), { type: "rect" }]);
    assert.equal(salvataggioSicuro(dopo, prima), true);
  });

  it("e chi ne ripara una può salvare il miglioramento", () => {
    const prima = doc([img(""), img("")]);
    const dopo = doc([img("https://esempio/ok.png"), img("")]);
    assert.equal(salvataggioSicuro(dopo, prima), true);
  });

  it("senza un documento precedente non si blocca niente", () => {
    // Alla prima apertura non c'è termine di paragone: bloccare sarebbe
    // impedire di lavorare a chi non ha nessun problema.
    assert.equal(salvataggioSicuro(doc([img("")]), null), false);
    assert.equal(salvataggioSicuro(doc([img("ok")]), null), true);
  });
});

describe("Salvataggio: l'immagine SPARITA, non azzerata", () => {
  it("conta le immagini, rotte comprese", () => {
    assert.equal(immaginiTotali(doc([img("a"), img(""), { type: "textbox" }])), 2);
  });

  it("riconosce il caricamento che ha perso un'immagine", () => {
    // È il caso vero: Fabric non riesce a caricare la foto e l'oggetto sparisce
    // dal foglio. Contare gli indirizzi vuoti dava zero, e lo zero era giusto:
    // era la domanda a essere sbagliata.
    const salvato = doc([img("https://x/donna.jpg"), img("https://x/monte.jpg")]);
    const caricato = doc([img("https://x/monte.jpg")]);
    assert.equal(caricamentoHaPersoImmagini(salvato, caricato), true);
  });

  it("non si allarma per un'apertura sana", () => {
    const salvato = doc([img("https://x/a.jpg")]);
    assert.equal(caricamentoHaPersoImmagini(salvato, salvato), false);
  });

  it("e nemmeno se l'utente ne AGGIUNGE una", () => {
    const salvato = doc([img("https://x/a.jpg")]);
    const dopo = doc([img("https://x/a.jpg"), img("https://x/b.jpg")]);
    assert.equal(caricamentoHaPersoImmagini(salvato, dopo), false);
  });
});
