import assert from "node:assert/strict";
import test from "node:test";

import {
  decidiSuIndietro,
  eSporcoInsieme,
  esitoComplessivo,
  esitoDelleSequenze,
  passiIndietro,
  passoDopoSalvataggio,
  passoIniziale,
  siPuoRiprovare,
} from "../src/features/editor/utils/uscita-sicura";
import { eAnnullato } from "../src/features/editor/utils/salvataggio-concorrente";
import { bustaProgetto, serializePages } from "../src/features/editor/utils/pages";

// ─────────────────────────────────────────────────────────────────────────────
// LE DECISIONI DELL'USCITA, UNA PER UNA (voce 108)
//
// I rami rari — il fallimento, il successo arrivato dopo un fallimento, la
// demo — in browser si vedono una volta su cento e con il cronometro in mano.
// Qui si vedono tutti, in millisecondi, e senza rete.
//
// ⚠️ LA CONTROPROVA DI QUESTO FILE non e' un altro test: e' che cambiando
// `passoDopoSalvataggio` in modo che un fallimento porti a «esci», il test
// «un salvataggio fallito NON porta fuori» diventa rosso — e con lui tre
// controlli di `e2e/smoke-uscita-editor.mjs`, che guardano l'indirizzo della
// pagina invece della funzione. Provato, non dedotto.
// ─────────────────────────────────────────────────────────────────────────────

test("finche' il server non risponde, il salvataggio e' in corso", () => {
  assert.equal(
    esitoDelleSequenze({ atteso: 3, confermato: 2, fallito: 0 }),
    "in-corso",
  );
});

test("confermato fino all'atteso vuol dire salvato", () => {
  assert.equal(
    esitoDelleSequenze({ atteso: 3, confermato: 3, fallito: 0 }),
    "salvato",
  );
  // Una conferma piu' avanti dell'atteso vale ancora: fra la richiesta e la
  // risposta puo' essere partito un altro salvataggio.
  assert.equal(
    esitoDelleSequenze({ atteso: 3, confermato: 5, fallito: 0 }),
    "salvato",
  );
});

test("una rinuncia fino all'atteso e' un fallimento", () => {
  assert.equal(
    esitoDelleSequenze({ atteso: 3, confermato: 1, fallito: 3 }),
    "fallito",
  );
});

test("⚠️ un successo arrivato DOPO un fallimento vince sul fallimento", () => {
  // È lo stato in cui si trova «Riprova» quando riesce: il tentativo vecchio
  // resta segnato come fallito, quello nuovo ha confermato piu' avanti.
  // Leggere prima il fallito mostrerebbe un errore su un lavoro salvato.
  assert.equal(
    esitoDelleSequenze({ atteso: 4, confermato: 4, fallito: 3 }),
    "salvato",
  );
});

test("una rinuncia vecchia non blocca un'attesa nuova", () => {
  // Il fallimento riguarda la sequenza 3; adesso si aspetta la 4, che e'
  // ancora per strada.
  assert.equal(
    esitoDelleSequenze({ atteso: 4, confermato: 2, fallito: 3 }),
    "in-corso",
  );
});

test("progetto pulito: si esce subito, senza nessuna finestra", () => {
  assert.equal(passoIniziale({ sporco: false, demo: false }), "esci");
  assert.equal(passoIniziale({ sporco: false, demo: true }), "esci");
});

test("progetto sporco: prima si salva", () => {
  assert.equal(passoIniziale({ sporco: true, demo: false }), "salva");
});

test("⚠️ in demo non parte nessun salvataggio: si chiede e basta", () => {
  // Il divieto di salvare e' esplicito, quindi lo e' anche l'uscita: niente
  // clessidra che finge un tentativo che nessuno puo' fare.
  assert.equal(passoIniziale({ sporco: true, demo: true }), "scelta");
});

test("salvataggio riuscito: si esce", () => {
  assert.equal(passoDopoSalvataggio("salvato"), "esci");
});

test("⚠️ un salvataggio fallito NON porta fuori: porta alla scelta", () => {
  // ⛔ È la riga che tiene in piedi tutta la voce 108. Se questo test diventa
  // verde con «esci», il difetto non e' nel test.
  assert.equal(passoDopoSalvataggio("fallito"), "scelta");
});

// ── DUE SCRITTURE INDIPENDENTI: DISEGNO E NOME ──────────────────────────────
// Il difetto che questi test esistono per non ripetere: con un contatore solo,
// una rinomina confermata «copriva» un salvataggio del disegno che non era mai
// partito. Sono due code diverse, e vanno lette come tali.

const DISEGNO_A_POSTO = { atteso: 3, confermato: 3, fallito: 0 };
const NOME_A_POSTO = { atteso: 1, confermato: 1, fallito: 0 };

test("tutto confermato: si e' salvati", () => {
  assert.equal(esitoComplessivo([DISEGNO_A_POSTO, NOME_A_POSTO]), "salvato");
  assert.equal(eSporcoInsieme([DISEGNO_A_POSTO, NOME_A_POSTO]), false);
});

test("⚠️ una rinomina confermata NON copre un disegno rimasto indietro", () => {
  // È il caso preciso: il nome è tornato, il disegno no. Con un massimo
  // comune sarebbe risultato tutto salvato, e uscendo il disegno spariva.
  const disegnoIndietro = { atteso: 4, confermato: 3, fallito: 0 };
  assert.equal(esitoComplessivo([disegnoIndietro, NOME_A_POSTO]), "in-corso");
  assert.equal(eSporcoInsieme([disegnoIndietro, NOME_A_POSTO]), true);
});

test("⚠️ e una rinomina per strada tiene sporco il progetto", () => {
  // Senza questo, si poteva rinominare e uscire nello stesso secondo.
  const nomeInVolo = { atteso: 2, confermato: 1, fallito: 0 };
  assert.equal(esitoComplessivo([DISEGNO_A_POSTO, nomeInVolo]), "in-corso");
  assert.equal(eSporcoInsieme([DISEGNO_A_POSTO, nomeInVolo]), true);
});

test("⚠️ «in corso» vince su «fallito»: non si allarma chi sta ancora aspettando", () => {
  const disegnoFallito = { atteso: 3, confermato: 1, fallito: 3 };
  const nomeInVolo = { atteso: 2, confermato: 1, fallito: 0 };
  assert.equal(esitoComplessivo([disegnoFallito, nomeInVolo]), "in-corso");
});

test("quando nessuno e' piu' in volo, un fallimento qualunque vale fallimento", () => {
  const nomeFallito = { atteso: 2, confermato: 1, fallito: 2 };
  assert.equal(esitoComplessivo([DISEGNO_A_POSTO, nomeFallito]), "fallito");
});

test("una pipeline sola si comporta come prima", () => {
  assert.equal(esitoComplessivo([DISEGNO_A_POSTO]), "salvato");
  assert.equal(esitoComplessivo([]), "salvato");
});

// ── IL SALVATAGGIO ANNULLATO NON E' UN GUASTO ───────────────────────────────

test("⚠️ un AbortError si distingue da un errore vero", () => {
  // Chi esce senza salvare fa abortire la richiesta: mostrargli «salvataggio
  // fallito» sarebbe un allarme su una cosa che ha chiesto lui.
  assert.equal(eAnnullato({ name: "AbortError" }), true);
  assert.equal(eAnnullato(new Error("rete caduta")), false);
  assert.equal(eAnnullato(null), false);
  assert.equal(eAnnullato("AbortError"), false);
});

// ── IL TASTO INDIETRO ───────────────────────────────────────────────────────

test("⚠️ per uscire davvero i passi indietro sono DUE, non uno", () => {
  // Uno per la sentinella rimessa, uno per la pagina dell'editor. Sbagliare
  // questo numero significa lasciare qualcuno chiuso dentro la pagina.
  assert.equal(passiIndietro(true), -2);
  assert.equal(passiIndietro(false), -1);
});

test("⚠️ senza sentinella l'Indietro passa: non si trattiene chi non ha modificato niente", () => {
  // È il difetto scritto e tolto il 14/8: un gestore che tratteneva sempre
  // rimetteva in cronologia una voce che nessuno aveva messo, e chi apriva
  // l'editor per guardare restava chiuso dentro.
  assert.equal(
    decidiSuIndietro({ sentinellaArmata: false, uscitaAutorizzata: false }),
    "lascia-passare",
  );
});

test("con la sentinella armata l'Indietro si trattiene", () => {
  assert.equal(
    decidiSuIndietro({ sentinellaArmata: true, uscitaAutorizzata: false }),
    "trattieni",
  );
});

test("e passa quando siamo NOI a muovere la cronologia", () => {
  // Senza questo ramo il nostro stesso `history.go` farebbe scattare di nuovo
  // la guardia: un anello chiuso da cui non si esce.
  assert.equal(
    decidiSuIndietro({ sentinellaArmata: true, uscitaAutorizzata: true }),
    "lascia-passare",
  );
});

// ── LA COPIA DI SOCCORSO: RICONOSCERE UNA BUSTA DA UN FOGLIO ────────────────
// Se `bustaProgetto` dicesse di sì a un foglio, «File → Apri» tratterebbe un
// export normale come un progetto e svuoterebbe il documento. Se dicesse di no
// a una busta, riaprire una copia di soccorso di cinque pagine ne rimetterebbe
// una — e senza un errore, che è il modo peggiore di perdere un lavoro.

test("un foglio di Fabric NON è una busta di progetto", () => {
  const foglio = JSON.stringify({ version: "5.3.0", objects: [{ type: "textbox" }] });
  assert.equal(bustaProgetto(foglio), null);
});

test("una busta di progetto viene riconosciuta, con tutte le sue pagine", () => {
  const busta = serializePages(
    [
      { id: "a", name: "", json: '{"objects":[]}' },
      { id: "b", name: "Copertina", json: '{"objects":[]}' },
    ],
    "b",
  );
  const letta = bustaProgetto(busta);
  assert.equal(letta?.pages.length, 2);
  assert.equal(letta?.activePageId, "b");
  assert.equal(letta?.pages[1].name, "Copertina");
});

test("una stringa vuota o rotta non è una busta (e non fa esplodere niente)", () => {
  assert.equal(bustaProgetto(""), null);
  assert.equal(bustaProgetto(undefined), null);
  assert.equal(bustaProgetto("{non json"), null);
  assert.equal(bustaProgetto(JSON.stringify({ v: 2, pages: [] })), null);
});

test("⚠️ andata e ritorno: quello che si scrive nella busta si rilegge uguale", () => {
  const pagine = [
    { id: "p1", name: "", json: '{"objects":[{"text":"UNO"}]}' },
    { id: "p2", name: "Due", json: '{"objects":[{"text":"DUE"}]}' },
    { id: "p3", name: "", json: "" },
  ];
  const riletto = bustaProgetto(serializePages(pagine, "p2"));
  assert.deepEqual(riletto?.pages, pagine);
  assert.equal(riletto?.activePageId, "p2");
});

test("una pagina attiva che non esiste più non lascia il progetto senza pagina", () => {
  const busta = JSON.stringify({
    v: 2,
    activePageId: "sparita",
    pages: [{ id: "p1", name: "", json: "" }],
  });
  assert.equal(bustaProgetto(busta)?.activePageId, "p1");
});

test("⚠️ e nemmeno un esito ambiguo porta fuori", () => {
  // Quindici secondi senza risposta non sono una conferma: fuori si va solo
  // con un «salvato» in mano.
  assert.equal(passoDopoSalvataggio("ambiguo"), "scelta");
});

test("⚠️ su un esito ambiguo NON si puo' riprovare", () => {
  // La richiesta di prima puo' essere ancora viva: una seconda partirebbe
  // sopra la prima, e quale vince lo deciderebbe la rete.
  assert.equal(siPuoRiprovare("ambiguo"), false);
  assert.equal(siPuoRiprovare("salvato"), false);
  assert.equal(siPuoRiprovare("fallito"), true);
});
