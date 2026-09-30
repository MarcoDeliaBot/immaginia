import assert from "node:assert/strict";
import test from "node:test";

import {
  fileFuoriCommit,
  verdettoGuardiaBuild,
} from "../scripts/check-build-vecchia.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 493 — LA GUARDIA DELLA BUILD VECCHIA, COME FUNZIONE PURA.
//
// Due modi per farsi un verde falso, entrambi qui inchiodati:
//   1. il manifest più vecchio dell'ultimo commit che tocca src/ o package.json;
//   2. un file di src/ modificato o nuovo, NON committato, più recente della
//      build — il buco visto dalla lettera 493: chi modifica il codice e
//      lancia il cancello prima di committare aveva ancora un verde falso.
// La funzione è PURA: prende i dati e torna il verdetto. Niente git, niente
// build, niente database.
// ─────────────────────────────────────────────────────────────────────────────

const BASE = {
  manifestMtime: new Date("2026-09-30T10:00:00Z"),
  ultimoCommitPeso: new Date("2026-09-30T09:00:00Z"),
  fuoriCommit: [],
};

test("493: build più recente del codice — la guardia tace", () => {
  assert.equal(verdettoGuardiaBuild(BASE), null);
});

test("493: manifest più vecchio dell'ultimo commit su src/ → FAIL build vecchia", () => {
  const verdetto = verdettoGuardiaBuild({
    ...BASE,
    ultimoCommitPeso: new Date("2026-09-30T11:00:00Z"),
  });
  assert.match(verdetto ?? "", /piu' vecchio dell'ultimo cambio a src/);
});

test("493: un file di src/ modificato o nuovo non committato, più recente della build → FAIL col nome", () => {
  const conFile = {
    ...BASE,
    fuoriCommit: [
      { file: "src/features/editor/utils/nuovo.ts", mtime: new Date("2026-09-30T12:00:00Z") },
    ],
  };
  const verdetto = verdettoGuardiaBuild(conFile);
  assert.match(verdetto ?? "", /1 file di src\/ o package.json cambiati dopo l'ultima build/);
  assert.match(verdetto ?? "", /nuovo\.ts/);
});

test("493: i file committati prima della build non contano", () => {
  const dati = {
    ...BASE,
    fuoriCommit: [
      { file: "src/vECCHIO.ts", mtime: new Date("2026-09-30T08:00:00Z") },
    ],
  };
  const verdetto = verdettoGuardiaBuild(dati);
  assert.equal(verdetto ?? null, null, "un file più vecchio della build non è drift");
});

test("493: la lista dei file fuori commit scarta i cancellati e pulisce le righe", () => {
  const finti = new Map([
    ["src/a.ts", new Date("2026-09-30T12:00:00Z")],
    ["src/b.ts", new Date("2026-09-30T12:00:00Z")],
    ["nuovo.ts", new Date("2026-09-30T12:00:00Z")],
  ]);
  const statSync = (percorso: string) => {
    const relativo = percorso.replace(/^\/radice\//, "");
    const quando = finti.get(relativo);
    if (!quando) throw new Error("cancellato");
    return { mtime: quando };
  };
  const fuori = fileFuoriCommit(
    [" M src/a.ts", "?? src/b.ts", "R  vecchio.ts -> nuovo.ts", " D src/cancellato.ts", "", "   "],
    "/radice",
    statSync,
    (a: string, b: string) => a + "/" + b.replace(/^\//, ""),
  );
  // " D cancellato": statSync lancia → scartato; le righe vuote: scartate
  assert.deepEqual(fuori.map((f) => f.file), ["src/a.ts", "src/b.ts", "nuovo.ts"]);
});
