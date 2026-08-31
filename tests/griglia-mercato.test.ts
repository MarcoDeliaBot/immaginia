import assert from "node:assert/strict";
import test from "node:test";

import {
  CATEGORIE_MERCATO,
  COMBINAZIONI,
  GRIGLIA_MERCATO,
  generaTemplate,
  mercatoDi,
  PALETTE_GRIGLIA,
} from "../src/lib/griglia-mercato";
import { FONT_PAIRINGS } from "../src/features/editor/utils/font-pairings";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 261 — LA GRIGLIA DELLE CATEGORIE DI MERCATO, COME CONTRATTO PURO.
//
// Il generatore è una FUNZIONE: stesso ingresso → stessa uscita, niente date,
// niente disco, niente estrazioni casuali. La curatela sta nella TABELLA delle
// combinazioni (scritta a mano, una riga per template): due generazioni danno
// lo stesso catalogo, e chi cura sa chi ha scelto che cosa.
//
// ⚠️ Le prove sono pensate per rompersi PRIMA dei difetti che conto: un id
// doppio, una categoria senza template, un punto NaN che l'editor apre come
// foglio rotto, uno slot foto senza etichetta — ognuno ha la sua riga.
// ─────────────────────────────────────────────────────────────────────────────

test("le categorie di mercato sono almeno 12, con id e nome", () => {
  assert.ok(CATEGORIE_MERCATO.length >= 12, `categorie: ${CATEGORIE_MERCATO.length}`);
  const ids = CATEGORIE_MERCATO.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length, "id categoria tutti diversi");
  for (const c of CATEGORIE_MERCATO) {
    assert.ok(c.id.length >= 3 && c.nome.length >= 4, `categoria mal formata: ${c.id}`);
  }
});

test("il catalogo ha almeno 60 template e OGNI categoria ne ha almeno 4", () => {
  assert.ok(GRIGLIA_MERCATO.length >= 60, `template: ${GRIGLIA_MERCATO.length} (vogliono ≥ 60)`);
  for (const c of CATEGORIE_MERCATO) {
    const quante = GRIGLIA_MERCATO.filter((t) => t.categoria === c.id).length;
    assert.ok(quante >= 4, `«${c.id}» ha ${quante} template (vogliono ≥ 4)`);
  }
});

test("le combinazioni dichiarate sono ESATTAMENTE il catalogo: la curatela è la tabella", () => {
  assert.equal(GRIGLIA_MERCATO.length, COMBINAZIONI.length);
  // stessa tabella, stesso ordine: il catalogo non è un estrattore casuale
  assert.deepEqual(
    GRIGLIA_MERCATO.map((t) => t.id),
    COMBINAZIONI.map((c) => generaTemplate(c).id),
  );
});

test("determinismo: due generazioni della stessa combinazione sono byte-identici", () => {
  for (const combinazione of COMBINAZIONI.slice(0, 12)) {
    const a = generaTemplate(combinazione);
    const b = generaTemplate(combinazione);
    assert.equal(a.json, b.json, `${a.id}: il json cambia tra due generazioni`);
    assert.deepEqual(a, b);
  }
});

test("id unici, miniatura dichiarata, formato ammesso", () => {
  const ids = GRIGLIA_MERCATO.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length, "id template tutti diversi");
  for (const t of GRIGLIA_MERCATO) {
    assert.match(t.id, /^mercato-[a-z]+-\d$/);
    assert.match(t.thumbnailUrl, new RegExp(`^/templates/griglia/${t.id}\\.jpg$`));
    assert.ok(t.width >= 400 && t.height >= 400, `${t.id}: formato minuscolo`);
    assert.equal(t.isPro, false, `${t.id}: i template di mercato nascono liberi`);
  }
});

test("ogni json è un fabric piatto valido: niente NaN, tutto dentro il foglio", () => {
  for (const t of GRIGLIA_MERCATO) {
    const doc = JSON.parse(t.json) as {
      version: string;
      objects: Array<Record<string, unknown>>;
    };
    assert.equal(doc.version, "5.3.0", `${t.id}: versione fabric`);
    assert.ok(doc.objects.length >= 4, `${t.id}: troppo povero (${doc.objects.length} oggetti)`);
    for (const o of doc.objects) {
      for (const chiave of ["left", "top", "width", "height"]) {
        const v = o[chiave];
        assert.ok(
          typeof v === "number" && Number.isFinite(v),
          `${t.id}: ${chiave} non è un numero finito`,
        );
      }
      const left = Number(o.left);
      const top = Number(o.top);
      const w = Number(o.width);
      const h = Number(o.height);
      // la tolleranza copre le cornici che sporgono di proposito di pochi px
      assert.ok(
        left >= -Math.round(t.width * 0.1) &&
          top >= -Math.round(t.height * 0.1) &&
          left + w <= t.width * 1.1 &&
          top + h <= t.height * 1.1,
        `${t.id}: un oggetto esce dal foglio (${left}, ${top}, ${w}×${h})`,
      );
      const testo = o.text as string | undefined;
      if (typeof testo === "string") {
        assert.ok(testo.trim().length > 0, `${t.id}: textbox vuota`);
      }
    }
  }
});

test("la coppia tipografica si CITA: ogni id citato esiste, il ripiego è dichiarato", () => {
  const idsReal = new Set(FONT_PAIRINGS.map((f) => f.id));
  for (const c of COMBINAZIONI) {
    assert.ok(
      idsReal.has(c.coppia),
      `«${c.coppia}» non è nel catalogo delle coppie: o è un refuso o serve il ripiego`,
    );
  }
  // CONTROPROVA del degrado: un id che sparisce NON rompe il generatore,
  // ricade sulla coppia di ripiego e lo dice
  const fantasma = { ...COMBINAZIONI[0], coppia: "coppia-che-non-esiste" };
  const t = generaTemplate(fantasma);
  const doc = JSON.parse(t.json) as { objects: Array<Record<string, unknown>> };
  const fontTitolo = doc.objects.find((o) => o.name === "titolo");
  const coppiaRipiego = FONT_PAIRINGS.find((f) => f.id === "modern");
  assert.equal(
    fontTitolo?.fontFamily,
    coppiaRipiego?.titleFont,
    "una coppia sparita deve ricadere sul ripiego dichiarato",
  );
});

test("le palette si CITANO: ogni template usa una palette dichiarata", () => {
  const ids = new Set(PALETTE_GRIGLIA.map((p) => p.id));
  for (const c of COMBINAZIONI) assert.ok(ids.has(c.palette), `palette «${c.palette}» inventata`);
  // e la stessa palette citata da due template resta UNA definizione: i colori
  // del fondo combaciano
  const citazioni = COMBINAZIONI.filter((c) => c.palette === PALETTE_GRIGLIA[0].id);
  assert.ok(citazioni.length >= 2, "serve almeno una palette condivisa da più template");
  const fondi = citazioni.map((c) => {
    const doc = JSON.parse(generaTemplate(c).json) as {
      objects: Array<Record<string, unknown>>;
    };
    return doc.objects.find((o) => o.name === "clip")?.fill;
  });
  assert.equal(new Set(fondi).size, 1, "la stessa palette ha dato fondi diversi");
});

test("gli slot foto sono etichettati e marcatori per la voce 258", () => {
  const conSlot = COMBINAZIONI.filter((c) => c.slot);
  assert.ok(conSlot.length >= 30, `template con slot foto: ${conSlot.length} (il catalogo di mercato li vuole)`);
  for (const c of conSlot) {
    const t = generaTemplate(c);
    const doc = JSON.parse(t.json) as { objects: Array<Record<string, unknown>> };
    const slot = doc.objects.find((o) => String(o.name).startsWith("slot-foto-"));
    assert.ok(slot, `${t.id}: lo slot dichiarato non è nel json`);
    assert.equal(
      slot?.name,
      `slot-foto-${c.slot}`,
      `${t.id}: il marcatore per la 258 deve essere «slot-foto-<ruolo>»`,
    );
    const etichetta = doc.objects.find((o) => o.name === "slot-etichetta");
    assert.match(
      String(etichetta?.text ?? ""),
      /^foto /,
      `${t.id}: il segnaposto dice il suo ruolo («foto …»), non è un rettangolo muto`,
    );
  }
});

test("CONTROPROVA: un id doppio o una categoria fuori elenco devono essere rossi", () => {
  const ids = GRIGLIA_MERCATO.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length, "doppione negli id");
  const valide = new Set(CATEGORIE_MERCATO.map((c) => c.id));
  for (const t of GRIGLIA_MERCATO) {
    assert.ok(valide.has(t.categoria), `${t.id}: categoria «${t.categoria}» fuori elenco`);
  }
});

test("la mappa mercatoDi copre ogni template e solo quelli", () => {
  assert.equal(mercatoDi.size, GRIGLIA_MERCATO.length);
  for (const t of GRIGLIA_MERCATO) {
    assert.equal(mercatoDi.get(t.id), t.categoria);
  }
});
