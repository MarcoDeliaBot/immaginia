// ─────────────────────────────────────────────────────────────────────────────
// CHE COSA PUÒ ESSERE UNA MINIATURA (voce 193, 20/8).
//
// ⚠️ Metà di questa prova sono CONTROLLI POSITIVI: cose che devono essere
// RIFIUTATE. Senza quelli, una funzione che dice sempre «va bene» passerebbe
// tutta la prova — ed è esattamente il difetto che questa voce chiude, cioè un
// controllo che non controlla.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import test from "node:test";

import { miniaturaAccettabile, spiegaMiniatura, TETTO_BASE64 } from "@/lib/miniatura";

const JPEG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD=";
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==";
const WEBP = "data:image/webp;base64,UklGRhIAAABXRUJQVlA4TAYAAAAvAAAAAA==";

// ── QUELLO CHE DEVE PASSARE ────────────────────────────────────────────────
test("le tre foto vere passano", () => {
  for (const v of [JPEG, PNG, WEBP]) {
    assert.deepEqual(miniaturaAccettabile(v), { ok: true }, v.slice(0, 24));
  }
});

test("un percorso nostro passa: è la miniatura spostata su storage", () => {
  assert.deepEqual(miniaturaAccettabile("/api/files/thumbs/abc/def.jpg"), { ok: true });
  assert.deepEqual(miniaturaAccettabile("/templates/mega-sale.png"), { ok: true });
});

test("un https esterno passa", () => {
  assert.deepEqual(miniaturaAccettabile("https://esempio.it/a.png"), { ok: true });
});

// ── I CONTROLLI POSITIVI: quello che DEVE essere rifiutato ─────────────────
test("⚠️ un SVG viene RIFIUTATO — è il motivo per cui questo file esiste", () => {
  const svg = 'data:image/svg+xml,%3Csvg%20xmlns%3D%22http://www.w3.org/2000/svg%22%3E%3C/svg%3E';
  const esito = miniaturaAccettabile(svg);
  assert.equal(esito.ok, false);
  assert.equal(esito.ok === false && esito.motivo, "formato-non-ammesso");
});

test("⚠️ un SVG anche se in base64 viene RIFIUTATO", () => {
  const esito = miniaturaAccettabile("data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=");
  assert.equal(esito.ok, false);
});

test("⚠️ è ESATTAMENTE il formato delle 28 miniature rotte in produzione", () => {
  // Copiato dal file `src/data/templates-seed.json`, dove stanno le 23 che il
  // 20/8 rispondevano 422 sul sito vivo.
  const esito = miniaturaAccettabile("data:image/svg+xml,%3Csvg%20xmlns%3D%22h");
  assert.equal(esito.ok, false);
});

test("⚠️ un indirizzo senza schema (//altrove) viene RIFIUTATO", () => {
  const esito = miniaturaAccettabile("//sito-di-altri.it/a.png");
  assert.equal(esito.ok, false);
  assert.equal(esito.ok === false && esito.motivo, "indirizzo-non-ammesso");
});

test("⚠️ http in chiaro viene RIFIUTATO", () => {
  assert.equal(miniaturaAccettabile("http://esempio.it/a.png").ok, false);
});

test("⚠️ una stringa qualunque viene RIFIUTATA", () => {
  for (const v of ["ciao", "javascript:alert(1)", "data:text/html,<b>x</b>", ""]) {
    assert.equal(miniaturaAccettabile(v).ok, false, JSON.stringify(v));
  }
});

test("⚠️ vuoto, spazi, non-stringa: rifiutati e detti «vuota»", () => {
  for (const v of ["", "   ", null, undefined, 42, {}]) {
    const esito = miniaturaAccettabile(v);
    assert.equal(esito.ok, false);
  }
  const spazi = miniaturaAccettabile("   ");
  assert.equal(spazi.ok === false && spazi.motivo, "vuota");
});

test("⚠️ oltre il tetto viene RIFIUTATA, e il tetto è lo stesso di chi legge", () => {
  const enorme = "data:image/png;base64," + "A".repeat(TETTO_BASE64 + 1);
  const esito = miniaturaAccettabile(enorme);
  assert.equal(esito.ok, false);
  assert.equal(esito.ok === false && esito.motivo, "troppo-grande");
  // e appena sotto il tetto passa: un limite che rifiuta anche il caso buono
  // non è un limite, è un blocco.
  assert.equal(
    miniaturaAccettabile("data:image/png;base64," + "A".repeat(TETTO_BASE64)).ok,
    true,
  );
});

test("il formato giusto ma non in base64 si distingue dal formato sbagliato", () => {
  const esito = miniaturaAccettabile("data:image/png,%3Cnon-base64%3E");
  assert.equal(esito.ok, false);
  assert.equal(esito.ok === false && esito.motivo, "non-base64");
});

// ── E il messaggio deve dire qualcosa a una persona ────────────────────────
test("ogni motivo ha una spiegazione leggibile, e nomina il caso vero", () => {
  const motivi = [
    "vuota", "formato-non-ammesso", "non-base64", "troppo-grande", "indirizzo-non-ammesso",
  ] as const;
  for (const m of motivi) {
    const testo = spiegaMiniatura(m);
    assert.ok(testo && testo.length > 12, m);
  }
  assert.match(spiegaMiniatura("formato-non-ammesso"), /SVG/);
});
