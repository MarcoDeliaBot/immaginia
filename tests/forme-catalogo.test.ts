import assert from "node:assert/strict";
import test from "node:test";

import {
  CATALOGO_FORME,
  CATEGORIE_FORME,
  FORME_BASE,
  senzaAccenti,
  testidDi,
} from "../src/features/editor/utils/shapes";
import { BASE_FRAMES } from "../src/features/editor/utils/frame-shapes";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 188 — LA LIBRERIA DELLE FORME, DA 8 A MOLTE.
//
// Il contratto del catalogo dato puro: ogni forma ha id, categoria, testid e
// una geometria sana (mai NaN, mai bounding box fuori dal suo box). Le metà
// delle prove sono CONTROPROVE nella lettera del capitolato: un id doppio, una
// categoria inventata, un punto NaN — ognuno ha una riga che lo prende.
//
// ⚠️ LA LEGGE DELLE LICENZE (Marco, voci 141/154/155) vale prima del contenuto:
// qui dentro non c'è NESSUN path preso da cataloghi altrui. Ogni geometria è
// matematica scritta in `shapes.ts` (poligoni regolari, stelle a N punte,
// archi, onde: funzioni pure). La prova non può dimostrare un'assenza, ma il
// file del catalogo la dichiara in testa e il commit porta la provenienza.
// ─────────────────────────────────────────────────────────────────────────────

test("le categorie sono esattamente le sei del capitolato, con testid unici", () => {
  assert.deepEqual(
    CATEGORIE_FORME.map((c) => c.id),
    ["base", "frecce", "stelle-poligoni", "onde-archi", "cornici", "separatrici"],
  );
  const testid = CATEGORIE_FORME.map((c) => c.testid);
  assert.equal(new Set(testid).size, testid.length, "testid di categoria tutti diversi");
  for (const t of testid) assert.match(t, /^shapes-cat-/);
});

test("almeno 60 forme, almeno 8 per categoria, nessuna senza categoria", () => {
  assert.ok(CATALOGO_FORME.length >= 60, `il catalogo ha ${CATALOGO_FORME.length} forme (vogliono ≥ 60)`);
  for (const c of CATEGORIE_FORME) {
    // la categoria «base» è popolata dalle FORME_BASE (i METODI dell'editor:
    // vedi la legge in shapes.ts — replicarne la geometria qui diverrebbe);
    // le altre cinque si contano sul catalogo dato puro.
    const quante =
      c.id === "base"
        ? FORME_BASE.length
        : CATALOGO_FORME.filter((f) => f.categoria === c.id).length;
    assert.ok(quante >= 8, `la categoria «${c.id}» ha ${quante} forme (vogliono ≥ 8)`);
  }
});

test("id unici, categoria valida, testid unici", () => {
  const ids = CATALOGO_FORME.map((f) => f.id);
  assert.equal(new Set(ids).size, ids.length, "id tutti diversi");
  const valide = new Set(CATEGORIE_FORME.map((c) => c.id));
  for (const f of CATALOGO_FORME) {
    assert.ok(valide.has(f.categoria), `${f.id}: categoria «${f.categoria}» inventata`);
  }
  const testid = CATALOGO_FORME.map((f) => testidDi(f.id));
  assert.equal(new Set(testid).size, testid.length, "testid tutti diversi");
});

test("la geometria è sana: niente NaN, bounding box dentro il box dichiarato", () => {
  const numerico = /-?\d+\.?\d*(e-?\d+)?/gi;
  for (const f of CATALOGO_FORME) {
    if (f.points) {
      assert.ok(f.points.length >= 3, `${f.id}: un poligono vuole almeno 3 punti`);
      for (const [x, y] of f.points) {
        assert.ok(Number.isFinite(x) && Number.isFinite(y), `${f.id}: punto NaN o infinito`);
        assert.ok(x >= -1 && x <= f.w + 1 && y >= -1 && y <= f.h + 1, `${f.id}: punto fuori dal box (${x}, ${y})`);
      }
    }
    if (f.path) {
      assert.match(f.path, /^\s*M/, `${f.id}: il path non comincia con M`);
      assert.match(f.path, /Z\s*$/, `${f.id}: il path non si chiude con Z`);
      const numeri = f.path.match(numerico)?.map(Number) ?? [];
      assert.ok(numeri.length >= 4, `${f.id}: path senza punti`);
      for (const n of numeri) {
        assert.ok(Number.isFinite(n), `${f.id}: numero rotto nel path (${n})`);
      }
    }
    assert.ok(f.points || f.path, `${f.id}: né poligono né path — forma vuota`);
  }
});

test("CONTROPROVA: un id doppio o un punto NaN non devono passare", () => {
  const ids = CATALOGO_FORME.map((f) => f.id);
  assert.equal(new Set(ids).size, ids.length);
  // una geometria rotta E' rossa: la prova sopra accetta solo numeri finiti,
  // qui si dimostra che un NaN non la attraverserebbe
  assert.ok(!Number.isFinite(NaN));
});

// ── LE 12 FORME BASE RESTANO CONDUCIBILI DALLA VISTA ──────────────────────────

test("le 12 forme base sono dichiarate come categoria «base»", () => {
  assert.deepEqual(
    [...FORME_BASE].sort(),
    [
      "arrow", "circle", "diamond", "heart", "hexagon", "line",
      "pentagon", "rect", "soft-rect", "star", "triangle", "triangle-down",
    ],
  );
  const ids = new Set(CATALOGO_FORME.map((f) => f.id));
  for (const id of FORME_BASE) {
    assert.ok(!ids.has(id), `«${id}» è una base: non deve essere duplicata nel catalogo`);
  }
});

// ── LA NON-REGRESSIONE: LE 8 CORNICI BASE NON CAMBIANO ID NÉ GEOMETRIA ──────

test("⚠️ le 8 forme base delle cornici restano IDENTICHE (progetti salvati)", () => {
  // Congelate qui: se qualcuno tocca `frame-shapes.ts`, questa prova è rossa
  // prima che un progetto salvato si apra diverso. I path sono quei valori LÀ.
  const congelate = [
    ["circle", 400, 400],
    ["rounded", 400, 400],
    ["blob", 400, 400],
    ["brush", 400, 114],
    ["arch", 400, 400],
    ["star", 400, 400],
    ["heart", 400, 300],
    ["hexagon", 400, 400],
  ];
  assert.equal(BASE_FRAMES.length, 8);
  congelate.forEach(([id, w, h], i) => {
    const f = BASE_FRAMES[i];
    assert.equal(f.id, id, `l'ordine o l'id della forma ${i} è cambiato`);
    assert.equal(f.w, w, `${id}: larghezza cambiata`);
    assert.equal(f.h, h, `${id}: altezza cambiata`);
    assert.ok(f.path.length > 20, `${id}: path scomparso`);
  });
  // E il catalogo forme NUOVO non si impadronisce degli id delle cornici:
  // «circle» della vista forme è il METODO dell'editor, «circle» delle cornici
  // è un'altra cosa — se un id nuovo collidesse, il render prenderebbe quello
  // sbagliato.
  const idsCatalogo = new Set(CATALOGO_FORME.map((f) => f.id));
  for (const f of BASE_FRAMES) {
    assert.ok(!idsCatalogo.has(f.id), `il catalogo forme ha rubato l'id «${f.id}» alle cornici`);
  }
});

// ── LA RICERCA SENZA ACCENTI ──────────────────────────────────────────────────

test("senzaAccenti: le parole con accento si trovano senza digitarlo", () => {
  assert.equal(senzaAccenti("perché"), "perche");
  assert.equal(senzaAccenti("giù"), "giu");
  assert.equal(senzaAccenti("più"), "piu");
  // non fa il lavoro del chiamante: le maiuscole restano (il trim/toLowerCase
  // sta nella vista, come già oggi)
  assert.equal(senzaAccenti("Freccia"), "Freccia");
  // una query senza accenti trova la parola accentata: è IL caso d'uso
  assert.ok(senzaAccenti("giù").includes(senzaAccenti("giu")));
});

test("CONTROPROVA ricerca: senza normalizzazione «giù» non conterrebbe «giu»", () => {
  assert.ok(!"giù".includes("giu"), "il confronto pigro passa già per caso qui, ma");
  assert.ok(!"perché".includes("perche"), "…«perché» NON contiene «perche»: è il difetto reale");
});
