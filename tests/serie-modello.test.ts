import assert from "node:assert/strict";
import test from "node:test";

import {
  applicaRiga,
  campiMancanti,
  contaRigheCsv,
  estraiCampi,
  leggiCsv,
  nomeCopia,
  TETTO_RIGHE,
} from "@/features/serie/serie-modello";

// ═══════════════════════════════════════════════════════════════════════════
// VOCE 266 — il CSV, i campi e la sostituzione. La promessa è: cento attestati
// da un CSV, con i campi sostituiti DAVVERO nei testi del modello.
// ═══════════════════════════════════════════════════════════════════════════

const MODELLO = JSON.stringify({
  version: "5.3.0",
  objects: [
    { type: "rect", name: "clip" },
    { type: "textbox", text: "Attestato per {{Nome}} — {{Classe}}" },
    { type: "textbox", text: "Corso {{corso}} dell'a.a. 2025/26" },
    {
      type: "group",
      objects: [{ type: "textbox", text: "relatore: {{relatore}}" }],
    },
  ],
});

test("i campi del modello si estraggono senza doppioni, anche nei gruppi", () => {
  assert.deepEqual(estraiCampi(MODELLO), ["Nome", "Classe", "corso", "relatore"]);
});

test("il CSV si legge: separatore dedotto, virgolette e a-capo protetti", () => {
  const { intestazioni, righe } = leggiCsv(
    "Nome;Classe;corso\nAnna;3A;grafica\nBruno;2B;fotografia",
  );
  assert.deepEqual(intestazioni, ["Nome", "Classe", "corso"]);
  assert.equal(righe[0].Nome, "Anna");
  assert.equal(righe[1].corso, "fotografia");

  const virgole = leggiCsv(
    'nome,note\n"Rossi, Mario","una nota,\ncon a-capo e ""virgolette"""',
  );
  assert.equal(virgole.righe[0].nome, "Rossi, Mario");
  assert.equal(virgole.righe[0].note, 'una nota,\ncon a-capo e "virgolette"');
});

test("la sostituzione tocca i soli testi, anche nei gruppi, e non corrompe il JSON", () => {
  const out = applicaRiga(MODELLO, {
    Nome: "Anna",
    classe: "3A",
    corso: "grafica",
    relatore: "Sig. Rossi",
  });
  const tela = JSON.parse(out) as { objects: Array<{ text?: string; type: string }> };
  assert.ok(!tela.objects[0].text, "lo sfondo resta senza testo");
  assert.equal(tela.objects[1].text, "Attestato per Anna — 3A");
  assert.equal(tela.objects[2].text, "Corso grafica dell'a.a. 2025/26");
  const gruppo = tela.objects[3] as unknown as { objects: Array<{ text?: string }> };
  assert.equal(gruppo.objects[0].text, "relatore: Sig. Rossi");
});

test("un campo mancante nel CSV resta VUOTO (capitolato 31/8: vuoto o predefinito)", () => {
  const out = applicaRiga(MODELLO, { Nome: "Anna" });
  assert.ok(!out.includes("{{Classe}}"), "il segnaposto senza colonna NON si stampa");
  assert.ok(!out.includes("{{corso}}"), "nemmeno gli altri");
  const tela = JSON.parse(out);
  const testi = tela.objects.filter((o: { text?: string }) => o.text).map((o: { text: string }) => o.text);
  assert.ok(testi.some((x: string) => x.includes("Anna")), "il valore presente c'è");
});

test("i campi mancanti si dichiarano prima di generare", () => {
  assert.deepEqual(campiMancanti(["Nome", "Classe"], ["nome"]), ["Classe"]);
  assert.deepEqual(campiMancanti(["Nome"], ["Nome"]), []);
});

test("il tetto dichiarato è 100 righe", () => {
  assert.equal(TETTO_RIGHE, 100);
});

test("i nomi dei file sono a tre cifre e ordinati come il CSV", () => {
  assert.equal(nomeCopia(0, "png"), "serie-001.png");
  assert.equal(nomeCopia(11, "pdf"), "serie-012.pdf");
});

test("conta le righe senza parside tutto due volte", () => {
  assert.equal(
    contaRigheCsv("nome\na\nb\nc"),
    3,
  );
});
