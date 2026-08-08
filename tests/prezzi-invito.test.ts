// Prove dei PREZZI e del CODICE INVITO RICORDATO (30/7).
//
// Due cose che sbagliate non danno errore: un prezzo scritto in tre posti che
// diventa tre prezzi diversi, e un codice invito che si perde fra il clic e
// l'iscrizione — facendo funzionare «porta un amico» solo per chi si iscrive
// nello stesso istante, cioe' quasi nessuno.
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  CANVA_PRO_ANNO,
  COSA_C_E_NEL_PRO,
  COSA_RESTA_GRATIS,
  POSTI_PROMO,
  PREZZO_ANNO,
  PREZZO_MESE,
  PREZZO_PROMO,
  euro,
  mesiRegalati,
  scontoSuCanva,
  statoPromo,
  PREZZO_PROMO_ANNO,
  PREZZO_MESE_RINNOVO,
  PREZZO_ANNO_RINNOVO,
} from "../src/features/prezzi/prezzi";
import {
  VALIDITA_INVITO_MS,
  daRicordare,
  invitoDaQuery,
  invitoValido,
} from "../src/features/premi/invito-ricordato";

// ═══ PREZZI ═══════════════════════════════════════════════════════════════

test("i prezzi sono quelli decisi da Marco il 30/7", () => {
  assert.equal(PREZZO_MESE, 7.9);
  assert.equal(PREZZO_ANNO, 79);
  assert.equal(PREZZO_PROMO, 5.9);
  assert.equal(POSTI_PROMO, 500);
});

test("IN ITALIANO IL DECIMALE E' UNA VIRGOLA", () => {
  assert.equal(euro(7.9), "7,90");
  assert.equal(euro(5.9), "5,90");
  assert.equal(euro(79), "79");
  assert.equal(euro(110), "110");
});

test("i mesi regalati si arrotondano PER DIFETTO", () => {
  // Promettere due mesi e darne uno e mezzo trasforma uno sconto vero in una
  // piccola bugia. 7,90 x 12 = 94,80; meno 79 fa 15,80, cioe' DUE mesi esatti —
  // il primo conto che avevo scritto qui diceva «uno» ed era sbagliato.
  // ⚠️ La coppia si scrive, non si eredita: l'8/8 la firma ha perso i valori
  // predefiniti perche' il paywall la chiamava cosi' confrontando il mensile
  // PROMOZIONALE con l'annuale ORDINARIO — «2 mesi in regalo» su una coppia
  // che non esisteva in nessun listino.
  assert.equal(mesiRegalati(PREZZO_MESE, PREZZO_ANNO), 2);
  // E la promozione dei primi 500 regala i suoi due mesi sulla SUA coppia:
  // 5,90 x 12 = 70,80; meno 59 fa 11,80, cioe' due mesi esatti.
  assert.equal(mesiRegalati(PREZZO_PROMO, PREZZO_PROMO_ANNO), 2);
  // E il rinnovo ordinario, il gradino che prima non esisteva: 8,90 x 12 =
  // 106,80; meno 89 fa 17,80 → due.
  assert.equal(mesiRegalati(PREZZO_MESE_RINNOVO, PREZZO_ANNO_RINNOVO), 2);
  // E con un prezzo che non torna tondo si arrotonda per DIFETTO davvero:
  // 9 x 12 = 108, meno 100 fa 8, cioe' 0,88 mesi → zero.
  assert.equal(mesiRegalati(9, 100), 0);
  assert.equal(mesiRegalati(10, 100), 2);
});

test("il confronto con Canva usa il listino ITALIANO", () => {
  // Col listino in dollari il 30/7 avevo concluso che 9,90 era «meta' di
  // Canva», mentre ci avrebbe messi SOPRA.
  assert.equal(CANVA_PRO_ANNO, 110);
  assert.equal(scontoSuCanva(), 28);
  assert.ok(PREZZO_ANNO < CANVA_PRO_ANNO, "il nostro annuale deve stare sotto");
});

test("LA PROMOZIONE FINISCE DAVVERO", () => {
  // Senza fine, il prezzo di lancio DIVENTA il prezzo e alzarlo sembra un
  // rincaro.
  // ⚠️ ADESSO SI GUARDANO TUTTI E DUE I PREZZI, ed e' il motivo per cui la
  // forma e' cambiata l'8/8. Prima c'era un solo `prezzo` mensile: i 59 EUR
  // all'anno dei primi 500 — meta' dell'offerta di lancio — non avevano nessun
  // posto dove stare, e infatti nessuna superficie li mostrava. Un tipo troppo
  // stretto non e' un dettaglio: e' una parte di prodotto che non si puo'
  // esprimere.
  const promo = { mensileCent: 590, annualeCent: 5_900 };
  const pieno = { mensileCent: 790, annualeCent: 7_900 };
  assert.deepEqual(statoPromo(0), { attiva: true, rimasti: 500, ...promo });
  assert.deepEqual(statoPromo(499), { attiva: true, rimasti: 1, ...promo });
  // Finiti i posti si passa al listino ordinario del primo anno, non al
  // rinnovo: chi arriva 501esimo paga 7,90, non 8,90.
  assert.deepEqual(statoPromo(500), { attiva: false, rimasti: 0, ...pieno });
  assert.deepEqual(statoPromo(9999), { attiva: false, rimasti: 0, ...pieno });
});

test("un conteggio assurdo chiude la promozione invece di riaprirla", () => {
  // Nel dubbio si fa pagare il prezzo pieno: sbagliare al ribasso regala
  // abbonamenti, sbagliare al rialzo si corregge con una mail.
  assert.equal(statoPromo(NaN).attiva, false);
  assert.equal(statoPromo(-5).rimasti, 500);
});

test("si dice cosa c'e' nel Pro e cosa resta gratis", () => {
  // Dire cosa resta gratis e' la cosa che ci distingue: chi legge solo la
  // lista del Pro pensa che senza non si faccia niente.
  assert.ok(COSA_C_E_NEL_PRO.length >= 5);
  assert.ok(COSA_RESTA_GRATIS.length >= 3);
  for (const r of [...COSA_C_E_NEL_PRO, ...COSA_RESTA_GRATIS]) {
    assert.ok(r.length > 15, r);
  }
});

// ═══ IL CODICE INVITO CHE SI RICORDA ══════════════════════════════════════

test("il codice si legge dalla query, in due forme", () => {
  assert.equal(invitoDaQuery("?invito=ABCDEFG"), "ABCDEFG");
  assert.equal(invitoDaQuery("?ref=ABCDEFG"), "ABCDEFG");
  assert.equal(invitoDaQuery("invito=abcdefg"), "ABCDEFG");
});

test("quello che non ha la forma giusta non si ricorda", () => {
  // Scrivere spazzatura nello storage vorrebbe dire riprovarla a ogni
  // caricamento della pagina.
  assert.equal(invitoDaQuery("?invito=xx"), null);
  assert.equal(invitoDaQuery("?invito=ABCDEF0"), null, "0 non e' nell'alfabeto");
  assert.equal(invitoDaQuery(""), null);
});

const ORA = new Date("2026-07-30T12:00:00Z").getTime();

test("un codice appena ricordato si rilegge", () => {
  assert.equal(invitoValido(daRicordare("ABCDEFG", ORA), ORA), "ABCDEFG");
});

test("UN CODICE DI SEI MESI FA NON E' UN INVITO: E' UN RESIDUO", () => {
  const vecchio = daRicordare("ABCDEFG", ORA - VALIDITA_INVITO_MS - 1);
  assert.equal(invitoValido(vecchio, ORA), null);
  // Al limite esatto vale ancora: la scadenza e' «oltre», non «a partire da».
  assert.equal(invitoValido(daRicordare("ABCDEFG", ORA - VALIDITA_INVITO_MS), ORA), "ABCDEFG");
});

test("niente di quello che si legge dallo storage puo' far esplodere la pagina", () => {
  for (const spazzatura of ["", "{", "null", '{"codice":"xx"}', '{"codice":"ABCDEFG"}', "[]", 42]) {
    assert.equal(invitoValido(spazzatura, ORA), null, String(spazzatura));
  }
});
