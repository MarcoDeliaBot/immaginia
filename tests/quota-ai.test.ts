import assert from "node:assert/strict";
import test from "node:test";

import {
  OPERAZIONI_CARE,
  QUOTA_GIORNALIERA,
  consumaQuota,
  giornoDi,
  meseDi,
  quotaMensile,
  statoQuota,
  statoQuotaGiorno,
} from "../src/features/ai/quota";
import { QUOTE } from "../src/features/prezzi/listino";

// ─────────────────────────────────────────────────────────────────────────────
// LA QUOTA AI (voce 88, 8/8)
//
// Fino all'8/8 chi paga e chi non paga avevano lo stesso trattamento. Queste
// prove coprono le tre cose che, sbagliate, si vedono come un torto e non come
// un difetto:
//
//   · il blocco e la barra devono dire **lo stesso numero** — se divergono,
//     chi guarda non pensa «c'è un errore», pensa che gli sia stato tolto
//     qualcosa;
//   · il conto non deve mai andare sotto zero né sopra il cento;
//   · e le operazioni che costano poco non devono consumare la quota di quelle
//     che costano.
// ─────────────────────────────────────────────────────────────────────────────

test("i tre piani hanno tre quote diverse, e crescono", () => {
  // È la voce nella sua forma più corta: se questa cade, il Pro non offre più
  // la cosa che la pagina dei prezzi gli attribuisce.
  assert.ok(quotaMensile("gratis") < quotaMensile("pro"));
  assert.ok(quotaMensile("pro") < quotaMensile("ultra"));
  assert.equal(quotaMensile("gratis"), QUOTE.gratis.aiMese);
});

test("consumano quota solo le operazioni care", () => {
  for (const cara of OPERAZIONI_CARE) assert.ok(consumaQuota(cara));
  // Il testo costa una frazione: restringerlo darebbe fastidio senza far
  // risparmiare niente. È una scelta, e questa riga la difende.
  for (const gratuita of ["translate", "write-text", "magic-design", "deck-outline", "diagramma"]) {
    assert.ok(!consumaQuota(gratuita), gratuita);
  }
  assert.ok(!consumaQuota(""));
});

test("all'inizio del mese la barra è a zero e non blocca niente", () => {
  const s = statoQuota(0, "gratis");
  assert.equal(s.usate, 0);
  assert.equal(s.restanti, QUOTE.gratis.aiMese);
  assert.equal(s.percentuale, 0);
  assert.equal(s.esaurita, false);
});

test("⚠️ il blocco scatta esattamente quando la barra arriva a cento", () => {
  // Il caso che rovina la giornata a qualcuno: la barra dice «te ne resta una»
  // e il pulsante risponde «hai finito». Le due risposte vengono dalla stessa
  // funzione proprio per questo, e qui si prova che restino d'accordo.
  const quota = quotaMensile("pro");
  const ultima = statoQuota(quota - 1, "pro");
  assert.equal(ultima.esaurita, false);
  assert.equal(ultima.restanti, 1);
  const finita = statoQuota(quota, "pro");
  assert.equal(finita.esaurita, true);
  assert.equal(finita.restanti, 0);
  assert.equal(finita.percentuale, 100);
});

test("oltre il limite non si va sotto zero né sopra cento", () => {
  // Un contatore può superare la quota: due richieste in parallelo passano
  // tutte e due il controllo prima che l'altra abbia scritto. Non è un
  // difetto da nascondere, è un caso da mostrare bene.
  const s = statoQuota(quotaMensile("gratis") + 25, "gratis");
  assert.equal(s.restanti, 0);
  assert.equal(s.percentuale, 100);
  assert.equal(s.esaurita, true);
});

test("un contatore storto sbaglia in favore di chi guarda", () => {
  // Se il conto arriva rotto, il verso in cui sbagliare è uno solo: non
  // bloccare qualcuno per un dato che non sappiamo leggere.
  for (const brutto of [-5, Number.NaN, Number.POSITIVE_INFINITY]) {
    const s = statoQuota(brutto, "pro");
    assert.equal(s.usate, 0, String(brutto));
    assert.equal(s.esaurita, false, String(brutto));
  }
  // E i decimali si troncano: 2,9 operazioni non esistono.
  assert.equal(statoQuota(2.9, "pro").usate, 2);
});

test("il mese si scrive in UTC, non nell'ora di chi guarda", () => {
  // ⚠️ Il contatore lo scrive il server e lo legge il browser. Con l'ora
  // locale, il primo del mese ci sarebbe una finestra in cui i due non sono
  // d'accordo su quale mese sia: la barra direbbe un numero e il blocco un
  // altro. Stessa famiglia degli orologi delle date (voce 82).
  assert.equal(meseDi(new Date("2026-08-08T22:30:00Z")), "2026-08");
  // Le 00:30 del primo settembre a Roma sono ancora agosto in UTC: il mese
  // deve seguire il server, che è chi scrive.
  assert.equal(meseDi(new Date("2026-08-31T23:30:00Z")), "2026-08");
  assert.equal(meseDi(new Date("2026-09-01T00:30:00Z")), "2026-09");
  // E gennaio ha lo zero davanti, altrimenti «2026-1» e «2026-10» si
  // ordinerebbero al contrario in una query.
  assert.equal(meseDi(new Date("2026-01-05T12:00:00Z")), "2026-01");
});

// ── VOCE 162 / LETTERA 217: IL TETTO GIORNALIERO, DOPO QUELLO MENSILE ────────
// Il mese ferma il costo; il giorno ferma l'abuso. Le prove qui sotto
// congelano i numeri decisi il 17/8: se qualcuno li tocca, queste righe
// chiedono perché — non è un numero qualunque, è quello che la pagina dei
// prezzi promette a chi la legge.

test("i tetti giornalieri sono quelli decisi il 17/8, e Ultra non ne ha", () => {
  assert.equal(QUOTA_GIORNALIERA.gratis, 5);
  assert.equal(QUOTA_GIORNALIERA.pro, 25);
  // Ultra paga per non incontrare mai il muro in un giorno di lavoro vero:
  // il tetto mensile basta.
  assert.equal(QUOTA_GIORNALIERA.ultra, null);
});

test("il tetto giornaliero ferma al numero giusto, e non va sotto zero", () => {
  // A quattro su cinque si può ancora; alla quinta no, e non scende di più.
  assert.equal(statoQuotaGiorno(4, "gratis").restanti, 1);
  assert.equal(statoQuotaGiorno(4, "gratis").esaurita, false);
  const piena = statoQuotaGiorno(5, "gratis");
  assert.equal(piena.restanti, 0);
  assert.equal(piena.esaurita, true);
  // Il nono tentativo su cinque non produce «-4 restanti»: lo stesso verso
  // giusto di `statoQuota` (voce 88).
  assert.equal(statoQuotaGiorno(9, "gratis").restanti, 0);
  // Il Pro ha il suo numero, non quello del gratis.
  assert.equal(statoQuotaGiorno(5, "pro").esaurita, false);
  assert.equal(statoQuotaGiorno(25, "pro").esaurita, true);
});

test("chi non ha tetto giornaliero non incontra mai il blocco del giorno", () => {
  const s = statoQuotaGiorno(999, "ultra");
  assert.equal(s.quota, null);
  assert.equal(s.restanti, null);
  assert.equal(s.esaurita, false);
});

test("il giorno si scrive in UTC, stessa legge del mese", () => {
  // Le 00:30 del 12 settembre a Roma sono ancora l'11 settembre in UTC: se
  // il contatore e il blocco non usassero la stessa chiave, uno dei due
  // conterebbe su un giorno che l'altro non vede.
  assert.equal(giornoDi(new Date("2026-09-11T22:30:00Z")), "2026-09-11");
  assert.equal(giornoDi(new Date("2026-09-01T00:30:00Z")), "2026-09-01");
  // E lo zero davanti, perché «2026-9-1» non si ordina come «2026-10-1».
  assert.equal(giornoDi(new Date("2026-09-05T12:00:00Z")), "2026-09-05");
});
