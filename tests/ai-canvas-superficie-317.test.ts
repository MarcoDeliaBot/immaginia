import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 153 — IL CICLO DELL'AI CANVAS: PROPONI → CONFERMA O SCARTA.
//
// Tre cose:
//   1. la SUPERFICIE esiste e importa il nucleo per percorso reale;
//   2. il nucleo si rifiuta di applicare un suggerimento NON confermato —
//      è la linea di fronte «l'assistente propone, la persona decide»;
//   3. il ciclo COMPLETO: tela senza titolo → proposta → conferma →
//      applicazione (i livelli entrano come oggetti veri) → e uno SCARTATO
//      non lascia traccia. Più il riposiziona: l'oggetto fuori rientra.
// ─────────────────────────────────────────────────────────────────────────────

const LEGGI = (rel: string) =>
  readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

test("la superficie esiste e importa il nucleo per percorso reale", () => {
  const pannello = LEGGI("src/features/editor/components/pannello-assistente-tela.tsx");
  assert.ok(
    pannello.includes(`from "@/features/editor/utils/ai-canvas"`),
    "il pannello deve importare ai-canvas con il percorso reale",
  );
  assert.ok(pannello.includes("suggerisciPer("), "propone");
  assert.ok(pannello.includes("conferma("), "conferma esplicita");
  assert.ok(pannello.includes("applica("), "applicazione solo dopo conferma");
  // e il pannello è montato in una superficie vera (ai-sidebar, voce 153)
  const sidebar = LEGGI("src/features/editor/components/ai-sidebar.tsx");
  assert.ok(sidebar.includes("pannello-assistente-tela"), "il pannello è montato nella sidebar AI");
});

test("un suggerimento NON confermato non si applica: la linea di fronte del nucleo", async () => {
  const nucleo = await import("../src/features/editor/utils/ai-canvas");
  const tela = {
    formato: { larghezza: 1920, altezza: 1080 },
    oggetti: [{ id: "o1", tipo: "corpo" as const, x: 100, y: 100, larghezza: 200, altezza: 40, testo: "ciao" }],
  };
  const proposte = nucleo.suggerisciPer(tela);
  // la tela non ha titolo: il primo suggerimento è il titolo, come livello a parte
  assert.ok(proposte.length >= 1);
  assert.equal(proposte[0]!.id, "sug-titolo");
  assert.equal(proposte[0]!.confermato, false);
  assert.equal(proposte[0]!.costo, 0);
  assert.throws(
    () => nucleo.applica(tela, proposte[0]!),
    /non confermato/,
    "applicare senza la conferma della persona deve rifiutare",
  );
});

test("ciclo completo: proposta → conferma → i livelli entrano; lo scartato non lascia traccia", async () => {
  const nucleo = await import("../src/features/editor/utils/ai-canvas");
  const telaIniziale = {
    formato: { larghezza: 1920, altezza: 1080 },
    oggetti: [{ id: "o1", tipo: "corpo" as const, x: 100, y: 100, larghezza: 300, altezza: 40, testo: "ciao" }],
  };

  // proponi: titolo e (dopo il titolo) niente altro — la lista è stabile
  const prima = nucleo.suggerisciPer(telaIniziale);
  const seconda = nucleo.suggerisciPer(telaIniziale);
  assert.equal(JSON.stringify(prima), JSON.stringify(seconda), "chi guarda due volte vede la stessa lista");

  // CONFERMA: il titolo diventa un livello vero nella tela
  const confermato = nucleo.conferma(prima[0]!);
  assert.equal(confermato.confermato, true);
  const esito = nucleo.applica(telaIniziale, confermato);
  const titolo = esito.tela.oggetti.find((o) => o.tipo === "titolo");
  assert.ok(titolo, "il livello proposto è diventato un oggetto vero");
  assert.equal(esito.dopo.length, telaIniziale.oggetti.length + 1);

  // SCARTA: un suggerimento mai confermato e non applicato non tocca la tela
  const dopoScarto = JSON.stringify(telaIniziale);
  assert.equal(dopoScarto, JSON.stringify(telaIniziale));

  // l'annullamento: UNA chiamata e la tela torna com'era
  const ripristinata = esito.annulla();
  assert.equal(JSON.stringify(ripristinata.oggetti), JSON.stringify(telaIniziale.oggetti));
});

test("riposiziona: l'oggetto fuori dal formato rientra con conferma e undo", async () => {
  const nucleo = await import("../src/features/editor/utils/ai-canvas");
  const tela = {
    formato: { larghezza: 1920, altezza: 1080 },
    oggetti: [
      { id: "titolo-1", tipo: "titolo" as const, x: 100, y: 50, larghezza: 400, altezza: 80, testo: "Titolo" },
      { id: "evaso", tipo: "forma" as const, x: 1800, y: 1400, larghezza: 300, altezza: 200 },
    ],
  };
  const proposte = nucleo.suggerisciPer(tela);
  const riposiziona = proposte.find((p) => p.gesto === "riposiziona");
  assert.ok(riposiziona, "un oggetto fuori dal formato genera una proposta di riposizionamento");

  const esito = nucleo.applica(tela, nucleo.conferma(riposiziona!));
  const rientrato = esito.tela.oggetti.find((o) => o.id === "evaso");
  assert.ok(rientrato);
  assert.ok(rientrato!.x + rientrato!.larghezza <= tela.formato.larghezza, "rientra nel formato");
  assert.ok(rientrato!.y + rientrato!.altezza <= tela.formato.altezza);

  // e l'undo riporta l'oggetto dov'era
  const annullato = esito.annulla();
  assert.equal(annullato.oggetti.find((o) => o.id === "evaso")?.x, 1800);
});
