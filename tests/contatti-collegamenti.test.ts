// ─────────────────────────────────────────────────────────────────────────────
// QUANTI COLLEGAMENTI CI SONO DAVVERO IN UNA RICHIESTA (voce 36, 15/8).
//
// ── IL DIFETTO CHE QUESTE PROVE HANNO TROVATO ──
// Il tetto ai collegamenti (`MAX_COLLEGAMENTI`) esiste per fermare il volantino:
// un messaggio che non è una presentazione ma una vetrina di indirizzi. Lo
// contava una espressione regolare con un ELENCO CHIUSO di suffissi — com, net,
// org, io, it, eu, dev, shop, xyz, info, biz, top, link, click — e fuori da
// quell'elenco il conteggio era zero.
//
// Dentro l'elenco non c'era nessuno degli accorciatori, che sono esattamente lo
// strumento di chi manda volantini: `bit.ly`, `t.co`, `t.me`. Il controllo
// colpiva il cliente onesto che allega il sito dell'evento e lasciava passare
// il caso per cui era stato scritto. Misurato prima della correzione: tre
// `bit.ly` in un messaggio davano conteggio 0.
//
// ── LA REGOLA NUOVA, DETTA PER INTERO ──
// Niente secondo elenco chiuso: un suffisso è una sequenza di lettere da 2 a 24.
// Il prezzo di una regola generica sono i falsi positivi in prosa, e per questo
// le prove qui sotto hanno DUE metà che valgono uguale: quello che DEVE contare
// e quello che NON deve. Senza la seconda metà, «conta tutto» passerebbe.
//
// ⚠️ Il limite residuo è dichiarato e provato più sotto: un'abbreviazione che
// combacia con un suffisso di stato («p.es.») resta indistinguibile da un
// indirizzo vero. È innocua perché la soglia è «più di due»: servirebbero tre
// abbreviazioni del genere nello stesso messaggio per fermare una richiesta.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import test from "node:test";

import {
  LUNGHEZZA_MINIMA,
  MAX_COLLEGAMENTI,
  contaCollegamenti,
  validaRichiesta,
} from "../src/lib/contatti";

/** Un contorno di testo abbastanza lungo da superare la lunghezza minima. */
const CORNICE =
  "Buongiorno, le scrivo per una locandina del festival di maggio, grazie.";

const conCornice = (pezzo: string) => `${CORNICE} ${pezzo}`;

// ── 1 · IL CONTROLLO POSITIVO DELLA SONDA ────────────────────────────────────
// Se questa prova cadesse, tutte le «non deve contare» sarebbero verdi per il
// motivo sbagliato: una funzione che risponde sempre zero le supera tutte.
test("la sonda conta davvero: un indirizzo esplicito vale uno", () => {
  assert.equal(contaCollegamenti("vieni su https://esempio.com/pagina"), 1);
  assert.ok(
    CORNICE.length >= LUNGHEZZA_MINIMA,
    "la cornice è più corta del minimo: le prove su validaRichiesta non arriverebbero al conteggio",
  );
});

// ── 2 · QUELLO CHE DEVE CONTARE ──────────────────────────────────────────────
test("gli accorciatori senza schema vengono contati", () => {
  // ⚠️ È il caso che il vecchio elenco chiuso lasciava passare: conteggio 0.
  for (const testo of ["bit.ly/aa", "t.co/xyz", "t.me/canale"]) {
    assert.equal(
      contaCollegamenti(testo),
      1,
      `«${testo}» non è stato contato: un accorciatore è il volantino tipico`,
    );
  }
});

test("un suffisso moderno qualsiasi vale come indirizzo, senza stare in un elenco", () => {
  for (const testo of [
    "esempio.dev",
    "studio.photography",
    "negozio.shop",
    "agenzia.agency",
    "cosa.museum",
    "tizio.consulting",
  ]) {
    assert.equal(
      contaCollegamenti(testo),
      1,
      `«${testo}» non è stato contato: il suffisso non deve dipendere da un elenco scritto a mano`,
    );
  }
});

test("schema, www e host nudo si contano una volta sola, non due", () => {
  // Il rischio della doppia regola: «https://esempio.com» contato sia come
  // indirizzo con schema sia come host nudo, cioè due al prezzo di uno.
  assert.equal(contaCollegamenti("https://esempio.com/x"), 1);
  assert.equal(contaCollegamenti("www.esempio.it"), 1);
  assert.equal(contaCollegamenti("http://www.esempio.it/pagina?a=1"), 1);
});

test("le virgolette e le parentesi non entrano nell'indirizzo", () => {
  assert.equal(contaCollegamenti("guarda «bit.ly/aa» e basta"), 1);
  assert.equal(contaCollegamenti("guarda (esempio.com) e basta"), 1);
});

// ── 2-bis · ⚠️ LE MAIUSCOLE, CHE SONO IL BUCO CHE LA PRIMA CORREZIONE HA
//            LASCIATO APERTO ─────────────────────────────────────────────────
//
// Gli host non distinguono maiuscole e minuscole: `BIT.LY` e `bit.ly` sono lo
// stesso posto. Il primo riconoscitore però leggeva SOLO minuscolo, e la
// ragione era buona a metà — serviva a respingere «finito.Il», cioè il punto
// fermo senza spazio con la frase nuova che parte in maiuscolo.
//
// Il prezzo non era stato misurato: TUTTO il volantino, scritto in maiuscolo,
// tornava a contare zero. Misurato prima di questa correzione:
//
//     BIT.LY → 0 · T.CO → 0 · T.ME → 0 · Example.PHOTOGRAPHY → 0
//     «BIT.LY/a e T.CO/b e T.ME/c» → 0, contro una soglia di 2
//
// Cioè esattamente il difetto di partenza, con il Bloc Maiusc premuto. E il
// corpus di prove non poteva vederlo: ogni caso qui sopra era minuscolo. Non
// mancava un controllo positivo, mancava un ASSE — la variazione di forma.
//
// La regola che li separa non è «minuscolo», è l'UNIFORMITÀ del suffisso: un
// suffisso vero si scrive tutto minuscolo o tutto maiuscolo, mentre `Il`, `Ok`,
// `Ma` sono Capitalizzati, che è la forma dell'inizio di frase.
const MAIUSCOLE: Array<[string, number]> = [
  ["BIT.LY", 1],
  ["T.CO", 1],
  ["T.ME", 1],
  ["Example.PHOTOGRAPHY", 1],
  ["Bit.ly/aa", 1],
  ["bit.LY/aa", 1],
  ["ESEMPIO.COM", 1],
  ["Studio.PHOTOGRAPHY/portfolio", 1],
];

test("un host in maiuscolo è lo stesso host: si conta", () => {
  for (const [testo, atteso] of MAIUSCOLE) {
    assert.equal(
      contaCollegamenti(testo),
      atteso,
      `«${testo}» non è stato contato: basta il Bloc Maiusc per aggirare il tetto`,
    );
  }
});

test("il volantino in maiuscolo viene fermato come quello in minuscolo", () => {
  const volantino = conCornice("BIT.LY/a e T.CO/b e T.ME/c");
  assert.equal(
    contaCollegamenti(volantino) > MAX_COLLEGAMENTI,
    true,
    "tre accorciatori in maiuscolo non hanno superato la soglia",
  );
  assert.deepEqual(validaRichiesta({ motivo: "lavoro", messaggio: volantino }), {
    ok: false,
    motivo: "troppi-collegamenti",
  });
});

test("maiuscolo e minuscolo danno lo stesso conteggio, che è il punto", () => {
  // ⚠️ Il controllo che tiene ferma la proprietà invece dei singoli casi: se
  // un giorno qualcuno restringesse di nuovo a una sola forma, cadrebbe qui.
  for (const testo of ["bit.ly/aa", "esempio.com", "studio.photography"]) {
    assert.equal(
      contaCollegamenti(testo.toUpperCase()),
      contaCollegamenti(testo),
      `«${testo}» conta in modo diverso a seconda delle maiuscole`,
    );
  }
});

// ── 3 · QUELLO CHE NON DEVE CONTARE ──────────────────────────────────────────
test("la prosa normale non produce collegamenti", () => {
  const prose = [
    "Buongiorno, le scrivo per un lavoro: e.g. una locandina, i.e. un A3.",
    "Servono tre pezzi, ecc. Poi ne parliamo con calma.",
    "Vedi art. 2 comma 3 del bando, e il punto 3.14 del regolamento.",
    "Ho finito.Il giorno dopo le ho scritto di nuovo, senza spazio.",
    // ⚠️ Le tre forme che l'allargamento alle maiuscole rischia di riaprire:
    // suffisso Capitalizzato dopo il punto fermo, e etichetta senza lettere.
    "Ho finito.Ok domani ne parliamo con calma e tranquillita'.",
    "Ho finito.Ma domani ne parliamo con calma e tranquillita'.",
    "COSTA 3.IL DOPPIO di quanto pensavo, purtroppo davvero.",
    "Costa 1.500 euro e mezzo, piu' o meno, IVA esclusa.",
    "«Davvero bello», ha detto. Poi e' uscito.",
  ];
  for (const testo of prose) {
    assert.equal(
      contaCollegamenti(testo),
      0,
      `falso positivo in prosa normale: «${testo}»`,
    );
  }
});

test("un indirizzo di posta non è un collegamento", () => {
  // ⚠️ Né la parte dopo la chiocciola né quella prima: «mario.rossi» ha la
  // forma di un host, e senza la guardia sulla chiocciola verrebbe contato.
  for (const testo of [
    "scrivimi a mario@esempio.com quando puoi, grazie mille davvero",
    "scrivimi a mario.rossi@esempio.com quando puoi, grazie mille davvero",
  ]) {
    assert.equal(
      contaCollegamenti(testo),
      0,
      `un indirizzo di posta è stato contato come collegamento: «${testo}»`,
    );
  }
});

// ── 3-bis · ⚠️ LE ABBREVIAZIONI DI PROSA, E IL MODO IN CUI FACEVANO MALE ────
//
// «p.es.» (it), «p.ej.» (es), «p.ex.» (pt/fr/ca) hanno la forma esatta di un
// host: una lettera, punto, due lettere. Erano state dichiarate «innocue perché
// la soglia è più di due», e quella difesa era prezzata male.
//
// Il conteggio è UNO SOLO: le abbreviazioni e i collegamenti veri finiscono
// nello stesso numero. Il modo realistico di cadere non è scriverne tre, è
//
//     due riferimenti legittimi — il massimo consentito — PIÙ UNA abbreviazione
//
// cioè esattamente il cliente in buona fede che allega il sito dell'evento e il
// programma e scrive «p.es.» una volta. La soglia effettiva, per chi scrive
// così, non è due: è due meno le abbreviazioni. E l'italiano è la lingua
// principale del prodotto, lo spagnolo una di quelle supportate.
//
// ⚠️ LA REGOLA È STRETTA, E NON TOCCA LE MAIUSCOLE: quello che separa
// l'abbreviazione dall'host è il PUNTO FERMO che l'abbreviazione si porta
// dietro, unito a una prima etichetta di UNA sola lettera. `t.co/xyz` è seguito
// da una barra, `bit.ly` ha tre lettere davanti: nessuno dei due viene toccato.
test("due collegamenti veri più un'abbreviazione: la richiesta passa", () => {
  const messaggio = conCornice(
    "il sito è esempio.com e il programma su festival.it, p.es. per il palco",
  );
  assert.equal(
    contaCollegamenti(messaggio),
    MAX_COLLEGAMENTI,
    "l'abbreviazione è stata contata come terzo collegamento",
  );
  assert.deepEqual(
    validaRichiesta({ motivo: "lavoro", messaggio }),
    { ok: true },
    "due riferimenti legittimi più «p.es.» sono stati rifiutati: la soglia vera è due meno le abbreviazioni",
  );
});

test("tre abbreviazioni in tre lingue non sono tre collegamenti", () => {
  const messaggio = conCornice(
    "p.es. una locandina, p.ej. un manifesto, p.ex. un volantino",
  );
  assert.equal(contaCollegamenti(messaggio), 0, "le abbreviazioni sono state contate");
  assert.deepEqual(validaRichiesta({ motivo: "lavoro", messaggio }), { ok: true });
});

test("l'eccezione NON assolve una corrispondenza senza punto finale", () => {
  // ⚠️ Il confine dell'eccezione: è il punto fermo ortografico a distinguerla.
  // Senza, «p.es» resta quello che sembra — e resta il limite residuo noto.
  assert.equal(contaCollegamenti("p.es"), 1, "l'eccezione ha assolto anche senza punto");
  assert.equal(contaCollegamenti("scrivimi su t.co"), 1, "un host corto è stato assolto");
});

test("l'eccezione non tocca gli accorciatori né le maiuscole", () => {
  // Il controllo che l'eccezione sia STRETTA: se allargasse, cadrebbe qui.
  for (const [testo, atteso] of [
    ["t.co/xyz", 1],
    ["t.me/canale", 1],
    ["bit.ly/aa", 1],
    ["BIT.LY/a", 1],
    ["T.CO/b", 1],
    ["T.ME/c", 1],
    ["Example.PHOTOGRAPHY", 1],
    ["esempio.com.", 1],
  ] as Array<[string, number]>) {
    assert.equal(
      contaCollegamenti(testo),
      atteso,
      `«${testo}» è stato assolto dall'eccezione sulle abbreviazioni`,
    );
  }
});

test("e il volantino resta fermato anche mescolato alle abbreviazioni", () => {
  const messaggio = conCornice("p.es. bit.ly/a e t.co/b e t.me/c, p.ej. così");
  assert.ok(
    contaCollegamenti(messaggio) > MAX_COLLEGAMENTI,
    "le abbreviazioni hanno fatto da scudo a tre accorciatori",
  );
  assert.deepEqual(validaRichiesta({ motivo: "lavoro", messaggio }), {
    ok: false,
    motivo: "troppi-collegamenti",
  });
});

// ── 4 · IL LIMITE RESIDUO, DICHIARATO INVECE CHE NASCOSTO ───────────────────
test("limiti residui: l'abbreviazione senza punto, e la frase nuova tutta maiuscola", () => {
  // ⚠️ Restano due, e sono dichiarati invece che nascosti.
  //
  // 1. «p.es» SENZA il punto finale: l'eccezione si regge sul punto ortografico,
  //    e senza quello la forma è identica a `t.co`. Raro, perché
  //    un'abbreviazione il punto se lo porta dietro per definizione.
  assert.equal(contaCollegamenti("p.es"), 1);
  //
  // 2. «finito.IL», cioè una frase nuova TUTTA MAIUSCOLA attaccata al punto
  //    fermo. Non c'è una regola generale che la separi da un host maiuscolo
  //    legittimo — `finito.IL` e `ESEMPIO.IT` hanno la stessa forma — e
  //    inventarne una ad hoc riaprirebbe il buco delle maiuscole. Resta.
  assert.equal(contaCollegamenti("ho finito.IL giorno dopo"), 1);
  assert.equal(contaCollegamenti("ho finito.Il giorno dopo"), 0, "il caso comune resta coperto");
});

// ── 5 · LA REGOLA VERA, ATTRAVERSO LA PORTA PUBBLICA ────────────────────────
// Il conteggio è un dettaglio: quello che conta è che `validaRichiesta` fermi
// il volantino e lasci passare il cliente.
test("il volantino di accorciatori viene fermato da validaRichiesta", () => {
  const volantino = conCornice("bit.ly/aa e t.co/bb e t.me/cc");
  assert.equal(contaCollegamenti(volantino) > MAX_COLLEGAMENTI, true);
  assert.deepEqual(validaRichiesta({ motivo: "lavoro", messaggio: volantino }), {
    ok: false,
    motivo: "troppi-collegamenti",
  });
});

test("due riferimenti restano ammessi: il cliente vero allega il sito dell'evento", () => {
  const onesta = conCornice("il sito è esempio.com e il programma su festival.it");
  assert.equal(contaCollegamenti(onesta), MAX_COLLEGAMENTI);
  assert.deepEqual(validaRichiesta({ motivo: "lavoro", messaggio: onesta }), {
    ok: true,
  });
});
