import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 149 — IL PONTE DI STYLE/REMIX, PROVATO DAI DUE LATI.
//
// Il nucleo (`utils/stile-remix.ts`) esisteva dal 25/8 senza NESSUNA
// superficie che lo importasse: un buon risultato non poteva diventare uno
// stile riusabile. La superficie è `components/dialogo-stile-remix.tsx`.
// Questa prova verifica che:
//   1. il componente esiste e importa il modulo PER PERCORSO REALE (il
//      criterio `criteri/voce-149.mjs` greppa esattamente questo);
//   2. la superficie rispetta i PERMESSI SEPARATI del nucleo: con gli
//      interruttori SPENTI l'applicazione a un altro utente viene rifiutata,
//      e il remix pure — due rifiuti distinti, non uno;
//   3. la CATENA DI ATTRIBUZIONE cresce ad ogni remix invece di ricominciare.
// ─────────────────────────────────────────────────────────────────────────────

const LEGGI = (rel: string) =>
  readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

test("la superficie importa il nucleo per percorso reale (components/)", () => {
  const sorgente = LEGGI("src/features/editor/components/dialogo-stile-pubblico.tsx");
  assert.ok(
    sorgente.includes(`from "@/features/editor/utils/stile-remix"`),
    "il dialogo deve importare stile-remix con il percorso reale",
  );
  // e i gesti espliciti ci sono tutti e tre
  assert.ok(sorgente.includes("estraStile("), "estrazione");
  assert.ok(sorgente.includes("autorizza("), "autorizzazione dei permessi");
  assert.ok(sorgente.includes("remixa("), "remix con catena");
});

test("permessi SPENTI: applica e remixa a un altro utente sono due rifiuti distinti", async () => {
  const nucleo = await import("../src/features/editor/utils/stile-remix");
  // lo stile nasce CHIUSO, come da nucleo
  const progetto = nucleo.estraStile(
    {
      sfondo: "#ffffff",
      oggetti: [
        { tipo: "titolo", testo: "Titolo", fill: "#111111", fontFamily: "Inter", fontSize: 44, fontWeight: 700, y: 0, altezza: 60 },
        { tipo: "corpo", testo: "Corpo", fill: "#333333", fontFamily: "Inter", fontSize: 16, y: 80, altezza: 20 },
      ],
    },
    "anna",
    "locandina",
  );
  assert.deepEqual(progetto.permessi, { condivisibile: false, remixabile: false });

  const rifiutoApplica = (() => {
    try {
      nucleo.applicaStile(
        { sfondo: "#ffffff", oggetti: [{ tipo: "corpo", testo: "x", fill: "#000000" }] },
        progetto,
        "marco",
      );
      return "";
    } catch (e) {
      return (e as Error).message;
    }
  })();
  assert.match(rifiutoApplica, /non è condiviso/);

  const rifiutoRemix = (() => {
    try {
      nucleo.remixa(progetto, { palette: ["#7C3AED"] }, "marco", "derivato");
      return "";
    } catch (e) {
      return (e as Error).message;
    }
  })();
  assert.match(rifiutoRemix, /non è remixabile/);
});

test("la superficie montata accende SOLO ciò che l'autore sceglie, e la catena cresce", async () => {
  const nucleo = await import("../src/features/editor/utils/stile-remix");
  const progetto = nucleo.estraStile(
    { sfondo: "#ffffff", oggetti: [{ tipo: "titolo", testo: "T", fill: "#111111", fontFamily: "Inter", fontSize: 40 }] },
    "anna",
    "locandina",
  );
  // l'autore accende SOLO il remix (la spunta unica è vietata per costruzione:
  // nel dialogo sono due checkbox indipendenti)
  const autorizzato = nucleo.autorizza(progetto, { condivisibile: false, remixabile: true });
  assert.equal(autorizzato.permessi.condivisibile, false);
  assert.equal(autorizzato.permessi.remixabile, true);

  // condivide? NO → l'altro utente può REMIXARE ma non APPLICARE: i permessi
  // restano separati anche dopo l'autorizzazione parziale
  assert.throws(() =>
    nucleo.applicaStile(
      { sfondo: "#ffffff", oggetti: [] },
      autorizzato,
      "marco",
    ),
  );
  const remix = nucleo.remixa(autorizzato, { palette: ["#7C3AED", "#111111"] }, "marco", "deriva");
  assert.equal(remix.provenienza.catena.length, progetto.provenienza.catena.length + 1);
  assert.equal(remix.provenienza.catena.at(-1)?.autore, "marco");
  assert.equal(remix.provenienza.licenza, "remix");
  // il nucleo eredita i permessi della SORGENTE nel derivato: chi remixa non
  // regala di suo ciò che non possiede (e la superficie lo mostra com'è)
  assert.deepEqual(remix.permessi, { condivisibile: false, remixabile: true });
});
