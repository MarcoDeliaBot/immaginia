// Prove del CORPO DELLA SCHEDA (30/7).
//
// Ognuna di queste regole, sbagliata, non da' un errore: da' una bacheca che
// mente. Una lista vuota al 100%, una scadenza rossa su un lavoro finito,
// un'etichetta che finisce nel database e poi non si disegna. Sono i difetti
// che si scoprono quando qualcuno ha gia' preso una decisione sbagliata
// guardando lo schermo.
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  COPERTINE,
  ETICHETTE,
  SFONDI,
  avanzamento,
  commutaEtichetta,
  copertinaValida,
  etichettaPerId,
  leggiEtichette,
  scriviEtichette,
  sfondoPerId,
  statoScadenza,
  testoValido,
  ATTESA_AVVISO_MS,
  MAX_ASSEGNATI,
  commutaAssegnato,
  iniziali,
  leggiAssegnati,
  puoAvvisare,
  scriviAssegnati,
} from "../src/features/board/board-card";

// ═══ ETICHETTE ════════════════════════════════════════════════════════════

test("un'etichetta che non esiste non si legge", () => {
  // Arriverebbe da una versione futura o da una scrittura a mano: disegnarla
  // vorrebbe dire una pastiglia senza colore e senza nome.
  assert.deepEqual(leggiEtichette("verde,inventata,blu"), ["verde", "blu"]);
});

test("niente doppioni, e niente da una stringa vuota", () => {
  assert.deepEqual(leggiEtichette("verde,verde"), ["verde"]);
  assert.deepEqual(leggiEtichette(""), []);
  assert.deepEqual(leggiEtichette("   "), []);
  assert.deepEqual(leggiEtichette(null), []);
  assert.deepEqual(leggiEtichette(42), []);
});

test("gli spazi intorno non contano", () => {
  assert.deepEqual(leggiEtichette(" verde , blu "), ["verde", "blu"]);
});

test("si scrive nell'ordine dell'elenco, non in quello dei clic", () => {
  // Cosi' due schede con le stesse etichette le mostrano nello stesso ordine:
  // senza, la stessa coppia sembrerebbe diversa su due schede.
  assert.equal(scriviEtichette(["blu", "verde"]), "verde,blu");
  assert.equal(scriviEtichette(["verde", "blu"]), "verde,blu");
});

test("scrivere e rileggere non cambia niente", () => {
  const ids = ["verde", "rosso", "blu"];
  assert.deepEqual(leggiEtichette(scriviEtichette(ids)), ["verde", "rosso", "blu"]);
});

test("quello che non e' un elenco non scrive niente", () => {
  assert.equal(scriviEtichette(null), "");
  assert.equal(scriviEtichette("verde"), "");
});

test("commutare accende e spegne", () => {
  assert.deepEqual(commutaEtichetta([], "verde"), ["verde"]);
  assert.deepEqual(commutaEtichetta(["verde"], "verde"), []);
  assert.deepEqual(commutaEtichetta(["verde"], "blu"), ["verde", "blu"]);
});

test("ogni etichetta ha nome e due colori dichiarati", () => {
  // Il colore del testo e' SCRITTO, non calcolato dallo sfondo: su giallo il
  // bianco non si legge, e una regola automatica sbaglia proprio li'.
  for (const e of ETICHETTE) {
    assert.ok(e.nome.length > 2, e.id);
    assert.match(e.bg, /^#[0-9a-f]{6}$/);
    assert.match(e.fg, /^#[0-9a-f]{6}$/);
    assert.equal(etichettaPerId(e.id)?.nome, e.nome);
  }
});

test("le copertine sono le stesse etichette piu' «nessuna»", () => {
  // Due tavolozze separate diventerebbero due tavolozze diverse.
  assert.equal(COPERTINE[0], "");
  assert.deepEqual([...COPERTINE].slice(1), ETICHETTE.map((e) => e.id));
  assert.equal(copertinaValida("verde"), "verde");
  assert.equal(copertinaValida("inventato"), null);
  assert.equal(copertinaValida(""), null);
  assert.equal(copertinaValida(null), null);
});

// ═══ SFONDI ═══════════════════════════════════════════════════════════════

test("uno sfondo sconosciuto ricade sul primo, non su niente", () => {
  assert.equal(sfondoPerId("blu").id, "blu");
  assert.equal(sfondoPerId("inventato").id, SFONDI[0].id);
  assert.equal(sfondoPerId(null).id, SFONDI[0].id);
});

test("ogni sfondo dichiara se il testo sopra va in chiaro", () => {
  for (const s of SFONDI) {
    assert.equal(typeof s.scuro, "boolean", s.id);
    assert.ok(s.css.includes("gradient"), s.id);
  }
});

// ═══ AVANZAMENTO ══════════════════════════════════════════════════════════

test("UNA LISTA VUOTA E' A ZERO, NON AL CENTO PER CENTO", () => {
  // «0/0 · 100%» direbbe che una cosa mai iniziata e' finita.
  assert.deepEqual(avanzamento([]), { fatte: 0, totale: 0, perc: 0 });
});

const voce = (fatta: boolean, i: number) => ({ id: `v${i}`, testo: "x", fatta, posizione: i });

test("si conta quello che e' spuntato", () => {
  assert.deepEqual(avanzamento([voce(true, 0), voce(false, 1)]), {
    fatte: 1,
    totale: 2,
    perc: 50,
  });
  assert.deepEqual(avanzamento([voce(true, 0), voce(true, 1)]), {
    fatte: 2,
    totale: 2,
    perc: 100,
  });
});

test("la percentuale e' intera: «33.333%» non si legge", () => {
  const p = avanzamento([voce(true, 0), voce(false, 1), voce(false, 2)]).perc;
  assert.equal(p, 33);
  assert.equal(Number.isInteger(p), true);
});

// ═══ SCADENZE ═════════════════════════════════════════════════════════════

const ORA = new Date("2026-07-30T12:00:00Z").getTime();
const fra = (ms: number) => new Date(ORA + ms);
const GIORNO = 24 * 60 * 60 * 1000;

test("senza scadenza non si dice niente", () => {
  assert.equal(statoScadenza(null, false, ORA), "nessuna");
  assert.equal(statoScadenza(undefined, false, ORA), "nessuna");
});

test("una data non valida vale come nessuna data", () => {
  assert.equal(statoScadenza(new Date("boh"), false, ORA), "nessuna");
});

test("i quattro momenti", () => {
  assert.equal(statoScadenza(fra(10 * GIORNO), false, ORA), "lontana");
  assert.equal(statoScadenza(fra(2 * GIORNO), false, ORA), "vicina");
  assert.equal(statoScadenza(fra(3 * 60 * 60 * 1000), false, ORA), "oggi");
  assert.equal(statoScadenza(fra(-GIORNO), false, ORA), "scaduta");
});

test("COMPLETATA VINCE SU SCADUTA: una cosa finita in ritardo e' finita", () => {
  // Lasciarla rossa in eterno insegna a ignorare il rosso.
  assert.equal(statoScadenza(fra(-10 * GIORNO), true, ORA), "completata");
  assert.equal(statoScadenza(null, true, ORA), "completata");
});

test("l'istante arriva da fuori: la funzione non guarda l'orologio", () => {
  // E' anche il motivo per cui si puo' misurare: con `Date.now()` dentro,
  // queste prove sarebbero legate al giorno in cui girano.
  const d = fra(2 * GIORNO);
  assert.equal(statoScadenza(d, false, ORA), "vicina");
  assert.equal(statoScadenza(d, false, ORA + 5 * GIORNO), "scaduta");
});

// ═══ TESTI ════════════════════════════════════════════════════════════════

test("i testi si tagliano alla misura e si ripuliscono", () => {
  assert.equal(testoValido("  ciao  ", 10), "ciao");
  assert.equal(testoValido("a".repeat(50), 10), "a".repeat(10));
  assert.equal(testoValido(null, 10), "");
  assert.equal(testoValido(12, 10), "");
});

// ═══ CHI SI OCCUPA DELLA SCHEDA (v30) ═════════════════════════════════════

const MEMBRI = ["u1", "u2", "u3"];

test("SI ASSEGNA SOLO CHI E' DAVVERO MEMBRO DELLA BACHECA", () => {
  // Qualcuno tolto dalla bacheca resterebbe scritto sulla scheda, e
  // continueremmo a mandargli le mail di un lavoro a cui non ha piu' accesso.
  assert.deepEqual(leggiAssegnati("u1,u9,u2", MEMBRI), ["u1", "u2"]);
  assert.deepEqual(leggiAssegnati("u9", MEMBRI), []);
});

test("niente doppioni fra gli assegnati", () => {
  assert.deepEqual(leggiAssegnati("u1,u1,u2", MEMBRI), ["u1", "u2"]);
});

test("oltre il massimo si taglia in lettura", () => {
  const tanti = ["a", "b", "c", "d", "e", "f", "g"];
  assert.equal(leggiAssegnati(tanti.join(","), tanti).length, MAX_ASSEGNATI);
});

test("commutare aggiunge e toglie, e si ferma al massimo", () => {
  assert.deepEqual(commutaAssegnato([], "u1"), ["u1"]);
  assert.deepEqual(commutaAssegnato(["u1"], "u1"), []);
  const pieno = ["a", "b", "c", "d", "e"];
  // Torna LO STESSO array: chi chiama se ne accorge e lo dice, invece di far
  // sparire un clic in silenzio.
  assert.equal(commutaAssegnato(pieno, "f"), pieno);
  assert.deepEqual(commutaAssegnato(pieno, "a"), ["b", "c", "d", "e"]);
});

test("scrivere filtra come leggere", () => {
  assert.equal(scriviAssegnati(["u1", "u9"], MEMBRI), "u1");
  assert.equal(scriviAssegnati("u1", MEMBRI), "");
  assert.equal(scriviAssegnati(null, MEMBRI), "");
});

test("le iniziali non sono mai vuote", () => {
  assert.equal(iniziali("Marco D'Elia", "m@x.it"), "MD");
  assert.equal(iniziali("", "marco.delia@gmail.com"), "MD");
  assert.equal(iniziali("Marco", ""), "MA");
  assert.equal(iniziali("", ""), "?");
});

// ═══ L'AVVISO NON SI RIPETE ═══════════════════════════════════════════════

test("senza nessun assegnato non si avvisa nessuno", () => {
  assert.equal(puoAvvisare([], null, ORA), false);
});

test("la prima volta si manda", () => {
  assert.equal(puoAvvisare(["u1"], null, ORA), true);
});

test("DIECI CLIC NON SONO DIECI MAIL", () => {
  // E' cosi' che un avviso utile diventa una ragione per mettere il mittente
  // fra lo spam.
  const appena = new Date(ORA - 60 * 1000);
  assert.equal(puoAvvisare(["u1"], appena, ORA), false);
});

test("dopo un'ora si puo' rimandare", () => {
  const vecchio = new Date(ORA - ATTESA_AVVISO_MS - 1);
  assert.equal(puoAvvisare(["u1"], vecchio, ORA), true);
});

test("una data d'invio non valida non blocca per sempre", () => {
  assert.equal(puoAvvisare(["u1"], new Date("boh"), ORA), true);
});
