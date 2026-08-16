// ─────────────────────────────────────────────────────────────────────────────
// CORREZIONE A (voce 131): la beta storica (#92), sul percorso AFFIDABILE, non
// si trasforma mai in un «false» che tradisce una coorte storica a beta chiusa.
//
// Prima `leggiBetaStorica` non esisteva: la lettura inline in `pianoDi`
// inghiottiva SEMPRE il proprio errore e tornava `false`, anche in modalita
// 'throw'. Queste prove inchiodano il patto per percorso.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  PianoNonDisponibileError,
  leggiBetaStorica,
} from "../src/lib/server/abbonamento";

describe("A — beta storica affidabile: errore = «ignoto», mai «false»", () => {
  it("percorso affidabile ('throw'): un errore NON diventa false, si propaga come indisponibilita", async () => {
    await assert.rejects(
      () => leggiBetaStorica(async () => { throw new Error("colonna assente / Neon giu"); }, "throw"),
      (e) => e instanceof PianoNonDisponibileError,
      "a beta chiusa un flag illeggibile deve restare «ignoto», non «non storica»",
    );
  });

  it("percorso best-effort ('fallback'): lo stesso errore resta best-effort -> false", async () => {
    const r = await leggiBetaStorica(async () => { throw new Error("db down"); }, "fallback");
    assert.equal(r, false);
  });

  it("quando la lettura risponde, il valore passa intatto in entrambi i percorsi", async () => {
    assert.equal(await leggiBetaStorica(async () => true, "throw"), true);
    assert.equal(await leggiBetaStorica(async () => true, "fallback"), true);
    assert.equal(await leggiBetaStorica(async () => false, "throw"), false);
    assert.equal(await leggiBetaStorica(async () => false, "fallback"), false);
  });
});
