// Prove del blog (29/7).
//
// Il blog e' una superficie PUBBLICA: quello che va storto qui lo vede chi
// arriva da una ricerca, non noi. Quindi si controllano le cose che rompono la
// pagina o la rendono invisibile ai motori, non lo stile.
import assert from "node:assert/strict";
import { test } from "node:test";

import { ARTICOLI, articoliOrdinati, articoloDaSlug, testoSemplice } from "../src/lib/blog";

test("ogni articolo ha uno slug utilizzabile in un indirizzo", () => {
  for (const a of ARTICOLI) {
    assert.match(a.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/, `slug non valido: ${a.slug}`);
  }
});

test("nessuno slug doppio: due articelli allo stesso indirizzo ne farebbero sparire uno", () => {
  const slug = ARTICOLI.map((a) => a.slug);
  assert.equal(new Set(slug).size, slug.length);
});

test("la descrizione sta sotto i 160 caratteri", () => {
  // Oltre, Google la tronca a meta' frase — e una descrizione troncata e'
  // peggio di una corta. L'audit SEO lo misura sulle pagine: qui si impedisce
  // che il problema nasca.
  for (const a of ARTICOLI) {
    assert.ok(
      a.descrizione.length <= 160,
      `«${a.slug}»: descrizione di ${a.descrizione.length} caratteri`,
    );
    assert.ok(a.descrizione.length >= 50, `«${a.slug}»: descrizione troppo corta`);
  }
});

test("nessun articolo e' vuoto", () => {
  for (const a of ARTICOLI) {
    assert.ok(a.corpo.length > 0, `«${a.slug}» non ha corpo`);
    assert.ok(
      testoSemplice(a).length > 300,
      `«${a.slug}» ha meno di 300 caratteri: e' un annuncio, non un articolo`,
    );
  }
});

test("ogni articolo risponde a una domanda vera", () => {
  // Non e' una formalita': un articolo che non risponde a niente e' un
  // comunicato stampa, e il blog non serve a quello.
  for (const a of ARTICOLI) {
    assert.ok(a.domanda.trim().length > 10, `«${a.slug}» non dichiara a cosa risponde`);
  }
});

test("la data e' scritta in modo che ordinarla funzioni", () => {
  for (const a of ARTICOLI) {
    assert.match(a.data, /^\d{4}-\d{2}-\d{2}$/, `«${a.slug}»: data ${a.data}`);
    assert.ok(!Number.isNaN(new Date(`${a.data}T12:00:00Z`).getTime()));
  }
});

test("la lingua e' dichiarata, e non e' obbligata a essere una delle 32", () => {
  // L'interfaccia oggi parla 32 lingue, TUTTE europee. Il blog non deve
  // ereditare quel limite: manca il cinese, l'arabo, l'hindi, lo swahili.
  for (const a of ARTICOLI) {
    assert.match(a.lang, /^[a-z]{2}(-[A-Za-z0-9]+)*$/, `«${a.slug}»: lingua ${a.lang}`);
  }
});

test("gli articoli escono dal piu' recente", () => {
  const date = articoliOrdinati().map((a) => a.data);
  assert.deepEqual(date, [...date].sort((x, y) => y.localeCompare(x)));
});

test("si trova un articolo dal suo slug, e uno inventato non esiste", () => {
  assert.ok(articoloDaSlug(ARTICOLI[0].slug));
  assert.equal(articoloDaSlug("non-esiste-questo"), undefined);
});

test("le tabelle hanno righe coerenti con le intestazioni", () => {
  // Una riga con una cella in meno non da' errore: rende una tabella storta,
  // e lo si scopre guardando la pagina pubblicata.
  for (const a of ARTICOLI) {
    for (const b of a.corpo) {
      if (b.tipo !== "tabella") continue;
      for (const riga of b.righe) {
        assert.equal(
          riga.length,
          b.intestazioni.length,
          `«${a.slug}»: riga «${riga.join("|")}» ha ${riga.length} celle su ${b.intestazioni.length}`,
        );
      }
    }
  }
});

test("le misure dei social nell'articolo coincidono con quelle del prodotto", () => {
  // E' il controllo che conta davvero. Un articolo che dice 820x312 mentre il
  // prodotto usa 851x315 e' peggio di nessun articolo: manda la gente a
  // pubblicare con la misura sbagliata, e con la nostra firma sopra.
  const a = articoloDaSlug("misure-immagini-social-2026");
  assert.ok(a, "l'articolo delle misure esiste");
  const testo = testoSemplice(a);
  for (const misura of ["1080 × 1080", "1080 × 1350", "1080 × 1920", "851 × 315", "1584 × 396", "1128 × 191"]) {
    assert.ok(testo.includes(misura), `manca ${misura}`);
  }
  assert.ok(!testo.includes("820 × 312"), "la copertina Facebook vecchia non deve comparire");
});
