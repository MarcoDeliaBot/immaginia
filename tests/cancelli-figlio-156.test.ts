import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// CANCELLI-FIGLIO (156): il cancello vero, lanciato con un figlio finto che
// muore nei tre modi della lettera — (a) SIGKILL, (b) firma OOM + 134,
// (c) il riepilogo che mente — più il controllo positivo (una prova verde → 0).
//
// Il cancello è `scripts/prove-unita.mjs` GENUINO: si punta la sua variabile
// `IMMAGINIA_PROVE_CARTELLA` alle cartelle dei figli finti (la lettura non è
// ricorsiva, quindi questi figli non finiscono mai nella suite vera). L'uscita
// attesa è ≠ 0 in tutti e tre i modi di morte: un «verde» con un figlio morto
// è il falso verde peggiore (residuo 126).
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));
const RADICE = join(QUI, "..");
const CANCELLO = join(RADICE, "scripts", "prove-unita.mjs");

const corsa = (cartella: string) =>
  spawnSync(process.execPath, [CANCELLO], {
    env: { ...process.env, IMMAGINIA_PROVE_CARTELLA: join("tests", "figli-finti-156", cartella) },
    encoding: "utf8",
  });

describe("cancelli-figlio (156): prove-unita non dice verde con un figlio morto", () => {
  test("(a) il figlio che si toglie di mezzo con SIGKILL → il cancello non esce 0", () => {
    const r = corsa("a-sigkill");
    assert.notEqual(r.status, 0, `il cancello esce ${r.status} con un figlio SIGKILLATO`);
  });

  test("(b) il figlio che muore di memoria (firma OOM + 134) → il cancello non esce 0", () => {
    const r = corsa("b-oom");
    assert.notEqual(r.status, 0, `il cancello esce ${r.status} con un figlio OOM`);
  });

  test("(c) il riepilogo che mente (# fail 0 con una prova rossa) → il cancello non esce 0", () => {
    const r = corsa("c-menzogne");
    assert.notEqual(r.status, 0, "il cancello crede al riepilogo mentitore");
  });

  test("controllo positivo: la prova verde fa uscire il cancello 0", () => {
    const r = corsa("ok");
    assert.equal(r.status, 0, `il cancello deve uscire 0 su una prova verde: ${r.status}`);
  });
});
