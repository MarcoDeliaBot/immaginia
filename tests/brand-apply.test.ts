// Prove di «PER IL TUO BRAND» (30/7).
//
// La voce chiedeva template «coi colori e i caratteri gia' dentro». Il rischio
// di una funzione cosi' non e' che non faccia niente: e' che faccia TROPPO — che
// ricolori anche cio' che non doveva, o che restituisca un JSON che l'editor non
// sa piu' aprire. Quindi qui si controlla in tutte e due le direzioni: che
// sostituisca davvero, e che il disegno resti intero.
import assert from "node:assert/strict";
import { test } from "node:test";

import { applicaBrand, brandApplicabile, sogliaTitolo } from "../src/features/brand/brand-apply";
import { KIT_VUOTO, type BrandKit } from "../src/features/brand/brand-kit";

const kit = (extra: Partial<BrandKit> = {}): BrandKit => ({
  ...KIT_VUOTO,
  colori: ["#ff0000", "#00ff00"],
  ...extra,
});

const template = (oggetti: Record<string, unknown>[]) =>
  JSON.stringify({ version: "5.3.0", objects: oggetti });

test("i colori del template diventano quelli del brand", () => {
  const json = template([
    { type: "rect", fill: "#123456" },
    { type: "rect", fill: "#123456" },
    { type: "rect", fill: "#abcdef" },
  ]);
  const esito = applicaBrand(json, kit());
  assert.ok(esito.colori > 0, "qualcosa e' stato sostituito");
  const dopo = JSON.parse(esito.json);
  const usati = dopo.objects.map((o: Record<string, unknown>) => o.fill);
  assert.ok(!usati.includes("#123456"), "il colore del template non c'e' piu'");
  for (const c of usati) {
    assert.ok(["#ff0000", "#00ff00"].includes(String(c)), `colore inatteso: ${c}`);
  }
});

test("il colore piu' usato prende il primo colore del brand", () => {
  // Non e' un dettaglio: e' il motivo per cui il risultato «somiglia» al brand.
  // Abbinare a caso darebbe un disegno con i colori giusti e la gerarchia
  // sbagliata — il colore d'accento sui fondi e viceversa.
  const json = template([
    { type: "rect", fill: "#111111" },
    { type: "rect", fill: "#111111" },
    { type: "rect", fill: "#111111" },
    { type: "rect", fill: "#222222" },
  ]);
  const dopo = JSON.parse(applicaBrand(json, kit()).json);
  const primi = dopo.objects.slice(0, 3).map((o: Record<string, unknown>) => o.fill);
  assert.deepEqual(primi, ["#ff0000", "#ff0000", "#ff0000"]);
});

test("il disegno resta INTERO: stesso numero di oggetti, stessa struttura", () => {
  // Il difetto peggiore possibile qui e' un JSON che l'editor non apre piu'.
  const oggetti = [
    { type: "rect", fill: "#123456", left: 10, top: 20, width: 100, height: 50 },
    { type: "textbox", fill: "#000000", text: "Ciao", fontSize: 40, fontFamily: "Arial" },
  ];
  const dopo = JSON.parse(applicaBrand(template(oggetti), kit()).json);
  assert.equal(dopo.objects.length, 2);
  assert.equal(dopo.version, "5.3.0");
  assert.equal(dopo.objects[0].left, 10, "la geometria non si tocca");
  assert.equal(dopo.objects[1].text, "Ciao", "il testo non si tocca");
});

test("i caratteri: il titolo prende il font dei titoli, il corpo quello del testo", () => {
  const json = template([
    { type: "textbox", text: "TITOLO", fontSize: 100, fontFamily: "Arial", fill: "#111" },
    { type: "textbox", text: "corpo", fontSize: 20, fontFamily: "Arial", fill: "#111" },
  ]);
  const esito = applicaBrand(json, kit({ fontTitoli: "Playfair Display", fontTesto: "Inter" }));
  const dopo = JSON.parse(esito.json);
  assert.equal(dopo.objects[0].fontFamily, "Playfair Display");
  assert.equal(dopo.objects[1].fontFamily, "Inter");
  assert.equal(esito.caratteri, 2);
});

test("la soglia titolo/corpo e' RELATIVA al disegno", () => {
  // 40pt su un biglietto da visita e' un titolo; su un manifesto con scritte da
  // 200 e' una didascalia. Una soglia assoluta sbaglierebbe in tutti e due i
  // casi — ed e' lo stesso ragionamento del controllo «testo leggibile».
  const piccolo = template([{ type: "textbox", fontSize: 40, fontFamily: "A" }]);
  const grande = template([
    { type: "textbox", fontSize: 200, fontFamily: "A" },
    { type: "textbox", fontSize: 40, fontFamily: "A" },
  ]);
  assert.equal(sogliaTitolo(JSON.parse(piccolo)), 24);
  assert.equal(sogliaTitolo(JSON.parse(grande)), 120);

  const d1 = JSON.parse(applicaBrand(piccolo, kit({ fontTitoli: "T", fontTesto: "C" })).json);
  assert.equal(d1.objects[0].fontFamily, "T", "col testo solo e' un titolo");
  const d2 = JSON.parse(applicaBrand(grande, kit({ fontTitoli: "T", fontTesto: "C" })).json);
  assert.equal(d2.objects[0].fontFamily, "T");
  assert.equal(d2.objects[1].fontFamily, "C", "lo stesso 40pt qui e' corpo");
});

test("con un solo carattere impostato lo si usa dappertutto", () => {
  // Chi ha messo solo il font dei titoli si aspetta di vederlo, non meta'
  // disegno col carattere del template.
  const json = template([
    { type: "textbox", fontSize: 100, fontFamily: "Arial" },
    { type: "textbox", fontSize: 12, fontFamily: "Arial" },
  ]);
  const dopo = JSON.parse(applicaBrand(json, kit({ fontTitoli: "Solo Titoli" })).json);
  assert.equal(dopo.objects[0].fontFamily, "Solo Titoli");
  assert.equal(dopo.objects[1].fontFamily, "Solo Titoli");
});

test("un kit VUOTO non tocca niente, e lo dice", () => {
  const json = template([{ type: "rect", fill: "#123456" }]);
  const esito = applicaBrand(json, KIT_VUOTO);
  assert.equal(esito.json, json, "il JSON torna identico");
  assert.equal(esito.colori, 0);
  assert.equal(esito.caratteri, 0);
});

test("un JSON rotto torna se stesso invece di lanciare", () => {
  const rotto = "{non-e-json";
  const esito = applicaBrand(rotto, kit());
  assert.equal(esito.json, rotto);
  assert.equal(esito.colori, 0);
});

test("senza kit e senza json non si lancia", () => {
  assert.doesNotThrow(() => applicaBrand("", null));
  assert.doesNotThrow(() => applicaBrand("{}", undefined));
});

test("si offre il pulsante solo se cambierebbe davvero qualcosa", () => {
  // Un pulsante che si preme, risponde e non fa niente e' il difetto della
  // release 50 — le cinque viste che si accendevano senza filtrare.
  assert.equal(brandApplicabile(KIT_VUOTO), false);
  assert.equal(brandApplicabile(null), false);
  assert.equal(brandApplicabile(kit()), true);
  assert.equal(brandApplicabile({ ...KIT_VUOTO, fontTitoli: "Inter" }), true);
  assert.equal(brandApplicabile({ ...KIT_VUOTO, colori: [] }), false);
});

test("un template senza colori e senza testi non produce un falso «fatto»", () => {
  const json = template([{ type: "image", src: "x.png" }]);
  const esito = applicaBrand(json, kit({ fontTitoli: "Inter" }));
  assert.equal(esito.colori, 0);
  assert.equal(esito.caratteri, 0);
  assert.equal(esito.json, json);
});
