import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readFileSync } from "node:fs";

import {
  accendiPermessiHub,
  PERMESSI_HUB_CHIUSI,
  type PermessiHub,
} from "@/features/hub/permessi-hub";
import {
  autorizza,
  estraStile,
  PERMESSI_CHIUSI,
} from "@/features/editor/utils/stile-remix";
import type { ProgettoLeggero } from "@/features/editor/utils/stile-remix";

// ─────────────────────────────────────────────────────────────────────────────
// I PERMESSI DELL'HUB — IL CONTRATTO (voce 269, tranche 1).
//
// La legge: nessuna risorsa dell'Hub nasce condivisibile. Il contratto è
// scritto UNA volta (`features/hub/permessi-hub.ts`) e i moduli lo ADOTTANO:
// questa prova fissa il contratto e la prima adozione (lo stile, voce 149),
// col vincolo della lettera — il comportamento non cambia e le prove dei
// lavori restano verdi senza una riga cambiata.
// ─────────────────────────────────────────────────────────────────────────────

const progetto: ProgettoLeggero = {
  sfondo: "#FFF5F7",
  oggetti: [
    { tipo: "titolo", testo: "Festa!", fontFamily: "Playfair", fontSize: 64, fontWeight: 700, fill: "#D9333F" },
  ],
};

describe("permessi-hub 269 — il contratto", () => {
  it("l'invariante: ogni risorsa dell'Hub NASCE chiusa", () => {
    assert.deepEqual(PERMESSI_HUB_CHIUSI, { condivisibile: false, remixabile: false });
  });

  it("il gesto esplicito accende campo per campo, mai di default", () => {
    const acceso = accendiPermessiHub({ remixabile: true });
    assert.deepEqual(acceso, { condivisibile: false, remixabile: true });
    // il contratto non è mutato dal gesto
    assert.deepEqual(PERMESSI_HUB_CHIUSI, { condivisibile: false, remixabile: false });
    // e una risorsa accesa non è mai «tutto aperto» per sbaglio
    const parziale: PermessiHub = accendiPermessiHub({});
    assert.deepEqual(parziale, { condivisibile: false, remixabile: false });
  });
});

describe("permessi-hub 269 — la prima adozione (stile, voce 149)", () => {
  it("PERMESSI_CHIUSI È la costante del contratto, non una copia", () => {
    assert.equal(PERMESSI_CHIUSI, PERMESSI_HUB_CHIUSI);
    assert.deepEqual(PERMESSI_CHIUSI, { condivisibile: false, remixabile: false });
  });

  it("uno stile estratto nasce esattamente coi permessi chiusi del contratto", () => {
    const stile = estraStile(progetto, "anna", "compleanno");
    assert.deepEqual(stile.permessi, { condivisibile: false, remixabile: false });
    // e il gesto esplicito dell'autore accende senza toccare il contratto
    const aperto = autorizza(stile, accendiPermessiHub({ remixabile: true }));
    assert.deepEqual(aperto.permessi, { condivisibile: false, remixabile: true });
    assert.deepEqual(PERMESSI_HUB_CHIUSI, { condivisibile: false, remixabile: false });
  });

  it("l'adozione è per delega, dichiarata nel sorgente (controprova strutturale)", () => {
    const sorgente = readFileSync(
      "src/features/editor/utils/stile-remix.ts",
      "utf8",
    );
    assert.match(
      sorgente,
      /PERMESSI_CHIUSI: PermessiStile = PERMESSI_HUB_CHIUSI/,
      "la costante deve delegare al contratto dell'Hub",
    );
    // e il contratto non ha dipendenze: è pura forma e legge
    const contratto = readFileSync("src/features/hub/permessi-hub.ts", "utf8");
    assert.doesNotMatch(contratto, /from\s+["']/, "il contratto non importa nulla");
  });
});
