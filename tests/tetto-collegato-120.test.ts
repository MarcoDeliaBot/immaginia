import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { tettoGlobaleRaggiunto, type DipendenzeTetto } from "../src/lib/server/tetto-ai";

// ─────────────────────────────────────────────────────────────────────────────
// IL TETTO GLOBALE SI COLLEGA A QUALCOSA (voce 162, incarico 120)
//
// `eseguiConTetto` esisteva e non era chiamata da nessuno: il tetto si
// mostrava (Account, route.ts) ma non si applicava. Con fal.ai collegato,
// cento utenti dentro la loro quota sono comunque un conto: da oggi le
// operazioni care guardano ANCHE la decisione del tetto prima di chiamare
// il fornitore. Qui si prova la decisione PURA (`tettoGlobaleRaggiunto`,
// da dove le rotte la leggono) con le dipendenze finte — mai il database,
// mai fal.ai (regola 0.8).
//
// ── DOVE LEGGE IL TETTO (misura del 3/9) ──
// `statoTetto` legge il tetto da `limiti-piani` (la configurazione dell'Admin
// sopra `app-settings`, `effettivi[piano].aiMese`, con il listino come base)
// e il consumo da `consumo_ai`. Se la lettura fallisce: fail-open, il verso
// scritto in tetto-ai.ts — non cambiato. Un tetto ASSENTE non è zero: la base
// del listino vale sempre, quindi nessuno viene bloccato per un config mancante.
// ─────────────────────────────────────────────────────────────────────────────

const deps = (usate: number, tetto: number): DipendenzeTetto => ({
  pianoDi: async () => "pro",
  tettoDi: async () => tetto,
  usateDi: async () => usate,
  segna: async () => {},
});

describe("il tetto globale raggiunto (120)", () => {
  test("usate ≥ tetto → i numeri del rifiuto", async () => {
    assert.deepEqual(await tettoGlobaleRaggiunto("u1", deps(100, 100)), {
      usate: 100, tetto: 100, piano: "pro",
    });
    assert.deepEqual(await tettoGlobaleRaggiunto("u1", deps(101, 100)), {
      usate: 101, tetto: 100, piano: "pro",
    });
  });

  test("sotto tetto → null, si passa (comportamento di prima della cura)", async () => {
    assert.equal(await tettoGlobaleRaggiunto("u1", deps(99, 100)), null);
    // Tetto enorme: la somma di tutti resta lontana → nessuno viene fermato.
    assert.equal(await tettoGlobaleRaggiunto("u1", deps(500, 100_000)), null);
  });

  test("il conto non si può leggere → fail-open, null (il verso del file, non cambiato)", async () => {
    const rotte: DipendenzeTetto = {
      pianoDi: async () => { throw new Error("db giù"); },
      tettoDi: async () => 100,
      usateDi: async () => 0,
      segna: async () => {},
    };
    assert.equal(await tettoGlobaleRaggiunto("u1", rotte), null);
  });
});
