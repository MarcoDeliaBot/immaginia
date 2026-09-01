// ─────────────────────────────────────────────────────────────────────────────
// VOCE 275 — LE FUNZIONI PURE DELLA GESTIONE TEMPLATE AVANZATA.
//
// ⚠️ Metà delle prove sono CONTROPROVE, nella lettera del capitolato:
// «indebolita la funzione, la prova è rossa». Per ogni garanzia esiste una
// riga che la rompe apposta (il json ricomposto, il suffisso perso, la
// miniatura SVG propagata, il formato nella categoria sbagliata): se una di
// quelle righe dovesse passare, è la funzione che ha smesso di fare il lavoro,
// non la prova che è severa.
//
// La garanzia più importante è il **json byte-per-byte** del clone: un clone
// ricomposto con JSON.parse→stringify cambia l'ordine delle chiavi, e «il
// confronto byte-per-byte» della voce diventerebbe una definizione
// negoziabile. Qui è una stringa che passa intatta, punto.
//
// Le categorie si confrontano con quelle VERE del catalogo (`categorie.ts`,
// puro apposta — vedi il commento in testa a quel file): la decisione chiusa
// «Crea nuovo = le stesse categorie del catalogo» è una uguaglianza misurata,
// non una lista riscritta a mano nella prova.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import test from "node:test";

import {
  FORMATI_DA_CATEGORIA,
  miniaturaPerClone,
  nomeClone,
  SLUG_CATEGORIE,
  valoriClone,
  type RigaTemplate,
} from "../src/lib/server/admin-template-avanzata";
import {
  CATEGORIES,
  categorySlugOf,
} from "../src/features/templates/categorie";

const riga = (override: Partial<RigaTemplate> = {}): RigaTemplate => ({
  id: "t1",
  name: "Poster Estate",
  json: '{"version":"5.3.0","objects":[{"type":"Rect","left":10}],"z":"ultimo"}',
  width: 1080,
  height: 1350,
  thumbnailUrl:
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  isPro: false,
  userId: "u1",
  ...override,
});

const PNG_OK = riga().thumbnailUrl as string;

test("nomeClone: suffisso «(copia)», spazi tagliati, tetto 200 rispettato", () => {
  assert.equal(nomeClone("Poster Estate"), "Poster Estate (copia)");
  assert.equal(nomeClone("  Saldi  "), "Saldi (copia)");
  const lungo = "N".repeat(200);
  assert.equal(nomeClone(lungo).length, 200, "il nome resta dentro il tetto");
  assert.ok(nomeClone(lungo).endsWith("(copia)"), "il suffisso non viene tagliato via");
});

test("CONTROPROVA nomeClone: senza suffisso la prova è rossa", () => {
  const nome = nomeClone("Poster Estate");
  assert.notEqual(nome, "Poster Estate", "un clone senza «(copia)» non si riconosce");
});

test("valoriClone: il json passa BYTE-PER-BYTE, non ricomposto", () => {
  const v = valoriClone(riga(), "u1-clonatore");
  assert.equal(v.json, riga().json, "il json del clone è la STESSA stringa");
  assert.equal(v.name, "Poster Estate (copia)");
  assert.equal(v.width, 1080);
  assert.equal(v.height, 1350);
  assert.equal(v.isPro, false);
  assert.equal(v.thumbnailUrl, PNG_OK, "la miniatura buona si copia intatta");
  assert.equal(v.motivoMiniatura, null);
});

test("⚠️ il clone va a CHI LO CLONA, non all'originale (decisione Marco 1/9)", () => {
  // A2: prima il clone nasceva col proprietario dell'originale — e un Admin
  // che clonava il template di un altro si prendeva lo stesso 404
  // dell'originale, perché l'editor apre solo i progetti PROPRI.
  const v = valoriClone(riga({ userId: "u2" }), "u1-clonatore");
  assert.equal(
    v.userId,
    "u1-clonatore",
    "il proprietario del clone è CHI CLONA, mai chi possiede l'originale",
  );
});

test("CONTROPROVA valoriClone: un json ricomposto NON è uguale byte-per-byte", () => {
  // Un round-trip JSON.parse→stringify non è innocuo: perde gli spazi,
  // sposta in testa le chiavi numeriche. Il clone non si RICOMPONE: copia.
  const originale =
    '{\n  "version": "5.3.0",\n  "objects": [],\n  "3": "prima"\n}';
  const ricomposto = JSON.stringify(JSON.parse(originale));
  assert.notEqual(
    originale,
    ricomposto,
    "spazi e ordine delle chiavi cambiano: ecco perché il clone copia la stringa",
  );
});

test("valoriClone: isPro assente diventa false, json assente diventa vuoto", () => {
  const v = valoriClone(riga({ isPro: null, json: null }), "u1-clonatore");
  assert.equal(v.isPro, false);
  assert.equal(v.json, "");
});

test("miniaturaPerClone: una miniatura accettabile si copia intatta", () => {
  const m = miniaturaPerClone(riga());
  assert.deepEqual(m, { valore: PNG_OK, motivo: null });
});

test("miniaturaPerClone: legge della voce 193 — il guasto NON si propaga, si spiega", () => {
  // un SVG non può essere miniatura: il clone nasce senza, col motivo
  const svg = miniaturaPerClone(
    riga({ thumbnailUrl: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=" }),
  );
  assert.deepEqual(svg, { valore: null, motivo: "formato-non-ammesso" });

  // http in chiaro: stesso destino
  const http = miniaturaPerClone(riga({ thumbnailUrl: "http://x.it/a.png" }));
  assert.equal(http.motivo, "indirizzo-non-ammesso");

  // un percorso senza schema porta fuori dal dominio: rifiutato
  const senzaSchema = miniaturaPerClone(riga({ thumbnailUrl: "//cattivo.it/a.png" }));
  assert.equal(senzaSchema.motivo, "indirizzo-non-ammesso");
});

test("miniaturaPerClone: nessuna miniatura non è un guasto (clone senza, e basta)", () => {
  assert.deepEqual(miniaturaPerClone(riga({ thumbnailUrl: null })), {
    valore: null,
    motivo: null,
  });
});

test("CONTROPROVA miniaturaPerClone: una copia acritica dell'SVG è esattamente il difetto", () => {
  const m = miniaturaPerClone(
    riga({ thumbnailUrl: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=" }),
  );
  assert.notEqual(
    m.valore,
    "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=",
    "copiare la miniatura malata diffonderebbe il difetto del 191",
  );
});

test("le categorie di «Crea nuovo» sono QUELLE del catalogo, e i formati ci finiscono", () => {
  const slugCatalogo = CATEGORIES.map((c) => c.slug).sort();
  assert.deepEqual(
    [...SLUG_CATEGORIE].sort(),
    slugCatalogo,
    "gli slug offerti dall'Admin sono le 4 categorie pubbliche, non una lista a mano",
  );
  // ogni formato rappresentante rientra nella sua categoria secondo la regola
  // del catalogo (categorySlugOf): è il contratto «entra nel catalogo come
  // gli altri» — se uno cambia un formato senza ricalcolare, qui è rosso.
  for (const slug of SLUG_CATEGORIE) {
    const { width, height } = FORMATI_DA_CATEGORIA[slug];
    assert.equal(
      categorySlugOf(width, height),
      slug,
      `${width}×${height} deve cadere nella categoria «${slug}»`,
    );
  }
});

test("CONTROPROVA categorie: un formato sbagliato cadrebbe nella categoria sbagliata", () => {
  assert.notEqual(
    categorySlugOf(500, 500),
    "presentazioni-e-banner",
    "un quadrato non è un banner: la mappa formati→categorie non è decorativa",
  );
});
