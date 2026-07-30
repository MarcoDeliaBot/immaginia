// Prove della REGOLA CHE DECIDE CHI ENTRA (30/7).
//
// Il difetto che queste prove chiudono: fino a oggi l'accesso guardava solo la
// data di fine periodo, e Stripe quella data la SPOSTA IN AVANTI anche quando
// il rinnovo fallisce. Risultato: chi non pagava teneva il Pro per tutto il
// periodo non pagato. Non si vedeva perche' la beta e' aperta a tutti — si
// sarebbe visto il giorno della chiusura, cioe' il giorno in cui contava.
//
// Marco, 30/7: «tre giorni di tolleranza e blocco morbido».
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  DAY_IN_MS,
  GIORNI_TOLLERANZA,
  eNonPagato,
  permessiAbbonamento,
  statoAbbonamento,
} from "../src/features/subscriptions/lib";

const ORA = Date.UTC(2026, 6, 30, 12, 0, 0);
const giorni = (n: number) => n * DAY_IN_MS;

/** Un abbonamento come lo tiene il database. Si sovrascrive quel che serve. */
const abb = (p: Partial<Record<string, unknown>> = {}) =>
  ({
    id: "s1",
    userId: "u1",
    subscriptionId: "sub_1",
    customerId: "cus_1",
    priceId: "prod_1",
    status: "active",
    currentPeriodEnd: new Date(ORA + giorni(20)),
    createdAt: new Date(ORA - giorni(400)),
    updatedAt: new Date(ORA - giorni(20)),
    ...p,
    // Il cast serve perche' qui si costruiscono anche righe DEFORMI apposta —
    // `status: null`, `updatedAt: null` — che sono proprio i casi che il
    // database puo' contenere e che la regola deve reggere.
  }) as unknown as Parameters<typeof statoAbbonamento>[0];

// ═══ CHI PAGA ═════════════════════════════════════════════════════════════

test("chi ha pagato ed e' dentro il periodo e' attivo", () => {
  assert.equal(statoAbbonamento(abb(), ORA), "attivo");
});

test("chi non ha mai avuto un abbonamento e' scaduto", () => {
  assert.equal(statoAbbonamento(undefined, ORA), "scaduto");
  assert.equal(statoAbbonamento(null, ORA), "scaduto");
  assert.equal(statoAbbonamento(abb({ priceId: null }), ORA), "scaduto");
  assert.equal(statoAbbonamento(abb({ currentPeriodEnd: null }), ORA), "scaduto");
});

test("il periodo finito senza rinnovo scade, con un giorno di respiro", () => {
  // Il giorno di grazia esisteva gia' e resta: copre lo scarto fra il momento
  // in cui Stripe incassa e il momento in cui ce lo dice.
  assert.equal(statoAbbonamento(abb({ currentPeriodEnd: new Date(ORA - giorni(0.5)) }), ORA), "attivo");
  assert.equal(statoAbbonamento(abb({ currentPeriodEnd: new Date(ORA - giorni(2)) }), ORA), "scaduto");
});

// ═══ IL DIFETTO CHE QUESTE PROVE ESISTONO PER CHIUDERE ════════════════════

test("IL BUCO: periodo spostato in avanti ma NON pagato non da' accesso pieno", () => {
  // E' esattamente cio' che Stripe manda su un rinnovo fallito: la data e' nel
  // futuro (l'ha avanzata lui) e lo stato dice `past_due`. Prima di oggi questo
  // caso rispondeva «attivo» per un intero periodo di fatturazione.
  const rinnovoFallito = abb({
    status: "past_due",
    currentPeriodEnd: new Date(ORA + giorni(30)),
    updatedAt: new Date(ORA - giorni(5)),
  });
  assert.notEqual(statoAbbonamento(rinnovoFallito, ORA), "attivo");
  assert.equal(statoAbbonamento(rinnovoFallito, ORA), "scaduto");
});

test("tutti gli stati in cui i soldi non sono arrivati sono riconosciuti", () => {
  for (const s of ["past_due", "unpaid", "incomplete"]) {
    assert.equal(eNonPagato(s), true, s);
  }
  for (const s of ["active", "trialing", "canceled", "", null, undefined, 7]) {
    assert.equal(eNonPagato(s), false, String(s));
  }
});

// ═══ I TRE GIORNI ═════════════════════════════════════════════════════════

test("dentro i tre giorni dal guasto e' «in ritardo», non fuori", () => {
  const appena = abb({ status: "past_due", updatedAt: new Date(ORA - giorni(1)) });
  assert.equal(statoAbbonamento(appena, ORA), "in-ritardo");
});

test("il confine dei tre giorni e' esatto, e si puo' provare", () => {
  const alConfine = abb({ status: "past_due", updatedAt: new Date(ORA - giorni(GIORNI_TOLLERANZA)) });
  assert.equal(statoAbbonamento(alConfine, ORA), "scaduto", "al terzo giorno pieno e' fuori");
  const unSoffioPrima = abb({
    status: "past_due",
    updatedAt: new Date(ORA - giorni(GIORNI_TOLLERANZA) + 1_000),
  });
  assert.equal(statoAbbonamento(unSoffioPrima, ORA), "in-ritardo");
});

test("senza la data del guasto non si regala tolleranza", () => {
  // Una riga scritta a mano, o arrivata da una versione precedente del codice,
  // non deve valere come «appena successo»: la tolleranza si concede a chi
  // sappiamo QUANDO ha avuto il problema.
  assert.equal(statoAbbonamento(abb({ status: "past_due", updatedAt: null }), ORA), "scaduto");
});

// ═══ CHI CANCELLA ═════════════════════════════════════════════════════════

test("chi cancella tiene il periodo che ha gia' pagato", () => {
  // `canceled` NON sta fra gli stati non pagati apposta: chi disdice ha pagato
  // fino a una data, e fino a quella data e' cliente a tutti gli effetti.
  const disdetto = abb({ status: "canceled", currentPeriodEnd: new Date(ORA + giorni(10)) });
  assert.equal(statoAbbonamento(disdetto, ORA), "attivo");
});

test("la cancellazione immediata revoca subito", () => {
  // Il webhook porta indietro `currentPeriodEnd` proprio per questo (16/7).
  const revocato = abb({ status: "canceled", currentPeriodEnd: new Date(ORA - giorni(1.1)) });
  assert.equal(statoAbbonamento(revocato, ORA), "scaduto");
});

// ═══ IL BLOCCO MORBIDO ════════════════════════════════════════════════════

test("in ritardo si apre e si scarica, non si crea", () => {
  const p = permessiAbbonamento("in-ritardo");
  assert.equal(p.puoAprire, true, "deve poter riprendere il lavoro gia' fatto");
  assert.equal(p.puoCreare, false, "ma non cominciarne di nuovo");
  assert.equal(p.active, false, "e non e' un abbonato attivo");
});

test("attivo puo' tutto, scaduto niente di Pro", () => {
  const a = permessiAbbonamento("attivo");
  assert.deepEqual([a.active, a.puoAprire, a.puoCreare], [true, true, true]);
  const s = permessiAbbonamento("scaduto");
  assert.deepEqual([s.active, s.puoAprire, s.puoCreare], [false, false, false]);
});
