// FIGLIO FINTO (156): stampa la firma della morte per memoria ed esce 134 —
// come vuole l'esperimento (b) della lettera. Lo lancia prove-unita via
// IMMAGINIA_PROVE_CARTELLA da tests/cancelli-figlio-156.test.ts.
import test from "node:test";

test("il figlio che muore di memoria", () => {
  console.error(
    "FATAL ERROR: Reached heap limit - Allocation failed - JavaScript heap out of memory",
  );
  process.exit(134);
});
