// ─────────────────────────────────────────────────────────────────────────────
// LA CHIUSURA DELLA BETA, PROVATA PRIMA DI PREMERE IL PULSANTE (25/8).
//
// ── PERCHE' QUESTO FILE, SE `piani-beta-storica.test.ts` ESISTE GIA' ──
// Quelle prove guardano le promesse della voce 92 una per una. Queste guardano
// L'EVENTO: il giorno in cui Marco mette `BETA_OPEN_ACCESS=false` su Vercel,
// `betaAperta()` diventa falso e ogni chiamata a `risolviPiano` passa da
// `beta: true` a `beta: false`. Nessuna riga di codice cambia: cambia UN
// ARGOMENTO. Qui ogni prova confronta i due mondi — beta aperta e beta chiusa —
// sulla stessa persona, perche' e' quel confronto che nessuno ha mai visto
// girare: la beta e' aperta dal 20 luglio e quella riga non e' mai stata vera.
//
// Ogni prova e' stata vista ROSSA prima che verde, rompendo a mano la riga di
// `risolviPiano` che la sostiene (il come sta nel diario del 25/8): una prova
// che non diventa rossa quando togli cio' che verifica non aggancia niente —
// lezione del proxy immagini, 27/7.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import test from "node:test";

import { risolviPiano } from "@/features/subscriptions/piani";

// Un orologio fisso: la scadenza si prova col tempo passato da fuori, come in
// tutte le prove di questo modulo.
const ORA = Date.UTC(2026, 8, 1, 12, 0, 0); // 1 settembre 2026

test("chiusura 1: chi c'era nella beta resta Pro il giorno dopo, per le funzioni", () => {
  // Prima della chiusura: la beta aperta lo tiene a Ultra.
  const prima = risolviPiano({ beta: true, betaStorica: true }, ORA);
  assert.equal(prima.piano, "ultra");
  assert.equal(prima.fonte, "beta");

  // Il giorno dopo: `beta` diventa falso, e il pavimento della voce 92 e'
  // l'unica cosa che lo tiene su. Deve dare `pro`, non crollare a gratis.
  const dopo = risolviPiano({ beta: false, betaStorica: true }, ORA);
  assert.equal(dopo.piano, "pro");
  assert.equal(dopo.fonte, "beta-storica");
  assert.equal(dopo.scadeIl, null); // la promessa non scade
});

test("chiusura 2: le quote seguono la promessa NEI DUE VERSI — gratis finche' aperta, Pro appena chiusa", () => {
  // `pagante` e' il campo che decide gigabyte e operazioni AI: e' la riga
  // `if (!fonti.beta) consideraPagante("pro")`, e va provata in entrambi i
  // versi perche' sbagliare al rialzo regala storage che si paga, e sbagliare
  // al ribasso rompe la promessa.
  const aperta = risolviPiano({ beta: true, betaStorica: true }, ORA);
  assert.equal(aperta.pagante, "gratis"); // beta aperta: nessun costo si sposta

  const chiusa = risolviPiano({ beta: false, betaStorica: true }, ORA);
  assert.equal(chiusa.pagante, "pro"); // beta chiusa: chi c'era ha le quote del Pro
});

test("chiusura 3: un'assegnazione dal pannello sopravvive alla chiusura, in su e in giu'", () => {
  // In su: un Ultra assegnato a mano resta Ultra anche quando la beta che
  // rendeva tutti Ultra sparisce — e resta Ultra anche per le quote, perche'
  // una decisione umana vale anche quando costa.
  const inSu = risolviPiano(
    { assegnato: { piano: "ultra", scadeIl: null }, beta: false, betaStorica: true },
    ORA,
  );
  assert.equal(inSu.piano, "ultra");
  assert.equal(inSu.fonte, "assegnato");
  assert.equal(inSu.pagante, "ultra");

  // In giu': un `gratis` assegnato DECLASSA davvero, anche contro un
  // abbonamento e contro la promessa beta. E' il difetto storico di questa
  // struttura: la prima versione prendeva il massimo e declassare era
  // impossibile, in silenzio.
  const inGiu = risolviPiano(
    {
      assegnato: { piano: "gratis", scadeIl: null },
      stripe: "pro",
      beta: false,
      betaStorica: true,
    },
    ORA,
  );
  assert.equal(inGiu.piano, "gratis");
  assert.equal(inGiu.fonte, "assegnato");
  assert.equal(inGiu.pagante, "gratis");
});

test("chiusura 4: chi non era nella beta e non ha comprato niente, a beta chiusa e' gratis", () => {
  // Il caso banale che nessuno ha mai provato: nessuna fonte, beta chiusa.
  // E' cio' che vedra' ogni utente NUOVO iscritto dopo la chiusura.
  const esito = risolviPiano({ beta: false }, ORA);
  assert.equal(esito.piano, "gratis");
  assert.equal(esito.fonte, "nessuna");
  assert.equal(esito.pagante, "gratis");
});

test("chiusura 5: un abbonamento Stripe attivo non viene mai ridotto dalla chiusura", () => {
  // Un Ultra pagato resta Ultra: la promessa beta (che vale «pro») si somma
  // col massimo e non puo' riscrivere al ribasso il piano di chi paga.
  const ultra = risolviPiano({ stripe: "ultra", beta: false, betaStorica: true }, ORA);
  assert.equal(ultra.piano, "ultra");
  assert.equal(ultra.fonte, "stripe");
  assert.equal(ultra.pagante, "ultra");

  // E un Pro pagato resta un Pro PAGATO: stessa altezza della promessa, ma la
  // fonte deve raccontare l'abbonamento — chi guarda il pannello deve vedere
  // chi paga, non un regalo.
  const pro = risolviPiano({ stripe: "pro", beta: false, betaStorica: true }, ORA);
  assert.equal(pro.piano, "pro");
  assert.equal(pro.fonte, "stripe");
  assert.equal(pro.pagante, "pro");
});
