import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  activeFilterCount,
  clearFilters,
  describeFilters,
  EMPTY_FILTERS,
  hasActiveFilters,
  isSortMode,
  removeFilter,
  SORT_LABEL_KEY,
  type FilterState,
} from "../src/features/dashboard/dashboard-filters";

const con = (parziale: Partial<FilterState>): FilterState => ({ ...EMPTY_FILTERS, ...parziale });
const nomeCartella = (id: string) => (id === "f1" ? "Clienti" : undefined);

describe("quanti filtri stanno nascondendo qualcosa", () => {
  it("nessuno all'inizio", () => {
    assert.equal(activeFilterCount(EMPTY_FILTERS), 0);
    assert.equal(hasActiveFilters(EMPTY_FILTERS), false);
  });

  it("ognuno conta uno", () => {
    assert.equal(activeFilterCount(con({ kind: "A4" })), 1);
    assert.equal(activeFilterCount(con({ starred: true })), 1);
    assert.equal(activeFilterCount(con({ folder: "f1" })), 1);
    assert.equal(activeFilterCount(con({ search: "volantino" })), 1);
  });

  it("si sommano", () => {
    assert.equal(activeFilterCount(con({ kind: "A4", starred: true, folder: "f1" })), 3);
  });

  it("una ricerca di soli spazi non conta", () => {
    // Direbbe «1 filtro attivo» a chi non ha filtrato niente, e un contatore
    // che dice sempre uno smette di significare qualcosa.
    assert.equal(activeFilterCount(con({ search: "   " })), 0);
  });
});

describe("azzerare i filtri", () => {
  it("li toglie tutti", () => {
    assert.equal(activeFilterCount(clearFilters()), 0);
  });

  it("NON riporta alla scheda dei progetti attivi", () => {
    // Chi preme «togli i filtri» mentre guarda l'archivio vuole vedere tutto
    // l'archivio, non essere riportato altrove. La scheda non e' un filtro e
    // infatti non compare in questo stato.
    assert.ok(!("tab" in clearFilters()));
  });
});

describe("dire QUALI filtri, non solo quanti", () => {
  it("elenca i filtri attivi col loro valore", () => {
    // «2 filtri attivi» dice quanti. Quando non trovi un file ti serve quali.
    const d = describeFilters(con({ kind: "A4", starred: true }), nomeCartella);
    assert.deepEqual(d, [
      { id: "kind", value: "A4" },
      { id: "starred", value: "" },
    ]);
  });

  it("la cartella si mostra col nome, non con l'identificatore", () => {
    const d = describeFilters(con({ folder: "f1" }), nomeCartella);
    assert.equal(d[0].value, "Clienti");
  });

  it("una cartella sparita non manda in errore l'elenco", () => {
    const d = describeFilters(con({ folder: "sparita" }), nomeCartella);
    assert.equal(d.length, 1);
    assert.equal(d[0].value, "");
  });

  it("senza filtri l'elenco e' vuoto", () => {
    assert.deepEqual(describeFilters(EMPTY_FILTERS, nomeCartella), []);
  });
});

describe("togliere un filtro solo", () => {
  it("lascia gli altri dove sono", () => {
    // Togliere tutto quando se ne voleva togliere uno costringe a rifare da capo.
    const pieno = con({ kind: "A4", starred: true, folder: "f1", search: "x" });
    const dopo = removeFilter(pieno, "starred");
    assert.equal(dopo.starred, false);
    assert.equal(dopo.kind, "A4");
    assert.equal(dopo.folder, "f1");
    assert.equal(dopo.search, "x");
  });

  it("funziona per tutti e quattro", () => {
    const pieno = con({ kind: "A4", starred: true, folder: "f1", search: "x" });
    let stato = pieno;
    for (const id of ["kind", "starred", "folder", "search"] as const) {
      stato = removeFilter(stato, id);
    }
    assert.equal(activeFilterCount(stato), 0);
  });

  it("non modifica lo stato ricevuto", () => {
    const pieno = con({ kind: "A4" });
    removeFilter(pieno, "kind");
    assert.equal(pieno.kind, "A4", "lo stato di partenza e' stato toccato");
  });
});

describe("l'ordinamento", () => {
  it("ogni criterio ha la sua etichetta", () => {
    for (const modo of ["recent", "oldest", "name"] as const) {
      assert.ok(SORT_LABEL_KEY[modo]?.startsWith("dash.sort."), modo);
    }
  });

  it("un valore arrivato da fuori si riconosce, o si scarta", () => {
    // Il criterio puo' arrivare dall'indirizzo o da uno stato salvato: se non e'
    // uno dei tre, l'elenco resterebbe ordinato in un modo che nessuno ha scelto.
    assert.equal(isSortMode("name"), true);
    assert.equal(isSortMode("a caso"), false);
    assert.equal(isSortMode(undefined), false);
    assert.equal(isSortMode(3), false);
  });
});
