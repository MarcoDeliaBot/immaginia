import assert from "node:assert/strict";
import test from "node:test";

import { NOMI_VARIABILI_PREZZO, VARIABILI_PREZZO } from "../src/features/prezzi/listino";
import type { Ambiente } from "../src/features/prezzi/listino-prezzi";
import {
  giriPerUnAnno,
  programmaDopoIlPrimoAnno,
} from "../src/features/prezzi/passaggio-fascia";

// ─────────────────────────────────────────────────────────────────────────────
// IL RINCARO DOPO DODICI MESI (8/8, blocco 4)
//
// Stripe non passa da un prezzo all'altro da solo. Le tre regole che contano
// sono qui, e sono tutte «non fare niente» — cioè il tipo di regola che si
// rompe senza accorgersene, perché rompendola non succede un errore: succede
// che a qualcuno arriva un rincaro che non doveva arrivare.
// ─────────────────────────────────────────────────────────────────────────────

const AMBIENTE: Ambiente = Object.fromEntries(
  NOMI_VARIABILI_PREZZO.map((n) => [n, `price_${n.toLowerCase()}`]),
);

const fascia = (
  piano: "pro" | "ultra",
  periodicita: "mensile" | "annuale",
  fase: "primi500" | "primoAnno" | "rinnovo",
) => ({ piano, periodicita, fase } as const);

test("⚠️ chi entra fra i primi 500 non riceve MAI un rincaro programmato", () => {
  // «Chi entra a 5,90 lo tiene per sempre» è scritto sulla pagina dei prezzi, ed
  // è una promessa contrattuale. Programmargli un passaggio sarebbe esattamente
  // l'inadempimento che quella frase esclude — e non lo scoprirebbe nessuno
  // finché non arriva la prima fattura più cara, dodici mesi dopo.
  assert.equal(programmaDopoIlPrimoAnno(AMBIENTE, fascia("pro", "mensile", "primi500")), null);
  assert.equal(programmaDopoIlPrimoAnno(AMBIENTE, fascia("pro", "annuale", "primi500")), null);
});

test("l'Ultra non ha aumenti programmati, e la pagina lo dice", () => {
  assert.equal(programmaDopoIlPrimoAnno(AMBIENTE, fascia("ultra", "mensile", "rinnovo")), null);
  assert.equal(programmaDopoIlPrimoAnno(AMBIENTE, fascia("ultra", "annuale", "rinnovo")), null);
  // anche chiedendoglielo con una fascia del Pro, che non gli appartiene
  assert.equal(programmaDopoIlPrimoAnno(AMBIENTE, fascia("ultra", "mensile", "primoAnno")), null);
});

test("chi è già al prezzo di rinnovo è arrivato: niente da programmare", () => {
  assert.equal(programmaDopoIlPrimoAnno(AMBIENTE, fascia("pro", "mensile", "rinnovo")), null);
  assert.equal(programmaDopoIlPrimoAnno(AMBIENTE, fascia("pro", "annuale", "rinnovo")), null);
});

test("⚠️ il mensile passa dopo DODICI giri, l'annuale dopo UNO", () => {
  // È l'errore che si fa a occhi chiusi: «dodici mesi» diventa `12` su
  // entrambi, e chi paga l'annuale si ritrova dodici ANNI al prezzo scontato.
  // È lo stesso sbaglio del premio in mesi applicato a una fattura annuale,
  // con un altro vestito.
  assert.equal(giriPerUnAnno("mensile"), 12);
  assert.equal(giriPerUnAnno("annuale"), 1);

  const m = programmaDopoIlPrimoAnno(AMBIENTE, fascia("pro", "mensile", "primoAnno"));
  assert.ok(m);
  assert.equal(m.giriPrimaFase, 12);
  assert.equal(m.fasi[0].giri, 12);

  const a = programmaDopoIlPrimoAnno(AMBIENTE, fascia("pro", "annuale", "primoAnno"));
  assert.ok(a);
  assert.equal(a.giriPrimaFase, 1);
  assert.equal(a.fasi[0].giri, 1);
});

test("le due fasi sono il prezzo giusto, nell'ordine giusto", () => {
  for (const periodicita of ["mensile", "annuale"] as const) {
    const p = programmaDopoIlPrimoAnno(AMBIENTE, fascia("pro", periodicita, "primoAnno"));
    assert.ok(p, `${periodicita}: nessun programma`);
    assert.equal(p.fasi.length, 2);
    assert.equal(
      p.fasi[0].priceId,
      AMBIENTE[VARIABILI_PREZZO.pro.primoAnno[periodicita]],
      `${periodicita}: la prima fase non è il prezzo del primo anno`,
    );
    assert.equal(
      p.fasi[1].priceId,
      AMBIENTE[VARIABILI_PREZZO.pro.rinnovo[periodicita]],
      `${periodicita}: la seconda fase non è il prezzo di rinnovo`,
    );
    // ⚠️ L'ultima fase NON ha una durata: è quella che non finisce. Metterle un
    // numero vorrebbe dire che un giorno l'abbonamento scade da solo.
    assert.equal(p.fasi[1].giri, undefined, "l'ultima fase ha una durata");
  }
});

test("⚠️ senza il prezzo di rinnovo configurato non si programma niente", () => {
  // Il verso conta: meglio lasciare qualcuno sul prezzo scontato più a lungo
  // del dovuto che programmargli un rincaro verso un prezzo che non esiste.
  // Fra i due sbagli, solo il primo non fa arrabbiare nessuno.
  const senzaRinnovo = { ...AMBIENTE };
  delete senzaRinnovo[VARIABILI_PREZZO.pro.rinnovo.mensile];
  assert.equal(
    programmaDopoIlPrimoAnno(senzaRinnovo, fascia("pro", "mensile", "primoAnno")),
    null,
  );
  // ma l'annuale, che ha il suo, continua a funzionare
  assert.ok(programmaDopoIlPrimoAnno(senzaRinnovo, fascia("pro", "annuale", "primoAnno")));
});

test("due variabili con lo stesso valore non producono un programma inutile", () => {
  // Un copia-incolla sbagliato fra le otto righe di Vercel. `prezziDuplicatiIn`
  // lo segnala già; qui si evita almeno di costruirci sopra un programma che
  // passerebbe da un prezzo a se stesso.
  const doppione = {
    ...AMBIENTE,
    [VARIABILI_PREZZO.pro.rinnovo.mensile]: AMBIENTE[VARIABILI_PREZZO.pro.primoAnno.mensile],
  };
  assert.equal(programmaDopoIlPrimoAnno(doppione, fascia("pro", "mensile", "primoAnno")), null);
});

test("⚠️ controllo positivo: con l'ambiente giusto un programma esce davvero", () => {
  // Senza questa riga, tutte le prove sopra passerebbero anche su una funzione
  // che torna sempre `null` — cioè su un rincaro che non avviene mai.
  const p = programmaDopoIlPrimoAnno(AMBIENTE, fascia("pro", "mensile", "primoAnno"));
  assert.ok(p, "nessun programma nemmeno nel caso che deve produrlo");
  assert.notEqual(p.fasi[0].priceId, p.fasi[1].priceId);
});

// ── VOCE 100 (lettera 222): i giri RESTANTI del primo anno ───────────────────
// Chi disdice e riattiva a orologio partito non riparte dai dodici giri: la
// fase dovuta conta i mesi già consumati, e il programma eredita il resto.

test("voce 100: giri = 9 → la prima fase dura 9 giri, non dodici", () => {
  const programma = programmaDopoIlPrimoAnno(
    AMBIENTE,
    fascia("pro", "mensile", "primoAnno"),
    9,
  );
  assert.ok(programma);
  assert.equal(programma.giriPrimaFase, 9);
  assert.equal(programma.fasi[0]?.giri, 9);
  assert.equal(programma.fasi[1]?.giri, undefined, "l'ultima fase non finisce");
});

test("voce 100: senza giri il default resta dodici e uno (mensile/annuale)", () => {
  const mensile = programmaDopoIlPrimoAnno(AMBIENTE, fascia("pro", "mensile", "primoAnno"));
  assert.equal(mensile?.giriPrimaFase, giriPerUnAnno("mensile"));
  const annuale = programmaDopoIlPrimoAnno(AMBIENTE, fascia("pro", "annuale", "primoAnno"));
  assert.equal(annuale?.giriPrimaFase, giriPerUnAnno("annuale"));
});
