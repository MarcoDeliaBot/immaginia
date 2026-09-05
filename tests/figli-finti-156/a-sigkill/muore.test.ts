// FIGLIO FINTO (156): si toglie di mezzo con SIGKILL — il cancello non deve
// uscire 0 con un figlio morto. ATTENZIONE: non si lancia mai da solo; lo lancia
// `scripts/prove-unita.mjs` via IMMAGINIA_PROVE_CARTELLA da
// tests/cancelli-figlio-156.test.ts.
import test from "node:test";

test("il figlio che muore di morte violenta", () => {
  process.kill(process.pid, "SIGKILL");
});
