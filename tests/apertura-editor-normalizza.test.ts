import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 222 — L'APERTURA DELL'EDITOR RIDISEGNA I DERIVATI DEL TESTO.
//
// Il motivo dentro le lettere NON viaggia nel salvataggio (si salva il nome,
// `textTexture`, e si ridisegna all'apertura — scelta della voce 62). I tre
// percorsi di caricamento devono quindi rifare il disegno:
//   · cambio pagina  → carica-pagina.ts        (lo fa, provato qui sotto*)
//   · import JSON    → project-envelope.ts     (lo fa)
//   · APERTURA VERA  → use-load-state.ts       (NON lo faceva: voce 222)
//
// Il terzo e' il percorso che ogni progetto attraversa quando lo si riapre, ed
// era l'unico senza `normalizzaFormeTesto`: la trama restava un nome senza
// disegno — il pannello la segnava attiva e sullo schermo non c'era. Trovato
// da Marco il 25/8 collaudando la pubblicazione.
//
// (*) l'ordine di carica-pagina e' gia' provato in carica-callsite.test.ts:
// qui si chiude il buco sul percorso d'apertura, con lo stesso stile — si
// legge il SORGENTE VERO, cosi' se il fix viene tolto la prova diventa rossa.
// ─────────────────────────────────────────────────────────────────────────────

const leggiRaw = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
// Senza commenti: un nome citato in una spiegazione non deve falsare il contratto.
const senzaCommenti = (s: string) =>
  s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, "").replace(/([^:])\/\/.*$/gm, "$1");
const leggi = (f: string) => senzaCommenti(leggiRaw(f));

describe("use-load-state: l'apertura del progetto ridisegna i derivati del testo (voce 222)", () => {
  const src = leggi("src/features/editor/hooks/use-load-state.ts");

  it("il JSON iniziale passa da senzaTracciatiDelTesto PRIMA del caricamento", () => {
    // Un tracciato o un motivo serializzati entrerebbero come oggetti nudi:
    // e' la stessa pulizia che fanno gli altri due percorsi di caricamento.
    const iStrip = src.indexOf("senzaTracciatiDelTesto(");
    // la CHIAMATA vera, non il wrapper d'import differito in cima al file
    const iCarica = src.indexOf("caricaEProsegui(canvas");
    assert.ok(iStrip >= 0, "manca senzaTracciatiDelTesto nel percorso di apertura");
    assert.ok(iCarica >= 0, "manca il confine di caricamento");
    assert.ok(iStrip < iCarica, "la pulizia dei derivati precede il caricamento");
  });

  it("al successo: ensureWorkspace -> normalizzaFormeTesto -> fotografia della cronologia", () => {
    const iSucc = src.indexOf("suSuccesso:");
    assert.ok(iSucc >= 0, "manca il blocco suSuccesso");
    const s = src.slice(iSucc);
    const iEns = s.indexOf("ensureWorkspace(");
    const iForme = s.indexOf("normalizzaFormeTesto(");
    const iFoto = s.indexOf("canvasHistory.current");
    assert.ok(iEns >= 0, "manca ensureWorkspace nel successo");
    assert.ok(iForme >= 0, "manca normalizzaFormeTesto: la trama resta un nome senza disegno (voce 222)");
    assert.ok(iFoto >= 0, "manca la fotografia della cronologia");
    assert.ok(
      iEns < iForme && iForme < iFoto,
      "ordine del successo: ensureWorkspace, poi normalizzaFormeTesto, poi la fotografia della cronologia",
    );
  });
});
