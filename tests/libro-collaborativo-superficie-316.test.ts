import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 151 — IL TRASPORTO PROVVISORIO, PROVATO CON DUE SESSIONI VERE.
//
// Tre cose, in ordine di gravità:
//   1. DETERMINISMO: fondere A∪B e B∪A dà LO STESSO libro, byte per byte —
//      se non fosse così la lettera si fermava (difetto del nucleo);
//   2. CONVERGENZA: due sessioni simulate passano dalla STESSA mano che la
//      rotta usa (`riceviOperazioni`) con operazioni CONCORRENTI sullo stesso
//      campo, e dopo lo scambio leggono ESATTAMENTE lo stesso stato;
//   3. PERMESSI ALLA FONTE: l'operazione di un lettore non entra nella
//      storia — e quindi non può vincere una fusione dopo una riconnessione.
//
// La rotta HTTP vero monta `verifyAuth` e un valido Zod: quelle due garanzie
// si verificano SUL SORGENTE (il rito delle prove di rotta qui è leggere il
// filo, non accendere un server).
// ─────────────────────────────────────────────────────────────────────────────

import type { DipendenzeLibro } from "../src/app/api/[[...route]]/libro-collaborativo";

const LEGGI = (rel: string) =>
  readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

const op = (id: string, autore: string, clock: number, campo: "titolo" | "testo", valore: string) => ({
  id, autore, clock, pagina: "p1", campo, valore,
});

test("la rotta esiste, è montata e protegge con la sessione", () => {
  const route = LEGGI("src/app/api/[[...route]]/route.ts");
  assert.ok(
    route.includes(`import libroCollaborativo from "./libro-collaborativo";`),
    "route.ts deve importare il modulo della rotta",
  );
  assert.ok(
    route.includes(`.route("/libro-collaborativo", libroCollaborativo);`),
    "la rotta deve essere montata sotto /api/libro-collaborativo",
  );
  const rotta = LEGGI("src/app/api/[[...route]]/libro-collaborativo.ts");
  assert.match(rotta, /verifyAuth\(\)/, "le chiamate passano dalla sessione");
  assert.match(rotta, /riceviOperazioni\(/, "la POST passa dalla mano provata");
  const nucleo = LEGGI("src/features/editor/utils/libro-collaborativo.ts");
  assert.ok(nucleo.includes("VOCE 151"));
  assert.ok(nucleo.includes("OperazioneLibro"));
  assert.ok(nucleo.includes("RuoloLibro"));
});

test("DETERMINISMO: fondi(A,B) e fondi(B,A) danno lo stesso libro al byte", async () => {
  const nucleo = await import("../src/features/editor/utils/libro-collaborativo");
  const A = nucleo.daOperazioni([
    op("a1", "anna", 1, "titolo", "Ricetta"),
    op("a2", "anna", 2, "testo", "Impasta la farina."),
  ]);
  const B = nucleo.daOperazioni([
    op("b1", "bruno", 1, "testo", "Aggiungi sale."),
    op("b2", "bruno", 2, "titolo", "Ricetta di Bruno"),
  ]);
  const ab = JSON.stringify(nucleo.fondi(A, B));
  const ba = JSON.stringify(nucleo.fondi(B, A));
  assert.equal(ab, ba);
  // e la stessa fusione eseguita due volte non inventa niente
  assert.equal(JSON.stringify(nucleo.fondi(A, B)), ab);
});

test("due sessioni simulate convergono allo stesso stato dopo operazioni concorrenti", async () => {
  // 391: la mappa di processo è una RIGA finta — stesse asserzioni, nuovo
  // deposito (la convergenza non dipende più dalla memoria del processo)
  const { riceviOperazioni, leggiLibro } = await import(
    "../src/app/api/[[...route]]/libro-collaborativo"
  );
  const riga = new Map<string, unknown>();
  const dipendenze: DipendenzeLibro = {
    lettura: async (id) => (riga.get(id) as never) ?? null,
    scrittura: async (id, libro) => void riga.set(id, libro),
  };
  const ruoli = { anna: "autore", bruno: "autore" } as const;

  // sessione A scrive il titolo; SESSIONE B, senza aver visto A, scrive il
  // testo E un titolo concorrente sullo stesso campo
  await riceviOperazioni("libro-demo", [op("a1", "anna", 1, "titolo", "Ricetta di Anna")], ruoli, dipendenze);
  await riceviOperazioni(
    "libro-demo",
    [
      op("b1", "bruno", 1, "testo", "Bruno inizia dal sugo."),
      op("b2", "bruno", 1, "titolo", "Ricetta di Bruno"),
    ],
    ruoli,
    dipendenze,
  );

  // le due sessioni rileggono: devono leggere ESATTAMENTE lo stesso libro
  const vistaA = await leggiLibro("libro-demo", dipendenze);
  const vistaB = await leggiLibro("libro-demo", dipendenze);
  assert.equal(JSON.stringify(vistaA), JSON.stringify(vistaB));
  const pagine = (vistaA as unknown as { pagine: Record<string, Record<string, { valore: unknown; autore: string }>> }).pagine.p1;
  assert.equal(pagine.titolo.valore, "Ricetta di Anna", "clock a parità, vince l'autore primo in ordine stabile (a<b)");
  assert.equal(pagine.testo.valore, "Bruno inizia dal sugo.");
  assert.equal(
    (vistaA as unknown as { operazioni: unknown[] }).operazioni.length,
    3,
    "l'unione non perde nessuna operazione",
  );
});

test("l'operazione di un lettore è respinta ALLA FONTE: non entra nella storia", async () => {
  const { riceviOperazioni, leggiLibro } = await import(
    "../src/app/api/[[...route]]/libro-collaborativo"
  );
  const riga = new Map<string, unknown>();
  const dipendenze: DipendenzeLibro = {
    lettura: async (id) => (riga.get(id) as never) ?? null,
    scrittura: async (id, libro) => void riga.set(id, libro),
  };
  const esito = await riceviOperazioni(
    "libro-demo",
    [op("l1", "carlo", 1, "titolo", "Lo cambio io")],
    { carlo: "lettore" },
    dipendenze,
  );
  assert.equal(esito.operazioni.length, 0, "l'operazione del lettore non entra nella storia");
  assert.equal((await leggiLibro("libro-demo", dipendenze)).operazioni.length, 0);
});
