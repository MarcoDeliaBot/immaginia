import assert from "node:assert/strict";
import test from "node:test";

import {
  CATEGORIES,
  CATEGORIE_MERCATO,
  categorySlugOf,
  getCategory,
  slugCategoriaDi,
} from "../src/features/templates/categorie";
import { BUILTIN_TEMPLATES } from "../src/features/editor/data/builtin-templates";

// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 407 — LE DUE STRADE DEL GRUPPO (voce 261).
// Con campo categoria di mercato → quella vince. Senza campo → il formato,
// com'è sempre stato: nessun template sparisce dal catalogo.
// ─────────────────────────────────────────────────────────────────────────────

test("le categorie di formato restano: nessuna cancellata, nessuna rinominata", () => {
  const slugs = CATEGORIES.map((c) => c.slug);
  for (const slug of ["post-instagram", "storie-e-reel", "poster-e-volantini", "presentazioni-e-banner"]) {
    assert.ok(slugs.includes(slug), `la categoria di formato «${slug}» c'è ancora`);
  }
});

test("le sei categorie di mercato esistono in lista loro e getCategory le trova", () => {
  assert.equal(CATEGORIES.length, 4, "le quattro di formato non si toccano (il contratto dell'Admin)");
  assert.equal(CATEGORIE_MERCATO.length, 6, "sei mercati, quelli della griglia voce 261");
  for (const slug of ["ristorazione", "palestra", "immobiliare", "bellezza", "eventi", "negozi"]) {
    const c = getCategory(slug);
    assert.ok(c, `getCategory trova anche la categoria di mercato «${slug}»`);
    assert.ok(c!.h1.length > 10 && c!.metaTitle.includes("Immaginia"), `«${slug}» porta titolo e meta veri`);
  }
});

test("STRADA 1 — con campo: la categoria di mercato vince sul formato", () => {
  // un volantino di pizzeria (1240×1748 → il formato direbbe poster-e-volantini)
  assert.equal(slugCategoriaDi("ristorazione", 1240, 1748), "ristorazione");
  // una storia di saldi (1080×1920 → il formato direbbe storie-e-reel)
  assert.equal(slugCategoriaDi("negozi", 1080, 1920), "negozi");
  // e un annuncio immobiliare orizzontale resta immobiliare
  assert.equal(slugCategoriaDi("immobiliare", 1920, 1080), "immobiliare");
});

test("STRADA 2 — senza campo (o con campo finto): il formato, com'è oggi", () => {
  assert.equal(slugCategoriaDi(undefined, 1080, 1080), "post-instagram");
  assert.equal(slugCategoriaDi(undefined, 1240, 1748), "poster-e-volantini");
  assert.equal(slugCategoriaDi(undefined, 1920, 1080), "presentazioni-e-banner");
  assert.equal(slugCategoriaDi(undefined, 1080, 1920), "storie-e-reel");
  // il ripiego è anche la guardia: un campo che non corrisponde a nessuna
  // categoria non crea pagine orfane
  assert.equal(slugCategoriaDi("categoria-inventata", 1240, 1748), "poster-e-volantini");
  // e la deduzione di formato è quella di ieri, chiave per chiave
  assert.equal(slugCategoriaDi(undefined, 1920, 1080), categorySlugOf(1920, 1080));
});

test("i template incorporati: chi ha mercato ha uno slug vero, chi non l'ha resta sul formato", () => {
  // nessuno sparisce: tutti hanno identità e dati minimi
  assert.ok(BUILTIN_TEMPLATES.length >= 50, `i builtin sono ${BUILTIN_TEMPLATES.length}`);
  for (const t of BUILTIN_TEMPLATES) {
    assert.ok(t.id && t.name && t.json && t.width > 0 && t.height > 0, `${t.id} è intero`);
  }
  // il criterio: il campo c'è SOLO se il nome dichiara un mestiere
  const conMercato = BUILTIN_TEMPLATES.filter((t) => t.categoriaMercato);
  assert.ok(conMercato.length >= 10, `i catalogati per mercato sono ${conMercato.length}`);
  for (const t of conMercato) {
    assert.ok(getCategory(t.categoriaMercato!), `${t.id}: «${t.categoriaMercato}» è una categoria vera`);
  }
  // due esempi per nome, presi dal file
  const caffe = BUILTIN_TEMPLATES.find((t) => t.id === "builtin-coffee-menu");
  assert.equal(caffe?.categoriaMercato, "ristorazione");
  const quadretti = BUILTIN_TEMPLATES.find((t) => t.id === "builtin-griglia-quadretti");
  assert.equal(quadretti?.categoriaMercato, undefined, "la carta stampabile non ha mestiere: resta sul formato");

  // le due strade, sugli oggetti veri: il gruppo segue il campo quando c'è
  const gruppoCaffe = slugCategoriaDi(caffe?.categoriaMercato, caffe!.width, caffe!.height);
  assert.equal(gruppoCaffe, "ristorazione", "il menu del caffè finisce con i ristoranti");
  const gruppoQuadretti = slugCategoriaDi(quadretti?.categoriaMercato, quadretti!.width, quadretti!.height);
  assert.equal(gruppoQuadretti, categorySlugOf(quadretti!.width, quadretti!.height), "la carta segue il formato");
  // e ogni slug prodotto è una categoria che esiste: nessuna pagina orfana
  for (const t of BUILTIN_TEMPLATES) {
    const slug = slugCategoriaDi(t.categoriaMercato, t.width, t.height);
    assert.ok(getCategory(slug), `${t.id} finisce in «${slug}», che esiste`);
  }
  // e il vecchio contratto dell'Admin regge: «Crea nuovo» offre le quattro
  // di formato, non una lista a mano
  const slugCatalogo = CATEGORIES.map((c) => c.slug).sort();
  assert.deepEqual(slugCatalogo, ["post-instagram", "poster-e-volantini", "presentazioni-e-banner", "storie-e-reel"]);
});
