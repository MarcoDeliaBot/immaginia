import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { permessiCorrenti } from "../src/features/subscriptions/lib";
import { risolviPiano } from "../src/features/subscriptions/piani";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 92, TRANCHE 2 (lettera 223): il giorno della chiusura della beta anche
// il CLIENT lo sa.
//
// Il server lo sapeva dal 16/8 (`risolviPiano` conserva il Pro alla coorte
// `betaStorico`), ma `/api/subscriptions/current` leggeva SOLO la riga
// Stripe: a `BETA_OPEN_ACCESS=false` rispondeva «scaduto» a chi era entrato
// durante la beta. Da qui bevono `usePaywall` e 17 superfici — AI, template
// Pro, editor — più la scheda del piano su /account: tutte chiuse insieme,
// senza un errore nei log. Queste prove congelano la regola in tre righe:
// pagamento prima, risolutore dopo, fonte sempre dichiarata.
// ─────────────────────────────────────────────────────────────────────────────

test("chi paga Stripe resta pagato: attivo con fonte stripe", () => {
  // Lo stato attivo vince SEMPRE sul risolutore: chi ha una carta dietro è
  // riconoscibile come tale, e la scheda gli mostra il portale di fatturazione.
  const s = permessiCorrenti("attivo", { piano: "pro", fonte: "stripe" });
  assert.equal(s.active, true);
  assert.equal(s.puoCreare, true);
  assert.equal(s.fonte, "stripe");
});

test("a beta chiusa un betaStorico riceve active:true e la fonte giusta", () => {
  // È IL caso della lettera: riga Stripe assente («scaduto»), ma il risolutore
  // conserva il Pro. `active:false` qui significava 17 superfici chiuse al
  // primo giorno di beta chiusa — la metà della promessa scritta il 16/8.
  const risolto = risolviPiano({ betaStorica: true, beta: false });
  assert.equal(risolto.piano, "pro");
  assert.equal(risolto.fonte, "beta-storica");
  const s = permessiCorrenti("scaduto", risolto);
  assert.equal(s.active, true);
  assert.equal(s.puoCreare, true);
  assert.equal(s.fonte, "beta-storica");
});

test("nessuna ragione e nessun pagamento: lo stato resta il padrone", () => {
  // Il beta-storico NON può diventare la porta aperta di tutti: senza
  // `betaStorico` e senza riga Stripe si torna «scaduto», com'era prima.
  const risolto = risolviPiano({ beta: false });
  assert.equal(risolto.piano, "gratis");
  const s = permessiCorrenti("scaduto", risolto);
  assert.equal(s.active, false);
  assert.equal(s.puoCreare, false);
  assert.equal(s.fonte, "nessuna");
});

test("D1: vale per OGNI fonte non gratis — anche assegnato", () => {
  // Chi ha un piano assegnato a mano (voce 66) non ha nessuna riga Stripe:
  // prima della cura /current lo trattava come tutti gli altri «scaduti».
  // UNA regola per ogni fonte non gratis, non una eccezione per fonte.
  const risolto = risolviPiano({ assegnato: { piano: "ultra", scadeIl: null }, beta: false });
  assert.equal(risolto.piano, "ultra");
  const s = permessiCorrenti("scaduto", risolto);
  assert.equal(s.active, true);
  assert.equal(s.fonte, "assegnato");
});

test("in-ritardo con una ragione durevole: le funzioni restano aperte", () => {
  // Lo stato del pagamento governa la riga Stripe; il piano risolto governa
  // il resto. Un betaStorico con la carta in ritardo non ha una riga valida
  // MA ha la promessa: le funzioni non gli si chiudono a metà lavoro.
  const s = permessiCorrenti("in-ritardo", { piano: "pro", fonte: "beta-storica" });
  assert.equal(s.active, true);
  assert.equal(s.puoAprire, true);
  assert.equal(s.fonte, "beta-storica");
});

// ── LA STRUTTURA: LA ROTTA PASSA DAL RISOLUTORE ──────────────────────────────
// Le prove sopra valgono se la rotta USA la funzione. Il difetto della 223 è
// nato proprio da una rotta che non leggeva il risolutore: lo congela nel
// sorgente, con controllo positivo (senza la chiamata, il rilevatore arrossisce).

const ROTA = "src/app/api/[[...route]]/subscriptions.ts";

const passaDalRisolutore = (sorgente: string): boolean =>
  sorgente.includes("pianoDi(") && sorgente.includes("permessiCorrenti(");

test("la rotta /current legge pianoDi e permessiCorrenti, per costruzione", () => {
  const sorgente = readFileSync(ROTA, "utf8");
  assert.equal(passaDalRisolutore(sorgente), true);
});

test("CONTROLLO POSITIVO: senza la chiamata a pianoDi il rilevatore arrossisce", () => {
  const sorgente = readFileSync(ROTA, "utf8");
  // La mutazione simula il codice di prima della cura: la rotta torna a
  // leggere solo la riga Stripe. Se il rilevatore non la vedesse, la prova
  // sopra starebbe verde anche col difetto — e non varrebbe niente.
  const mutato = sorgente.replace(/const risolto = await pianoDi\([^;]*;/, "");
  assert.notEqual(mutato, sorgente, "la mutazione non ha toccato niente");
  assert.equal(passaDalRisolutore(mutato), false);
});
