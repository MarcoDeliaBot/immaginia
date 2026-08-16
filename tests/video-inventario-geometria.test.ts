import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readFileSync } from "node:fs";

// ─────────────────────────────────────────────────────────────────────────────
// INVENTARIO — SUPPLEMENTARE, E VA DETTO SUBITO.
//
// ⚠️ QUESTO FILE NON SOSTITUISCE NESSUNA PROVA DI COMPORTAMENTO. Le due regole
// vere le misurano funzioni pure:
//   · `tests/video-autore-inquadratura.test.ts` prova che ridimensionare un
//     keyframe non passa, e che il riquadro si calcola dalla sorgente;
//   · `tests/video-avvisi.test.ts` prova quale frase esce per quale guasto.
// Qui si sorveglia soltanto che la PAGINA non si ricostruisca per conto suo
// quello che quelle funzioni fanno — cioe' la ricaduta, non la regola. Un
// controllo che cerca testo non sa distinguere il codice dalla prosa che lo
// descrive: e' il difetto pagato sette volte in questo progetto, ed e' la
// ragione per cui questo file resta un supplemento.
//
// Ogni regola porta il suo CONTROLLO POSITIVO: si prova su un frammento finto
// che DEVE far scattare la rete. «Zero segnalazioni» vale solo se la sonda sa
// segnalare.
// ─────────────────────────────────────────────────────────────────────────────

const PAGINA = "src/app/video/page.tsx";
const sorgente = readFileSync(PAGINA, "utf8");

/** Toglie commenti di riga e di blocco: la prosa non e' codice. */
const soloCodice = (s: string) =>
  s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const codice = soloCodice(sorgente);

describe("inventario · nessuna seconda memoria della geometria", () => {
  // Un `useRef` che conserva un riquadro e' esattamente il difetto tolto il
  // 15/8: la geometria del fotogramma dipende dalla clip SELEZIONATA, e un
  // riferimento scritto dal ciclo di disegno resta indietro appena la clip
  // selezionata non viene disegnata.
  const RETE = /const\s+\w*(riquadro|geometr|boxFrame|frameBox)\w*\s*=\s*useRef/i;

  it("la pagina non tiene un riquadro in un riferimento", () => {
    const righe = codice.split("\n").filter((r) => RETE.test(r));
    assert.deepEqual(righe, [], `memoria di geometria trovata:\n${righe.join("\n")}`);
  });

  it("controllo positivo: la rete vede un riferimento piantato apposta", () => {
    assert.ok(
      RETE.test("  const riquadroRef = useRef<{ x: number } | null>(null);"),
      "LA SONDA E' ROTTA: non riconosce il caso che deve prendere",
    );
    assert.ok(!RETE.test("  const clipsRef = useRef<Clip[]>([]);"), "la rete prende troppo");
  });

  it("il riquadro si chiede alla funzione pura", () => {
    assert.ok(
      codice.includes("riquadroFotogramma("),
      "la pagina non chiama `riquadroFotogramma`: se lo ricalcola da sola?",
    );
  });
});

describe("inventario · la scrittura sui keyframe passa da un posto solo", () => {
  it("la pagina non compone keyframe a mano", () => {
    // Prima la pagina costruiva l'elenco dei keyframe inline, e li' dentro
    // nessuno impediva di scrivere una misura diversa.
    const sospette = codice
      .split("\n")
      .filter((r) => /keyframes:\s*ordinaKeyframe\(\[/.test(r));
    assert.deepEqual(sospette, [], `composizione a mano:\n${sospette.join("\n")}`);
  });

  it("e usa il confine di scrittura", () => {
    assert.ok(codice.includes("spostaKeyframe("), "la pagina non passa da `spostaKeyframe`");
  });

  it("controllo positivo: la rete vede una composizione a mano piantata apposta", () => {
    const finto = soloCodice(
      "    updateClip(sel.id, { keyframes: ordinaKeyframe([...senza, nuovo]) });",
    );
    assert.ok(
      /keyframes:\s*ordinaKeyframe\(\[/.test(finto),
      "LA SONDA E' ROTTA: non riconosce la composizione a mano",
    );
  });

  it("controllo positivo: i commenti non contano come codice", () => {
    // La trappola gia' pagata sette volte: una riga di commento che NOMINA la
    // cosa vietata non e' la cosa vietata.
    const commentato = soloCodice("  // keyframes: ordinaKeyframe([...]) — come si faceva prima");
    assert.ok(
      !/keyframes:\s*ordinaKeyframe\(\[/.test(commentato),
      "LA SONDA E' ROTTA: accusa un commento",
    );
  });
});

describe("inventario · la frase sbagliata non torna", () => {
  it("la pagina non nomina piu' la frase delle transizioni per conto suo", () => {
    // La scelta del messaggio la fa `avvisi.ts`, e la misura
    // `tests/video-avvisi.test.ts`. Qui si guarda solo che la pagina non
    // ricominci a scegliere da sola.
    const righe = codice
      .split("\n")
      .filter((r) => r.includes("video.transJoinFailed"));
    assert.deepEqual(righe, [], `la pagina sceglie ancora la frase:\n${righe.join("\n")}`);
  });

  it("e stampa quello che gli avvisi decidono", () => {
    assert.ok(codice.includes("avvisiEsportazione("), "la pagina non usa `avvisiEsportazione`");
  });
});
