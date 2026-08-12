// ─────────────────────────────────────────────────────────────────────────────
// QUANTE LINGUE CI SONO, CHIESTO ALLA FONTE (12/8).
//
// Tre prove — `test-langs`, `test-langdrop`, `test-sidebar` — inchiodavano
// **32** a mano. Il 12/8 sono entrate arabo, cinese, giapponese e coreano e
// sono diventate rosse tutte e tre insieme: non per un difetto del prodotto,
// ma perche' lo stesso numero era scritto in quattro posti e tre non lo
// sapevano. E' lo stesso difetto che `ed3ac909` aveva gia' corretto nel
// cancello della roadmap.
//
// Qui il numero si **legge** da `src/lib/i18n/lingue.ts`, che e' la fonte anche
// per il server. La prossima lingua non fara' rosso nessuno.
//
// ⚠️ Si LEGGE invece di importare, e non e' pigrizia: le prove girano con
// `node` puro (`e2e/run.mjs` fa `spawn(process.execPath, [file])`, senza tsx),
// quindi un `import` di TypeScript morirebbe all'avvio. E' lo stesso mestiere
// che fa gia' `scripts/check-roadmap-consistency.mjs`.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync } from "node:fs";

const SORGENTE = new URL("../src/lib/i18n/lingue.ts", import.meta.url);

const leggiCodici = () => {
  const testo = readFileSync(SORGENTE, "utf8");
  const dopo = testo.split("export const CODICI_LINGUA = [")[1];
  if (!dopo) {
    throw new Error(
      "e2e/lingue.mjs: `CODICI_LINGUA` non e' piu' in src/lib/i18n/lingue.ts — " +
        "aggiorna la lettura, non il numero nelle prove.",
    );
  }
  const codici = [...dopo.split("]")[0].matchAll(/"([a-z-]{2,5})"/g)].map((m) => m[1]);
  // ⚠️ CONTROLLO POSITIVO. Se la forma del file cambia e la lettura torna
  // vuota, una prova che confronta la tendina con una lista vuota diventa
  // VERDE con zero lingue a schermo: il rosso peggiore, quello che non si vede.
  // Meglio fermarsi qui, dicendo perche'.
  if (codici.length < 10) {
    throw new Error(
      `e2e/lingue.mjs: letti solo ${codici.length} codici da src/lib/i18n/lingue.ts — ` +
        "la forma dell'elenco e' cambiata e la lettura non regge piu'.",
    );
  }
  return codici;
};

/** I codici delle lingue dell'interfaccia, letti dalla fonte. */
export const CODICI_LINGUA = leggiCodici();

/** Quante sono, oggi. */
export const NUMERO_LINGUE = CODICI_LINGUA.length;
