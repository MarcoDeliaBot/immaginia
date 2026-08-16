// ─────────────────────────────────────────────────────────────────────────────
// LA PREPARAZIONE DEI PROMPT ITALIANI, PROVATA NELLE SUE REGOLE (voce 107).
//
// Ogni gruppo risponde a una delle quattro regole della voce: l'originale si
// conserva, l'inglese esce conciso, i numeri non cambiano, e quando il
// passaggio linguistico non risponde si usa l'originale. Il `chiama` iniettato
// sostituisce OpenRouter: qui si decide cosa risponde, incluso niente.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import test from "node:test";

import {
  cifreDelTesto,
  numeriRispettati,
  preparaPrompt,
  ripulisciRisposta,
  sembraItaliano,
} from "@/lib/server/prompt-italiani";

const muto = async () => null;

test("regola 4: senza risposta si usa l'originale, intatto", async () => {
  const esito = await preparaPrompt("un gatto rosso su un tetto di Roma", muto);
  assert.equal(esito.usatoOriginale, true);
  assert.equal(esito.preparato, "un gatto rosso su un tetto di Roma");
  assert.equal(esito.originale, "un gatto rosso su un tetto di Roma");
});

test("regola 1 e 2: la risposta diventa inglese conciso e l'originale resta", async () => {
  const esito = await preparaPrompt("3 gatti rossi sul tetto", async () =>
    '"a red cat on a rooftop", 3 cats',
  );
  assert.equal(esito.usatoOriginale, false);
  assert.equal(esito.originale, "3 gatti rossi sul tetto");
  assert.equal(esito.preparato, "a red cat on a rooftop, 3 cats");
});

test("regola 3: un numero cambiato fa cadere la preparazione", async () => {
  const esito = await preparaPrompt("3 gatti rossi", async () => "two red cats");
  assert.equal(esito.usatoOriginale, true);
  assert.equal(esito.preparato, "3 gatti rossi");
});

test("regola 3: i numeri giusti passano, anche decimali e ripetuti", async () => {
  const esito = await preparaPrompt(
    "torre alta 3,5 metri con 7 finestre e 3 colonne",
    async () => "a tower 3.5 meters tall with 7 windows and 3 columns",
  );
  assert.equal(esito.usatoOriginale, false);
});

test("la pulizia scarta le risposte che non sono una traduzione", async () => {
  assert.equal(ripulisciRisposta(null), null);
  assert.equal(ripulisciRisposta("   "), null);
  assert.equal(ripulisciRisposta("Translation: a red cat"), null);
  assert.equal(ripulisciRisposta('"a red cat"'), "a red cat");
  assert.equal(ripulisciRisposta("riga uno\nriga due"), "riga uno riga due");
  // Una risposta sterminata non è una traduzione concisa: si rifiuta.
  const sterminata = Array.from({ length: 130 }, (_, i) => `word${i}`).join(" ");
  assert.equal(ripulisciRisposta(sterminata), null);
});

test("i numeri si contano su stringhe normalizzate", () => {
  assert.deepEqual(cifreDelTesto("3 gatti e 2 cani, 10 in tutto"), ["10", "2", "3"]);
  assert.ok(numeriRispettati("pesa 3,5 kg", "weighs 3.5 kg"));
  assert.ok(!numeriRispettati("pesa 3,5 kg", "weighs 35 kg"));
  assert.ok(!numeriRispettati("2 gatti", "two cats"));
});

test("il rilevamento dell'italiano è volutamente largheggiante", () => {
  assert.ok(sembraItaliano("un gatto rosso"));
  assert.ok(sembraItaliano("tramonto sulla città"));
  assert.ok(!sembraItaliano("a red cat on a roof"));
  assert.ok(!sembraItaliano(""));
});

test("il prompt vuoto non parte nemmeno", async () => {
  const esito = await preparaPrompt("   ", async () => "should not be called");
  assert.equal(esito.usatoOriginale, true);
  assert.equal(esito.preparato, "   ");
});
