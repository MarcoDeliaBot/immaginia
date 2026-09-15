import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 254 (incarico 207) — prova STRUTTURALE sul sorgente della sidebar
// (idioma di `stile-remix-superficie-315`): il pannello «Espandi immagine»
// parla in chiavi i18n (nessuna stringa italiana fissa), ha i cinque ganci di
// prova, e la quota si legge dalla rotta (header `X-Quota-AI-Restanti`), non
// viene inventata nel client.
// Controllo positivo fatto a mano in consegna: rimessa la stringa fissa
// «Espandi immagine» nel blocco, la prova arrossisce (esito stampato).
// ─────────────────────────────────────────────────────────────────────────────

const sorgente = readFileSync(
  "src/features/editor/components/ai-sidebar.tsx",
  "utf8",
);

// VOCE 61-t1 (LETTERA-406): la LETTURA dell'header vive nel condotto
// (`ingresso.ts`), che la consegna alla porta come `quotaRestanti`; la porta
// la usa, non la reinventa.
const condotto = readFileSync("src/features/ai/ingresso.ts", "utf8");

const blocco = (() => {
  const inizio = sorgente.indexOf('{mode === "expand" && (');
  assert.ok(inizio > 0, "il pannello expand è in ai-sidebar");
  let prof = 0;
  for (let i = inizio; i < sorgente.length; i += 1) {
    if (sorgente[i] === "{") prof += 1;
    if (sorgente[i] === "}") {
      prof -= 1;
      if (prof === 0) return sorgente.slice(inizio, i + 1);
    }
  }
  return "";
})();

describe("espandi immagine nell'editor (voce 254, incarico 207)", () => {
  test("nel pannello non resta nessuna stringa italiana fissa", () => {
    const fisse = [
      "Direzione",
      "Sinistra",
      "Destra",
      "Alto",
      "Basso",
      "Espansione:",
      "Espandi immagine",
    ];
    for (const fissa of fisse) {
      assert.ok(!blocco.includes(fissa), `stringa fissa nel pannello: ${fissa}`);
    }
  });

  test("i cinque ganci di prova ci sono", () => {
    // `ai-entra-espandi` è il prop `testid` della Action (che lo rende come
    // data-testid nel DOM); gli altri quattro sono data-testid diretti.
    assert.ok(sorgente.includes('testid="ai-entra-espandi"'), "gancio della tile");
    for (const gancio of [
      "espandi-direzione",
      "espandi-pixel",
      "espandi-avvia",
      "espandi-messaggio",
    ]) {
      assert.ok(
        sorgente.includes(`data-testid="${gancio}"`),
        `manca il gancio ${gancio}`,
      );
    }
  });

  test("la quota si legge dalla rotta (header), non si inventa nel client", () => {
    // VOCE 61-t1: l'header lo legge il CONDOTTO; la porta usa il valore che
    // arriva nell'esito (`quotaRestanti`) — la legge non è cambiata, è
    // scritta una volta sola.
    assert.ok(
      condotto.includes("X-Quota-AI-Restanti"),
      "l'header della quota viene letto dal condotto",
    );
    assert.ok(
      sorgente.includes("esito.quotaRestanti"),
      "la porta usa la quota letta dal condotto",
    );
    assert.ok(sorgente.includes('"ai.expand.restanti"'));
    assert.ok(sorgente.includes('"ai.expand.quotaEsaurita"'));
    assert.ok(sorgente.includes('"ai.expand.aspetta"'));
  });
});
