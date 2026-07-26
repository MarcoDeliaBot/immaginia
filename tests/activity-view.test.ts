import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  busiestDay,
  countByAction,
  groupActivityByDay,
  type ActivityRow,
} from "../src/lib/activity-view";

const row = (id: string, iso: string, action = "project.create"): ActivityRow => ({
  id,
  action,
  targetId: null,
  meta: null,
  createdAt: iso,
});

// Un istante fisso: i test non devono cambiare risultato col passare dei giorni.
const NOW = new Date(2026, 6, 26, 15, 0, 0); // 26 luglio 2026

describe("raggruppamento per giorno", () => {
  it("mette insieme le azioni dello stesso giorno", () => {
    const groups = groupActivityByDay(
      [
        row("a", new Date(2026, 6, 26, 9, 0).toISOString()),
        row("b", new Date(2026, 6, 26, 18, 0).toISOString()),
        row("c", new Date(2026, 6, 24, 10, 0).toISOString()),
      ],
      NOW,
    );
    assert.equal(groups.length, 2);
    assert.equal(groups[0].rows.length, 2);
  });

  it("riconosce oggi e ieri, il resto è una data", () => {
    const groups = groupActivityByDay(
      [
        row("a", new Date(2026, 6, 26, 9, 0).toISOString()),
        row("b", new Date(2026, 6, 25, 9, 0).toISOString()),
        row("c", new Date(2026, 6, 20, 9, 0).toISOString()),
      ],
      NOW,
    );
    assert.deepEqual(groups.map((g) => g.kind), ["today", "yesterday", "date"]);
  });

  it("il giorno più recente sta in cima", () => {
    const groups = groupActivityByDay(
      [
        row("vecchia", new Date(2026, 6, 1, 9, 0).toISOString()),
        row("nuova", new Date(2026, 6, 26, 9, 0).toISOString()),
      ],
      NOW,
    );
    assert.equal(groups[0].rows[0].id, "nuova");
  });

  it("dentro il giorno l'ultima azione sta per prima", () => {
    const groups = groupActivityByDay(
      [
        row("mattina", new Date(2026, 6, 26, 8, 0).toISOString()),
        row("sera", new Date(2026, 6, 26, 20, 0).toISOString()),
      ],
      NOW,
    );
    assert.deepEqual(groups[0].rows.map((r) => r.id), ["sera", "mattina"]);
  });

  it("una data illeggibile viene scartata, non messa sotto un giorno inventato", () => {
    const groups = groupActivityByDay(
      [row("rotta", "non-una-data"), row("buona", new Date(2026, 6, 26).toISOString())],
      NOW,
    );
    assert.equal(groups.length, 1);
    assert.equal(groups[0].rows[0].id, "buona");
  });

  it("il cambio di mese non confonde «ieri»", () => {
    const primoAgosto = new Date(2026, 7, 1, 12, 0);
    const groups = groupActivityByDay(
      [row("a", new Date(2026, 6, 31, 22, 0).toISOString())],
      primoAgosto,
    );
    assert.equal(groups[0].kind, "yesterday");
  });

  it("senza righe non inventa gruppi", () => {
    assert.deepEqual(groupActivityByDay([], NOW), []);
  });
});

describe("riepilogo", () => {
  it("conta per tipo, dal più frequente", () => {
    const counts = countByAction([
      row("a", "2026-07-26T09:00:00Z", "project.create"),
      row("b", "2026-07-26T09:00:00Z", "project.create"),
      row("c", "2026-07-26T09:00:00Z", "project.delete"),
    ]);
    assert.deepEqual(counts[0], { action: "project.create", count: 2 });
  });

  it("le esportazioni contano insieme, qualunque sia il formato", () => {
    const counts = countByAction([
      row("a", "2026-07-26T09:00:00Z", "export.png"),
      row("b", "2026-07-26T09:00:00Z", "export.pdf"),
      row("c", "2026-07-26T09:00:00Z", "export.svg"),
    ]);
    assert.deepEqual(counts, [{ action: "export", count: 3 }]);
  });

  it("trova il giorno più attivo", () => {
    const groups = groupActivityByDay(
      [
        row("a", new Date(2026, 6, 26, 9, 0).toISOString()),
        row("b", new Date(2026, 6, 26, 10, 0).toISOString()),
        row("c", new Date(2026, 6, 25, 9, 0).toISOString()),
      ],
      NOW,
    );
    assert.equal(busiestDay(groups)?.rows.length, 2);
  });

  it("se due giorni pareggiano non ne elegge uno a caso", () => {
    const groups = groupActivityByDay(
      [
        row("a", new Date(2026, 6, 26, 9, 0).toISOString()),
        row("b", new Date(2026, 6, 25, 9, 0).toISOString()),
      ],
      NOW,
    );
    assert.equal(busiestDay(groups), null);
  });

  it("senza attività non c'è nessun giorno più attivo", () => {
    assert.equal(busiestDay([]), null);
  });
});
