import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { REDIRECT_PERCORSI, decisionePercorso } from "../src/lib/percorso-lingua";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 40 TRANCHE 3 (lettera 233, inglobata nella 236 come commit 0): le
// decisioni di lingua del middleware, provate senza aprire una richiesta.
// La terza regola — la HOME semina il cookie — è il ponte fra la lingua
// promessa e l'applicazione.
// ─────────────────────────────────────────────────────────────────────────────

test("le home dei 36 locale seminano la lingua promessa", () => {
  assert.deepEqual(decisionePercorso("/ja_jp"), { tipo: "cookie", lingua: "ja" });
  assert.deepEqual(decisionePercorso("/ar_sa"), { tipo: "cookie", lingua: "ar" });
  assert.deepEqual(decisionePercorso("/it_it"), { tipo: "cookie", lingua: "it" });
  assert.deepEqual(decisionePercorso("/en_us"), { tipo: "cookie", lingua: "en" });
  // zh_tw taglia sul trattino come fa /zh_tw/roadmap: decisione aperta, ma il
  // taglio è già la legge del prefisso
  assert.deepEqual(decisionePercorso("/zh_tw"), { tipo: "cookie", lingua: "zh" });
});

test("i vecchi percorsi tradotti restano 308 verso il locale giusto", () => {
  assert.deepEqual(decisionePercorso("/percorso"), {
    tipo: "redirect",
    a: "/it_it/roadmap",
  });
  // chiaro e percent-encoded arrivano alla stessa decisione: la decodifica è
  // nel middleware, la libreria vede il percorso già in chiaro
  assert.deepEqual(decisionePercorso("/路线图"), {
    tipo: "redirect",
    a: "/zh_cn/roadmap",
  });
  assert.equal(Object.keys(REDIRECT_PERCORSI).length, 26);
});

test("la roadmap resta rewrite + lingua", () => {
  assert.deepEqual(decisionePercorso("/it_it/roadmap"), {
    tipo: "rewrite",
    a: "/roadmap",
    lingua: "it",
  });
});

test("tutto il resto: null — il middleware passa e basta", () => {
  assert.equal(decisionePercorso("/prezzi"), null);
  assert.equal(decisionePercorso("/xx_yy"), null);
  // `/it_it/prezzi` NON è più un null: dalla lettera 290 prezzi è in
  // PAGINE_LOCALIZZATE, quindi il caso «slug non localizzato» si guarda su
  // una pagina che lo resta davvero.
  assert.equal(decisionePercorso("/it_it/immaginia-vs-canva"), null);
  assert.equal(decisionePercorso("/"), null);
  assert.equal(decisionePercorso("/it_it/roadmap/extra"), null);
});

test("CONTROLLO POSITIVO: la terza regola è quella che fa le home", () => {
  // Se la regola `parti.length === 1` sparisse dal sorgente, tutte le
  // decisioni «cookie» diventerebbero null e questa prova arrossisce alla
  // prima asserzione: il rilevatore è la decisione stessa.
  const sorgente = readFileSync("src/lib/percorso-lingua.ts", "utf8");
  assert.ok(
    sorgente.includes("parti.length === 1 && isLandingLocale(parti[0])"),
    "la regola della home è sparita dal sorgente",
  );
  assert.equal(decisionePercorso("/ja_jp")?.tipo, "cookie");
});

test("il middleware esegue le tre decisioni, e non ne inventa", () => {
  const sorgente = readFileSync("src/middleware.ts", "utf8");
  assert.ok(sorgente.includes("decisionePercorso("), "il middleware non usa la libreria");
  assert.ok(sorgente.includes('decisione?.tipo === "redirect"'), "manca il 308");
  assert.ok(sorgente.includes('decisione?.tipo === "rewrite"'), "manca il rewrite");
  assert.ok(sorgente.includes('decisione?.tipo === "cookie"'), "manca la semina del cookie");
  // la vecchia regola cablata non deve restare accanto alla libreria
  assert.ok(!sorgente.includes('parti[1] === "roadmap"'), "la regola cablata è ancora nel middleware");
});
