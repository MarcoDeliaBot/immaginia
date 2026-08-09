import assert from "node:assert/strict";
import test from "node:test";

import { scalaDi, tempoRelativo } from "../src/lib/tempo-relativo";

// ─────────────────────────────────────────────────────────────────────────────
// LE DATE DELLA DASHBOARD, SENZA `date-fns` (voce 82, 8/8)
//
// Due famiglie di prove, e la divisione non è estetica:
//
//   · `scalaDi` decide **il numero e l'unità**. È aritmetica pura, quindi si
//     può inchiodare: qui stanno i casi di confine, che sono l'unico posto in
//     cui questa roba sbaglia davvero («60 minuti fa», «24 ore fa»).
//   · `tempoRelativo` mette le **parole**, e le parole le sceglie `Intl`, cioè
//     la libreria di lingue di chi esegue. Su una versione di Node con un ICU
//     ridotto direbbe cose diverse — quindi ogni asserzione sulle parole porta
//     un **controllo positivo**: se l'inglese non dice «yesterday», la prova non
//     sta misurando le lingue, sta misurando un ambiente monco, e lo dice.
// ─────────────────────────────────────────────────────────────────────────────

const S = 1000;
const M = 60 * S;
const H = 60 * M;
const G = 24 * H;

const fa = (ms: number) => -ms / 1000;

test("sotto il minuto si contano i secondi", () => {
  assert.deepEqual(scalaDi(fa(0)), { unita: "second", valore: 0 });
  assert.deepEqual(scalaDi(fa(5 * S)), { unita: "second", valore: -5 });
  assert.deepEqual(scalaDi(fa(25 * S)), { unita: "second", valore: -25 });
});

test("il minuto comincia al minuto, non a mezzo", () => {
  // Regola 1: si prende il gradino piu' grande che CI STA DENTRO. A 30 secondi
  // non e' passato un minuto, quindi si leggono i secondi.
  assert.deepEqual(scalaDi(fa(30 * S)), { unita: "second", valore: -30 });
  assert.deepEqual(scalaDi(fa(59 * S)), { unita: "second", valore: -59 });
  assert.deepEqual(scalaDi(fa(60 * S)), { unita: "minute", valore: -1 });
});

test("tre quarti d'ora restano minuti: «44 minuti fa», non «1 ora fa»", () => {
  // Se si arrotondasse per primo (44/60 = 0,73 → 1) la scheda perderebbe
  // tre quarti d'ora di informazione senza dirlo a nessuno.
  assert.deepEqual(scalaDi(fa(44 * M)), { unita: "minute", valore: -44 });
  assert.deepEqual(scalaDi(fa(45 * M)), { unita: "minute", valore: -45 });
});

test("NON esiste «60 minuti fa»: a 59'40\" è già un'ora", () => {
  // Regola 2: il valore è ancora sotto l'ora, ma il numero da SCRIVERE no.
  assert.deepEqual(scalaDi(fa(59 * M + 40 * S)), { unita: "hour", valore: -1 });
  assert.deepEqual(scalaDi(fa(59 * M)), { unita: "minute", valore: -59 });
});

test("NON esiste «24 ore fa»: a 23h50' è già un giorno", () => {
  assert.deepEqual(scalaDi(fa(23 * H + 50 * M)), { unita: "day", valore: -1 });
  assert.deepEqual(scalaDi(fa(23 * H)), { unita: "hour", valore: -23 });
  assert.deepEqual(scalaDi(fa(2 * H)), { unita: "hour", valore: -2 });
});

test("giorni, settimane, mesi e anni si danno il cambio senza buchi", () => {
  assert.deepEqual(scalaDi(fa(3 * G)), { unita: "day", valore: -3 });
  assert.deepEqual(scalaDi(fa(10 * G)), { unita: "week", valore: -1 });
  assert.deepEqual(scalaDi(fa(25 * G)), { unita: "week", valore: -4 });
  assert.deepEqual(scalaDi(fa(45 * G)), { unita: "month", valore: -1 });
  assert.deepEqual(scalaDi(fa(200 * G)), { unita: "month", valore: -7 });
  assert.deepEqual(scalaDi(fa(400 * G)), { unita: "year", valore: -1 });
});

test("un progetto vecchio di undici mesi non diventa «13 mesi fa»", () => {
  // Il motivo dei secondi medi del calendario invece di 30 giorni tondi: con
  // 30 un anno pieno faceva 12,17 mesi e si leggeva «12 mesi fa» accanto a
  // progetti che l'anno l'avevano compiuto.
  assert.deepEqual(scalaDi(fa(334 * G)), { unita: "month", valore: -11 });
  assert.deepEqual(scalaDi(fa(365 * G)), { unita: "year", valore: -1 });
});

test("il futuro non manda in tilt il verso (orologi sfasati)", () => {
  // `updatedAt` non dovrebbe mai stare avanti, ma fra il fuso del server e
  // quello del browser succede: deve uscire un numero positivo, non un buco.
  assert.deepEqual(scalaDi(2 * 60 * 60), { unita: "hour", valore: 2 });
  assert.deepEqual(scalaDi(-fa(3 * G)), { unita: "day", valore: 3 });
  // e sotto il secondo non si inventa niente
  assert.deepEqual(scalaDi(0.4), { unita: "second", valore: 0 });
  assert.deepEqual(scalaDi(0), { unita: "second", valore: 0 });
});

// ── da qui in giù si misurano le PAROLE, quindi serve il controllo positivo ──

const ICU_COMPLETO = (() => {
  try {
    return (
      new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(-1, "day") ===
        "yesterday" &&
      new Intl.RelativeTimeFormat("it", { numeric: "auto" }).format(-1, "day") === "ieri"
    );
  } catch {
    return false;
  }
})();

test("controllo positivo: questo ambiente conosce le lingue", () => {
  // Se questa cade, le prove sotto NON stanno dicendo che il codice è
  // sbagliato: stanno dicendo che chi le esegue non ha le lingue installate.
  assert.ok(
    ICU_COMPLETO,
    "Intl senza ICU completo: le prove sulle parole non sono attendibili qui",
  );
});

test("l'italiano dice «2 ore fa», e l'inglese «2 hours ago»", () => {
  const adesso = new Date("2026-08-08T12:00:00Z");
  const due = new Date("2026-08-08T10:00:00Z");
  assert.equal(tempoRelativo(due, "it", adesso), "2 ore fa");
  assert.equal(tempoRelativo(due, "en", adesso), "2 hours ago");
});

test("le trentuno lingue che prima leggevano inglese adesso leggono la loro", () => {
  const adesso = new Date("2026-08-08T12:00:00Z");
  const ieri = new Date("2026-08-07T11:00:00Z");
  // Il difetto vero che questa voce chiude: prima QUESTE dicevano «yesterday».
  assert.equal(tempoRelativo(ieri, "de", adesso), "gestern");
  assert.equal(tempoRelativo(ieri, "fr", adesso), "hier");
  assert.equal(tempoRelativo(ieri, "es", adesso), "ayer");
  assert.equal(tempoRelativo(ieri, "nl", adesso), "gisteren");
  // e nessuna di loro deve più somigliare all'inglese
  const inglese = tempoRelativo(ieri, "en", adesso);
  for (const lingua of ["de", "fr", "es", "nl", "pl", "el"]) {
    assert.notEqual(
      tempoRelativo(ieri, lingua, adesso),
      inglese,
      `${lingua} sta ancora rispondendo in inglese`,
    );
  }
});

test("una lingua che Intl non conosce non lascia la pagina bianca", () => {
  const adesso = new Date("2026-08-08T12:00:00Z");
  const prima = new Date("2026-08-08T10:00:00Z");
  // `zz-Nope` non è un tag valido: senza la rete alzerebbe RangeError.
  assert.equal(tempoRelativo(prima, "zz-Nope-!!", adesso), "2 hours ago");
});

test("una data illeggibile non stampa «Invalid Date»", () => {
  assert.equal(tempoRelativo("non è una data", "it", new Date()), "");
  assert.equal(tempoRelativo(Number.NaN, "it", new Date()), "");
});

test("accetta la stringa che arriva dall'API, non solo un Date", () => {
  // `updatedAt` arriva dal database come stringa ISO: è il caso reale.
  const adesso = new Date("2026-08-08T12:00:00Z");
  assert.equal(tempoRelativo("2026-08-08T09:00:00.000Z", "it", adesso), "3 ore fa");
});
