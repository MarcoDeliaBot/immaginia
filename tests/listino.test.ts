import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  CANVA,
  LISTINO,
  NOMI_VARIABILI_PREZZO,
  POSTI_PROMO,
  QUOTE,
  VARIABILI_PREZZO,
  euroDaCentesimi,
  mesiRegalati,
  prezzoCentesimi,
  scontoSuCanva,
} from "../src/features/prezzi/listino";

// ─────────────────────────────────────────────────────────────────────────────
// IL LISTINO — LA SORGENTE CANONICA (8/8)
//
// Queste prove non verificano «che il codice compili»: verificano che i numeri
// siano **quelli che Marco ha deciso**, e che le relazioni fra loro reggano.
// Un prezzo sbagliato qui non da' nessun errore: si propaga in silenzio alla
// pagina, al paywall, ai dati strutturati di Google e al checkout — e si
// scopre da un cliente che paga una cifra diversa da quella che ha letto.
//
// ⚠️ L'offerta e' stata CORRETTA da Marco l'8/8 dopo un primo mandato: la
// promozione dei primi 500 **non** era da eliminare. Le prove qui sotto
// fissano la versione corretta, cosi' se qualcuno riprendesse il mandato
// vecchio troverebbe un rosso invece di cancellare una fascia di prezzo.
// ─────────────────────────────────────────────────────────────────────────────

test("i prezzi sono quelli dell'offerta definitiva, in centesimi interi", () => {
  assert.deepEqual(LISTINO.pro.primi500, { mensile: 590, annuale: 5_900 });
  assert.deepEqual(LISTINO.pro.primoAnno, { mensile: 790, annuale: 7_900 });
  assert.deepEqual(LISTINO.pro.rinnovo, { mensile: 890, annuale: 8_900 });
  assert.deepEqual(LISTINO.ultra, { mensile: 1_499, annuale: 14_900 });
  assert.equal(POSTI_PROMO, 500);
});

test("⚠️ nessun prezzo e' un numero con la virgola", () => {
  // E' la scelta che previene una classe intera di difetti: in virgola mobile
  // `7.9 * 12` fa 94.80000000000001. Su un listino non si vede, su una fattura
  // o su un credito referral diventa un centesimo di differenza fra quello che
  // il sito dice e quello che Stripe addebita.
  const tutti = [
    ...Object.values(LISTINO.pro).flatMap((f) => [f.mensile, f.annuale]),
    LISTINO.ultra.mensile,
    LISTINO.ultra.annuale,
    CANVA.proAnno,
    CANVA.businessAnno,
  ];
  for (const v of tutti) {
    assert.ok(Number.isInteger(v), `${v} non e' intero: i soldi si contano in centesimi`);
  }
});

test("⚠️ le tre fasi del Pro sono in ordine crescente", () => {
  // Un rosso qui vuol dire che due fasce sono state scambiate — e una fascia
  // scambiata fa pagare ai primi 500 piu' di chi arriva dopo, cioe' il
  // contrario esatto della promessa.
  const p = LISTINO.pro;
  assert.ok(p.primi500.mensile < p.primoAnno.mensile, "i primi 500 devono pagare MENO");
  assert.ok(p.primoAnno.mensile < p.rinnovo.mensile, "il primo anno costa meno del rinnovo");
  assert.ok(p.primi500.annuale < p.primoAnno.annuale);
  assert.ok(p.primoAnno.annuale < p.rinnovo.annuale);
});

test("l'annuale conviene sempre: dodici mesi costano piu' di un anno", () => {
  // Se una fascia perdesse questa proprieta', l'annuale diventerebbe una
  // fregatura e nessun test lo direbbe.
  for (const [nome, f] of Object.entries(LISTINO.pro)) {
    assert.ok(f.mensile * 12 > f.annuale, `Pro ${nome}: l'anno non conviene`);
    assert.equal(mesiRegalati(f.mensile, f.annuale), 2, `Pro ${nome}: non sono due mesi`);
  }
  assert.ok(LISTINO.ultra.mensile * 12 > LISTINO.ultra.annuale);
});

test("l'Ultra costa piu' del Pro, sempre", () => {
  assert.ok(LISTINO.ultra.mensile > LISTINO.pro.rinnovo.mensile);
  assert.ok(LISTINO.ultra.annuale > LISTINO.pro.rinnovo.annuale);
});

test("le quote sono quelle dell'offerta, e crescono col piano", () => {
  // ⚠️ `aiMese` e' arrivato l'8/8 con la voce 88: fino ad allora NON esisteva
  // nessun tetto per piano, quindi il Pro non offriva la cosa che la pagina dei
  // prezzi gli attribuisce. I tre numeri hanno una derivazione, e sta scritta
  // in `listino.ts`: un mese di abbonamento costa a noi ~2,20 EUR di AI (cifra
  // gia' dichiarata in `features/premi/premi.ts`), e 400 operazioni a mezzo
  // centesimo l'una fanno esattamente quello.
  assert.deepEqual(QUOTE.gratis, { spazioMB: 500, brandKit: 1, canzoniMese: 0, canzoniBonus: 0, aiMese: 40 });
  // ⚠️ 25 GB, non piu' 5: alzato l'8/8 con un conto sotto — R2 a 0,015 $/GB
  // e' lo 0,35 € su 6,48 € di ricavo netto, cioe' il 5%, e il vincolo vero del
  // Pro non e' lo spazio ma l'AI, che costa dieci volte tanto. Il numero
  // precedente, come ha ammesso la riverifica dell'8/8, era stato inventato.
  // Questa riga e' rossa apposta se qualcuno lo cambia in un posto solo: e'
  // gia' successo lo stesso giorno, con `prezzi.ts` a 25 GB e il listino
  // canonico fermo a 5.
  assert.deepEqual(QUOTE.pro, { spazioMB: 25_000, brandKit: 5, canzoniMese: 0, canzoniBonus: 0, aiMese: 400 });
  // ⚠️ 1.200, non piu' 1.500: numero deciso da Marco il 17/8 (voce 162) per
  // il costo vero di Ultra. Questa riga e' rossa apposta se qualcuno lo tocca
  // in un posto solo: le vetrine (prezzi.ts, capacita.ts, la pagina prezzi)
  // derivano tutte da qui, ma un numero nel listino e uno nella stringa e'
  // gia' successo e non deve risuccedere.
  assert.deepEqual(QUOTE.ultra, {
    spazioMB: 100_000,
    brandKit: 15,
    canzoniMese: 30,
    canzoniBonus: 10,
    aiMese: 1_200,
  });
  // E cresce col piano, come tutte le altre: se un giorno il gratis pareggiasse
  // il Pro, la voce 88 sarebbe tornata al punto di partenza in silenzio.
  assert.ok(QUOTE.gratis.aiMese < QUOTE.pro.aiMese);
  assert.ok(QUOTE.pro.aiMese < QUOTE.ultra.aiMese);
  // La musica e' SOLO dell'Ultra: se un giorno comparisse nel Pro senza che
  // nessuno lo abbia deciso, questa riga lo direbbe.
  assert.equal(QUOTE.gratis.canzoniMese + QUOTE.pro.canzoniMese, 0);
  for (const campo of ["spazioMB", "brandKit"] as const) {
    assert.ok(QUOTE.gratis[campo] < QUOTE.pro[campo], campo);
    assert.ok(QUOTE.pro[campo] < QUOTE.ultra[campo], campo);
  }
});

test("`prezzoCentesimi` sa che il Pro ha tre prezzi e l'Ultra uno", () => {
  assert.equal(prezzoCentesimi("gratis", "mensile"), 0);
  assert.equal(prezzoCentesimi("gratis", "annuale"), 0);
  assert.equal(prezzoCentesimi("pro", "mensile", "primi500"), 590);
  assert.equal(prezzoCentesimi("pro", "annuale", "primi500"), 5_900);
  assert.equal(prezzoCentesimi("pro", "mensile", "rinnovo"), 890);
  // L'Ultra ignora la fase: non ne ha.
  assert.equal(prezzoCentesimi("ultra", "mensile", "primi500"), 1_499);
  assert.equal(prezzoCentesimi("ultra", "annuale", "rinnovo"), 14_900);
});

test("in italiano il decimale e' una virgola, e i tondi non hanno `,00`", () => {
  assert.equal(euroDaCentesimi(590), "5,90");
  assert.equal(euroDaCentesimi(1_499), "14,99");
  assert.equal(euroDaCentesimi(5_900), "59");
  assert.equal(euroDaCentesimi(14_900), "149");
  assert.equal(euroDaCentesimi(0), "0");
  // Un centesimo isolato non deve diventare «1,1»
  assert.equal(euroDaCentesimi(101), "1,01");
});

test("⚠️ `mesiRegalati` NON ha valori predefiniti", () => {
  // La versione con i predefiniti e' esattamente il difetto trovato l'8/8: il
  // paywall la chiamava senza argomenti mentre mostrava il prezzo
  // promozionale, e confrontava 5,90 con 79 — «2 mesi in regalo» su una coppia
  // che non esiste in nessun listino. Con tre fasi si moltiplicherebbe per tre.
  assert.equal(mesiRegalati.length, 2, "ha ripreso dei valori predefiniti");
});

test("lo sconto su Canva usa il primo anno ordinario, e il perche' e' scritto", () => {
  // 79 su 110 → 28%. La scelta e' spiegata nel file: con 59 prometteremmo il
  // 46% a tutti mentre vale solo per i primi 500, e diventerebbe falso il
  // giorno del 501esimo cliente dentro una pagina gia' indicizzata da Google.
  assert.equal(scontoSuCanva(), 28);
  assert.equal(scontoSuCanva(LISTINO.pro.primi500.annuale), 46);
  assert.equal(scontoSuCanva(LISTINO.pro.rinnovo.annuale), 19);
  const sorgente = readFileSync(
    new URL("../src/features/prezzi/listino.ts", import.meta.url),
    "utf8",
  );
  assert.match(sorgente, /QUALE DEI TRE PREZZI ALIMENTA QUESTO CLAIM/);
});

// ── GLI OTTO PREZZI DI STRIPE ────────────────────────────────────────────────

test("gli identificativi di prezzo sono OTTO, e tutti diversi", () => {
  // Erano sei nel primo mandato. Sono otto da quando la promozione dei primi
  // 500 e' stata ripristinata: quella fascia RESTA ai rinnovi, quindi ha
  // bisogno dei suoi due prezzi ricorrenti e non si puo' ottenere con uno
  // sconto applicato una volta sola.
  assert.equal(NOMI_VARIABILI_PREZZO.length, 8);
  assert.equal(new Set(NOMI_VARIABILI_PREZZO).size, 8, "due fasce puntano allo stesso prezzo");
});

test("ogni fascia di prezzo ha il suo identificativo, nessuna esclusa", () => {
  // Il conto qui sopra direbbe «otto» anche se una fascia ne avesse due e
  // un'altra nessuna: questa guarda la struttura.
  for (const fase of ["primi500", "primoAnno", "rinnovo"] as const) {
    for (const periodo of ["mensile", "annuale"] as const) {
      const nome = VARIABILI_PREZZO.pro[fase][periodo];
      assert.match(nome, /^STRIPE_PRICE_/, `${fase}/${periodo}`);
      assert.ok(NOMI_VARIABILI_PREZZO.includes(nome));
    }
  }
  for (const periodo of ["mensile", "annuale"] as const) {
    assert.match(VARIABILI_PREZZO.ultra[periodo], /^STRIPE_PRICE_ULTRA/);
  }
});

test("⚠️ il listino non importa NIENTE", () => {
  // Non e' pignoleria: importare `KIT_PER_PIANO` da `features/brand` costo'
  // +1.245 byte sul pacchetto iniziale dell'editor e una build rossa, perche'
  // trascina il listino in un chunk condiviso che l'editor scarica pur non
  // mostrando mai un prezzo. Una sorgente canonica che pesa e' una sorgente
  // che qualcuno smettera' di usare.
  const sorgente = readFileSync(
    new URL("../src/features/prezzi/listino.ts", import.meta.url),
    "utf8",
  );
  const importazioni = sorgente
    .split(/\r?\n/)
    .filter((r) => /^\s*import\s/.test(r) && !/^\s*\/\//.test(r));
  assert.deepEqual(importazioni, [], "il listino ha cominciato a importare qualcosa");
});

test("⚠️ il listino non sa se si vende, e va bene così", () => {
  // Fino al 10/8 qui c'era una costante `PIANI_A_PAGAMENTO_ATTIVI` e questa
  // prova pretendeva che fosse `false`. Adesso lo stato sta in una variabile
  // d'ambiente **solo lato server** (`MODALITA_VENDITE`), e questo file — che
  // lo importa anche il browser — non lo sa più: sa solo **leggere** un valore
  // e chiudere se non lo riconosce.
  //
  // ⚠️ La proprietà da tenere ferma non è più «è spento»: è che una costante
  // non torni, perché sarebbe una seconda verità accanto all'ambiente, e le due
  // divergerebbero al primo cambio fatto su Vercel.
  const listino = require("../src/features/prezzi/listino") as Record<string, unknown>;
  assert.equal(listino.PIANI_A_PAGAMENTO_ATTIVI, undefined, "la costante non deve tornare");
  assert.equal(listino.MODALITA_VENDITE, undefined, "nemmeno lo stato scritto a mano");

  // E la lettura chiude in caso di dubbio: è la sola cosa che impedisce a un
  // refuso in un pannello di configurazione di mettere in vendita il prodotto.
  const leggi = listino.leggiModalita as (v: unknown) => string;
  assert.equal(leggi(undefined), "spente");
  assert.equal(leggi("Aperte"), "spente");
  assert.equal(leggi("aperte"), "aperte");
});
