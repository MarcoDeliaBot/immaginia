import assert from "node:assert/strict";
import test from "node:test";

import {
  cifreDi,
  correzioneValida,
  piattaContenuti,
  rimuoviDalRegistro,
  segnapostoDi,
  sostituisciValoreBlocco,
} from "@/lib/server/rilettura-roadmap";
import {
  BOZZE_NON_VERIFICATE,
  CONTENUTI,
  LINGUE_TRADOTTE,
} from "@/app/(marketing)/roadmap/contenuti";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 186 — IL MOTORE DELLA RILETTURA, SENZA FINTEDIE (incarico 14).
// Funzioni pure: niente database, niente file. Le prove dei DIRITTI e del
// ciclo completo su file vero stanno in
// `tests/rilettura-roadmap-diritti-186.mock-test.ts`.
// ─────────────────────────────────────────────────────────────────────────────

test("la premessa della voce 186 misurata: 36 lingue, 34 bozze, en e it fuori", () => {
  assert.equal(LINGUE_TRADOTTE.length, 36, `le lingue con contenuti sono ${LINGUE_TRADOTTE.length}`);
  assert.equal(BOZZE_NON_VERIFICATE.length, 34, `le bozze dichiarate sono ${BOZZE_NON_VERIFICATE.length}`);
  assert.ok(!BOZZE_NON_VERIFICATE.includes("en"), "l'inglese è la base: non è una bozza");
  assert.ok(!BOZZE_NON_VERIFICATE.includes("it"), "l'italiano è scritto a mano: non è una bozza");
  assert.ok(CONTENUTI.es, "il blocco di prova es: c'è");
});

test("il piattamento: una riga per frase, chiavi puntate", () => {
  const righe = piattaContenuti(CONTENUTI.en);
  const chiavi = new Set(righe.map((r) => r.chiave));
  assert.ok(chiavi.has("metaTitle"), "le stringhe piatte restano chiavi piatte");
  assert.ok(chiavi.has("disponibile.0"), "gli elementi delle liste diventano righe loro");
  assert.ok(chiavi.has("prossimi.0.title") && chiavi.has("prossimi.0.text"), "le voci «prossimi» si spaccano in title e text");
  // il conteggio combacia con la somma vera dei pezzi
  const en = CONTENUTI.en;
  const attese = Object.entries(en).filter(([, v]) => typeof v === "string").length
    + en.disponibile.length + en.inCorso.length + en.prossimi.length * 2;
  assert.equal(righe.length, attese, `il conteggio combacia (${righe.length} righe)`);
  // la stessa lingua ha lo stesso numero di righe in ogni lingua: se es ne
  // ha una diversa, la chiave mancante sarebbe invisibile alla rilettura
  assert.equal(new Set(piattaContenuti(CONTENUTI.es).map((r) => r.chiave)).size, chiavi.size, "es ha le stesse chiavi di en");
});

test("i segnaposto protetti: persi o aggiunti sono un rifiuto", () => {
  assert.deepEqual(segnapostoDi("Pagina {n} di {tot}"), ["{n}", "{tot}"]);
  const base = { riferimentoIt: "Pagina {n} di {tot}", riferimentoEn: "Page {n} of {tot}", attuale: "Seite {n} von {tot}" };
  assert.equal(correzioneValida({ ...base, candidato: "Seite {n} von {tot}" }).ok, true, "identico passa");
  assert.equal(correzioneValida({ ...base, candidato: "Seite {n}" }).ok, false, "perdere {tot} è un rifiuto");
  assert.deepEqual(correzioneValida({ ...base, candidato: "Seite {n}" }), { ok: false, motivo: "segnaposto-perso", dettaglio: "{tot}" });
  assert.deepEqual(correzioneValida({ ...base, candidato: "Seite {n} von {tot} ({extra})" }), { ok: false, motivo: "segnaposto-aggiunto", dettaglio: "{extra}" });
});

test("i numeri protetti: una rilettura cambia le parole, non la data", () => {
  assert.deepEqual(cifreDi("Aggiornata il 15 settembre 2026, v1.5"), ["15", "2026", "1.5"]);
  const base = {
    riferimentoIt: "Aggiornata il 15 settembre 2026",
    riferimentoEn: "Updated on 15 September 2026",
    attuale: "Actualizada el 1 de septiembre de 2026",
  };
  assert.equal(correzioneValida({ ...base, candidato: "Actualizada el 1 de septiembre de 2026, con más detalle" }).ok, true, "le parole nuove non toccano il rifiuto");
  assert.deepEqual(
    correzioneValida({ ...base, candidato: "Actualizada el 1 de septiembre" }),
    { ok: false, motivo: "cifra-persa", dettaglio: "2026" },
    "buttar via l'anno è un rifiuto, non un refuso",
  );
});

const FILE_SINTETICO = `export type ContenutiRoadmap = { metaTitle: string; disponibile: string[]; prossimi: { title: string; text: string }[]; };

const en: ContenutiRoadmap = {
  metaTitle: "Public roadmap · Immaginia",
  disponibile: [
    "First delivered thing",
    "Second delivered thing",
  ],
  prossimi: [
    {
      title: "Next big thing",
      text: "The next big thing is coming.",
    },
  ],
};

// il blocco di es è nello STESSO formato del generatore (comando applica):
// chiavi quotate e voci con title/text non quotate, riga per riga
const es: ContenutiRoadmap = {
  "metaTitle": "Hoja de ruta pública · Immaginia",
  "disponibile": [
    "Primera cosa entregada",
    "Segunda cosa entregada",
  ],
  "prossimi": [
    {
      title: "La gran cosa",
      text: "La gran cosa llega.",
    },
  ],
};

/** Le lingue che hanno un testo scritto a mano. Tutte le altre appoggiano \`en\`. */
export const CONTENUTI: Record<string, ContenutiRoadmap> = { en, es };

export const BOZZE_NON_VERIFICATE: readonly string[] = ["es","fr","de"];
`;

test("la regola del registro: la riscrittura toglie SOLO il locale dato", () => {
  const dopo = rimuoviDalRegistro("es", FILE_SINTETICO);
  assert.ok(dopo !== null, "la riscrittura entra");
  assert.ok(dopo?.includes('["fr","de"]'), "es esce, fr e de restano");
  assert.ok(dopo?.includes("Hoja de ruta"), "il resto del file passa identico");
  assert.equal(rimuoviDalRegistro("it", dopo), null, "togliere un locale che non c'è è un no: niente doppie strade");
});

test("la correzione sul posto: un solo valore cambia, il resto è byte per byte", () => {
  // stringa piatta
  const scalare = sostituisciValoreBlocco("es", "metaTitle", "Hoja de ruta · Immaginia", FILE_SINTETICO);
  assert.ok(scalare?.includes(`"metaTitle": "Hoja de ruta · Immaginia"`), "il valore nuovo c'è");
  assert.ok(scalare?.includes("Public roadmap · Immaginia"), "il blocco di en non si tocca");
  assert.ok(scalare?.includes("Primera cosa entregada"), "il resto del blocco es resta");

  // elemento di lista
  const lista = sostituisciValoreBlocco("es", "disponibile.1", "Seconda cosa, riletta", FILE_SINTETICO);
  assert.ok(lista?.includes("Seconda cosa, riletta"), "l'elemento giusto cambia");
  assert.ok(lista?.includes("Primera cosa entregada"), "il vicino non si tocca");
  assert.ok(lista?.includes("Second delivered thing"), "la lista di en resta");

  // voce di prossimi
  const voce = sostituisciValoreBlocco("es", "prossimi.0.title", "La gran cosa rilegge", FILE_SINTETICO);
  assert.ok(voce?.includes(`title: "La gran cosa rilegge"`), "il titolo della voce cambia");
  assert.ok(voce?.includes("La gran cosa llega."), "il testo della stessa voce resta");
  assert.ok(voce?.includes("Next big thing"), "la voce di en resta");

  // chiavi che non esistono non scrivono niente
  assert.equal(sostituisciValoreBlocco("es", "chiaveInventata", "x", FILE_SINTETICO), null, "chiave sconosciuta: niente scrittura");
  assert.equal(sostituisciValoreBlocco("fr", "metaTitle", "x", FILE_SINTETICO), null, "blocco assente: niente scrittura");
  assert.equal(sostituisciValoreBlocco("es", "disponibile.9", "x", FILE_SINTETICO), null, "indice fuori: niente scrittura");
  assert.equal(sostituisciValoreBlocco("es", "prossimi.5.title", "x", FILE_SINTETICO), null, "voce fuori: niente scrittura");

  // il file corretto è ancora riconoscibile dalla riscrittura del registro
  const corretto = sostituisciValoreBlocco("es", "metaTitle", "H · I", FILE_SINTETICO);
  assert.ok(corretto !== null && rimuoviDalRegistro("es", corretto) !== null, "le due riscritture convivono");
});
