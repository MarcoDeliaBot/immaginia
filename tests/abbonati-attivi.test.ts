// Prove del conteggio degli abbonati attivi (10/8) — le tre situazioni che
// Marco ha chiesto esplicitamente prima del rapporto finale.
//
// Perché contano: da questo numero dipende la **capacità** del prodotto (bacino
// gratuito + spazio e operazioni vendute a chi paga). Se il conto sbaglia in su
// apriamo capacità che nessuno ha comprato; se sbaglia in giù blocchiamo
// qualcuno che ha pagato. E sono tutte e tre regole che riguardano il **tempo**,
// cioè la classe di difetti che non si vede finché non è passato il tempo.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { contaAttivi, type RigaAbbonamento } from "@/lib/server/abbonati-attivi";
import { GIORNI_TOLLERANZA } from "@/features/subscriptions/lib";
import { capacitaTotale } from "@/features/storage/capacita";
import { SPAZIO_PRO, SPAZIO_ULTRA } from "@/features/storage/quota";

const GIORNO = 24 * 60 * 60 * 1000;
const ORA = Date.UTC(2026, 7, 10, 12, 0, 0);

/** Un ambiente finto con gli otto prezzi, così `pianoDaPrezzoIn` riconosce. */
const ENV = {
  STRIPE_PRICE_PRO_MESE: "price_pro_mese",
  STRIPE_PRICE_PRO_ANNO: "price_pro_anno",
  STRIPE_PRICE_PRO_MESE_ANNO1: "price_pro_mese_a1",
  STRIPE_PRICE_PRO_ANNO_ANNO1: "price_pro_anno_a1",
  STRIPE_PRICE_PRO_MESE_PROMO: "price_pro_mese_promo",
  STRIPE_PRICE_PRO_ANNO_PROMO: "price_pro_anno_promo",
  STRIPE_PRICE_ULTRA_MESE: "price_ultra_mese",
  STRIPE_PRICE_ULTRA_ANNO: "price_ultra_anno",
} as unknown as NodeJS.ProcessEnv;

const riga = (r: Partial<RigaAbbonamento>): RigaAbbonamento => ({
  userId: "u1",
  priceId: "price_pro_mese",
  status: "active",
  currentPeriodEnd: new Date(ORA + 20 * GIORNO),
  updatedAt: new Date(ORA - GIORNO),
  ...r,
});

describe("un abbonato normale", () => {
  it("conta, e porta la sua capacità", () => {
    // Controllo positivo di tutto il file: se `contaAttivi` rispondesse sempre
    // zero, ogni prova qui sotto sarebbe verde per il motivo sbagliato.
    assert.deepEqual(contaAttivi([riga({})], ENV, ORA), { pro: 1, ultra: 0 });
    assert.equal(
      capacitaTotale(contaAttivi([riga({})], ENV, ORA)) -
        capacitaTotale({ pro: 0, ultra: 0 }),
      SPAZIO_PRO,
    );
  });
});

describe("⚠️ disdetta a fine periodo", () => {
  it("chi ha disdetto CONTA ancora, fino alla scadenza pagata", () => {
    // È la richiesta di Marco: «capacità e diritti restano fino alla scadenza
    // pagata». Su Stripe una disdetta «a fine periodo» lascia lo stato
    // `canceled` (o `active` con `cancel_at_period_end`) e la data intatta: il
    // periodo è stato pagato, e togliere la capacità il giorno della disdetta
    // vorrebbe dire riprendersi una cosa già venduta.
    const disdetto = riga({
      status: "canceled",
      currentPeriodEnd: new Date(ORA + 10 * GIORNO),
    });
    assert.deepEqual(contaAttivi([disdetto], ENV, ORA), { pro: 1, ultra: 0 });
  });

  it("e smette di contare il giorno dopo la scadenza, da solo", () => {
    // Nessuno deve ricordarsi di sottrarre: la capacità cala perché la data è
    // passata. C'è un giorno di grazia dichiarato in `statoAbbonamento`.
    const scaduto = riga({
      status: "canceled",
      currentPeriodEnd: new Date(ORA - 2 * GIORNO),
    });
    assert.deepEqual(contaAttivi([scaduto], ENV, ORA), { pro: 0, ultra: 0 });
  });

  it("il confine è la data, non lo stato scritto da Stripe", () => {
    // Stesso stato `canceled`, due date: la differenza la fa solo il tempo.
    const dentro = riga({ status: "canceled", currentPeriodEnd: new Date(ORA + 60_000) });
    const fuori = riga({ status: "canceled", currentPeriodEnd: new Date(ORA - 2 * GIORNO) });
    assert.equal(contaAttivi([dentro], ENV, ORA).pro, 1);
    assert.equal(contaAttivi([fuori], ENV, ORA).pro, 0);
  });
});

describe("⚠️ pagamento fallito e periodo di tolleranza", () => {
  it("durante la tolleranza NON porta capacità, e il motivo è che nemmeno la sua quota c'è più", () => {
    // ⚠️ Qui la risposta giusta non è quella «generosa», ed è una scelta
    // motivata: durante la tolleranza `pianoPagante` riporta la persona al
    // piano gratuito, quindi la sua quota personale è 500 MB. Tenerle
    // impegnati 25 GB di capacità vorrebbe dire riservare spazio che lei non
    // può usare — cioè togliere margine a tutti gli altri per niente.
    // Le due cose si muovono insieme, ed è questo che rende il conto coerente.
    const inRitardo = riga({
      status: "past_due",
      updatedAt: new Date(ORA - GIORNO), // dentro la tolleranza
      currentPeriodEnd: new Date(ORA + 20 * GIORNO),
    });
    assert.deepEqual(contaAttivi([inRitardo], ENV, ORA), { pro: 0, ultra: 0 });
  });

  it("e dopo la tolleranza resta fuori: il conto non torna indietro da solo", () => {
    const fuoriTolleranza = riga({
      status: "past_due",
      updatedAt: new Date(ORA - (GIORNI_TOLLERANZA + 1) * GIORNO),
      currentPeriodEnd: new Date(ORA + 20 * GIORNO),
    });
    assert.deepEqual(contaAttivi([fuoriTolleranza], ENV, ORA), { pro: 0, ultra: 0 });
  });

  it("⚠️ ma se il pagamento riesce, la capacità torna con lui", () => {
    // Il controllo positivo del caso qui sopra: senza questa riga «zero» sarebbe
    // una risposta che vale per tutto, e le due prove precedenti non direbbero
    // niente. Stripe rimette lo stato ad `active`, e il conto lo rivede.
    const rientrato = riga({
      status: "active",
      updatedAt: new Date(ORA - 60_000),
      currentPeriodEnd: new Date(ORA + 20 * GIORNO),
    });
    assert.deepEqual(contaAttivi([rientrato], ENV, ORA), { pro: 1, ultra: 0 });
  });
});

describe("⚠️ riabbonamento e cambio piano: mai due volte", () => {
  it("due righe per la stessa persona valgono UNA", () => {
    // La tabella `subscription` non ha un vincolo di unicità sull'utente: un
    // riabbonamento può lasciare la riga vecchia accanto a quella nuova. Senza
    // deduplica la stessa persona porterebbe capacità due volte — cioè 50 GB
    // impegnati per chi ne ha comprati 25.
    const vecchia = riga({
      userId: "u9",
      priceId: "price_pro_mese",
      updatedAt: new Date(ORA - 30 * GIORNO),
      currentPeriodEnd: new Date(ORA + 5 * GIORNO),
    });
    const nuova = riga({
      userId: "u9",
      priceId: "price_pro_mese",
      updatedAt: new Date(ORA - GIORNO),
      currentPeriodEnd: new Date(ORA + 30 * GIORNO),
    });
    assert.deepEqual(contaAttivi([vecchia, nuova], ENV, ORA), { pro: 1, ultra: 0 });
    // E l'ordine in cui arrivano non cambia niente.
    assert.deepEqual(contaAttivi([nuova, vecchia], ENV, ORA), { pro: 1, ultra: 0 });
  });

  it("un passaggio da Pro a Ultra sposta la persona, non la somma", () => {
    // ⚠️ Il caso che un contatore incrementale sbaglierebbe di sicuro: +1 Ultra
    // senza −1 Pro, e la capacità impegnata cresce di 125 GB invece di 75.
    const prima = riga({
      userId: "u7",
      priceId: "price_pro_mese",
      updatedAt: new Date(ORA - 10 * GIORNO),
    });
    const dopo = riga({
      userId: "u7",
      priceId: "price_ultra_mese",
      updatedAt: new Date(ORA - 60_000),
    });
    const attivi = contaAttivi([prima, dopo], ENV, ORA);
    assert.deepEqual(attivi, { pro: 0, ultra: 1 }, "la persona è UNA, e adesso è Ultra");
    assert.equal(
      capacitaTotale(attivi) - capacitaTotale({ pro: 0, ultra: 0 }),
      SPAZIO_ULTRA,
      "la capacità impegnata è quella di un Ultra, non Pro+Ultra",
    );
  });

  it("e un rinnovo non aggiunge niente: sposta solo la data", () => {
    // Il caso in cui un contatore incrementale andrebbe in deriva alla prima
    // riconsegna di Stripe: qui la stessa riga rinnovata resta una persona.
    const rinnovata = riga({
      userId: "u3",
      currentPeriodEnd: new Date(ORA + 40 * GIORNO),
      updatedAt: new Date(ORA - 60_000),
    });
    assert.deepEqual(contaAttivi([rinnovata], ENV, ORA), { pro: 1, ultra: 0 });
    assert.deepEqual(contaAttivi([rinnovata, rinnovata], ENV, ORA), { pro: 1, ultra: 0 });
  });

  it("persone diverse si sommano davvero", () => {
    // Controllo positivo della deduplica: se accorpasse per errore, questa
    // resterebbe a 1.
    const righe = [
      riga({ userId: "a" }),
      riga({ userId: "b" }),
      riga({ userId: "c", priceId: "price_ultra_anno" }),
    ];
    assert.deepEqual(contaAttivi(righe, ENV, ORA), { pro: 2, ultra: 1 });
  });

  it("una riga senza utente non conta, e non fa cadere il conto", () => {
    const righe = [riga({ userId: "" }), riga({ userId: "z" })];
    assert.deepEqual(contaAttivi(righe, ENV, ORA), { pro: 1, ultra: 0 });
    assert.deepEqual(contaAttivi([], ENV, ORA), { pro: 0, ultra: 0 });
  });
});
