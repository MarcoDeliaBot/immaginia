import test from "node:test";
import assert from "node:assert/strict";

import {
  LIMITE_OGGETTI_PAGINA,
  confrontaVersioni,
  leggiDocumento,
} from "@/lib/confronto-versioni";

// ─────────────────────────────────────────────────────────────────────────────
// Costruttori: una tela Fabric finta, ridotta a quello che il confronto legge.
// Il rettangolo `clip` c'e' sempre, perche' c'e' sempre nel prodotto — ed e'
// proprio lui il sistema di riferimento dei riquadri.
// ─────────────────────────────────────────────────────────────────────────────
const foglio = (larghezza = 800, altezza = 600, left = 100, top = 50) => ({
  type: "rect",
  name: "clip",
  left,
  top,
  width: larghezza,
  height: altezza,
  scaleX: 1,
  scaleY: 1,
});

type Pezzo = Record<string, unknown>;

const oggetto = (objectId: string, extra: Pezzo = {}): Pezzo => ({
  type: "rect",
  objectId,
  left: 150,
  top: 100,
  width: 60,
  height: 40,
  scaleX: 1,
  scaleY: 1,
  angle: 0,
  fill: "#112233",
  ...extra,
});

const tela = (oggetti: Pezzo[], clip = foglio()) =>
  JSON.stringify({ version: "5.3.0", objects: [clip, ...oggetti] });

const busta = (pagine: Array<{ id: string; name?: string; json: string }>) =>
  JSON.stringify({ v: 2, activePageId: pagine[0]?.id ?? "", pages: pagine });

// ── serializzazione ──────────────────────────────────────────────────────────

test("legge la busta multipagina conservando id e nomi", () => {
  const doc = busta([
    { id: "p1", name: "Copertina", json: tela([]) },
    { id: "p2", name: "", json: tela([]) },
  ]);
  const pagine = leggiDocumento(doc);
  assert.equal(pagine.length, 2);
  assert.deepEqual(
    pagine.map((p) => [p.id, p.nome]),
    [["p1", "Copertina"], ["p2", ""]],
  );
});

test("un documento del formato vecchio resta una pagina sola, SENZA identita' inventata", () => {
  // E' la ragione per cui questo modulo non riusa `normalizeProjectJson`:
  // quella funzione sorteggia un id nuovo a ogni chiamata, e accoppiare per
  // identita' con identita' sorteggiate non accoppia niente.
  const pagine = leggiDocumento(tela([oggetto("a")]));
  assert.equal(pagine.length, 1);
  assert.equal(pagine[0].id, null);
  const seconda = leggiDocumento(tela([oggetto("a")]));
  assert.equal(seconda[0].id, null);
});

test("stringa vuota e stringa illeggibile non fanno esplodere la lettura", () => {
  assert.equal(leggiDocumento("").length, 1);
  assert.equal(leggiDocumento(undefined).length, 1);
  assert.equal(leggiDocumento("{non json").length, 1);
});

test("una busta senza pagine ricade sul formato a pagina singola", () => {
  const doc = JSON.stringify({ v: 2, activePageId: "x", pages: [] });
  const pagine = leggiDocumento(doc);
  assert.equal(pagine.length, 1);
});

// ── due versioni, oggetti cambiati ───────────────────────────────────────────

test("classifica aggiunto, rimosso, spostato e modificato", () => {
  const prima = tela([
    oggetto("resta"),
    oggetto("sparisce", { left: 400 }),
    oggetto("si-sposta", { left: 200, top: 200 }),
    oggetto("cambia-colore", { left: 300, top: 300 }),
  ]);
  const dopo = tela([
    oggetto("resta"),
    oggetto("si-sposta", { left: 260, top: 200 }),
    oggetto("cambia-colore", { left: 300, top: 300, fill: "#ff0000" }),
    oggetto("nasce", { left: 500 }),
  ]);

  const esito = confrontaVersioni(prima, dopo);
  assert.equal(esito.pagine.length, 1);
  const pagina = esito.pagine[0];
  assert.equal(pagina.perOggetti, true);
  assert.equal(pagina.motivo, null);

  const per = new Map(pagina.oggetti.map((o) => [o.chiave, o]));
  assert.equal(per.get("resta")?.esito, "uguale");
  assert.equal(per.get("sparisce")?.esito, "rimosso");
  assert.equal(per.get("si-sposta")?.esito, "spostato");
  assert.equal(per.get("cambia-colore")?.esito, "modificato");
  assert.equal(per.get("nasce")?.esito, "aggiunto");

  assert.deepEqual(pagina.conteggi, {
    aggiunti: 1,
    rimossi: 1,
    spostati: 1,
    modificati: 1,
    uguali: 1,
  });
  assert.equal(esito.identiche, false);
});

test("«spostato» vuole dire spostato e basta: se cambia altro diventa «modificato»", () => {
  const prima = tela([oggetto("x", { left: 150, top: 100 })]);
  const dopo = tela([oggetto("x", { left: 250, top: 100, fill: "#00ff00" })]);
  const pagina = confrontaVersioni(prima, dopo).pagine[0];
  const solo = pagina.oggetti[0];
  assert.equal(solo.esito, "modificato");
  assert.deepEqual(solo.dettagli.sort(), ["aspetto", "posizione"]);
});

test("il dettaglio distingue misura, giro e testo", () => {
  const prima = tela([oggetto("a", { type: "textbox", text: "ciao" })]);
  const dopo = tela([
    oggetto("a", { type: "textbox", text: "ciao mondo", scaleX: 2, angle: 30 }),
  ]);
  const solo = confrontaVersioni(prima, dopo).pagine[0].oggetti[0];
  assert.ok(solo.dettagli.includes("testo"), "il testo cambiato si vede");
  assert.ok(solo.dettagli.includes("dimensione"), "la misura cambiata si vede");
  assert.ok(solo.dettagli.includes("rotazione"), "il giro cambiato si vede");
});

test("chi scavalca gli altri cambia ordine; gli altri no", () => {
  const prima = tela([
    oggetto("a"),
    oggetto("b", { left: 300 }),
    oggetto("c", { left: 500 }),
  ]);
  const dopo = tela([
    oggetto("c", { left: 500 }),
    oggetto("a"),
    oggetto("b", { left: 300 }),
  ]);
  const per = new Map(confrontaVersioni(prima, dopo).pagine[0].oggetti.map((o) => [o.chiave, o]));
  assert.deepEqual(per.get("c")?.dettagli, ["ordine"]);
  assert.equal(per.get("c")?.esito, "modificato");
  assert.deepEqual(per.get("a")?.dettagli, []);
  assert.deepEqual(per.get("b")?.dettagli, []);
});

test("⚠️ aggiungere un oggetto NON riordina tutti gli altri", () => {
  // La prima stesura confrontava l'indice assoluto: un oggetto nuovo in cima
  // faceva scalare tutti quelli sotto e li dichiarava «modificati». Cioe' il
  // caso piu' comune di tutti tingeva di rosso l'intera pagina.
  const prima = tela([oggetto("a"), oggetto("b", { left: 300 })]);
  const dopo = tela([
    oggetto("nuovo", { left: 600 }),
    oggetto("a"),
    oggetto("b", { left: 300 }),
  ]);
  const pagina = confrontaVersioni(prima, dopo).pagine[0];
  assert.deepEqual(pagina.conteggi, {
    aggiunti: 1,
    rimossi: 0,
    spostati: 0,
    modificati: 0,
    uguali: 2,
  });
});

test("la stessa misura scritta in due modi NON e' un ridimensionamento", () => {
  // 100×2 e 200×1 disegnano lo stesso rettangolo: chi guarda non vede niente
  // di cambiato, e l'elenco non deve dire il contrario.
  const prima = tela([oggetto("x", { width: 100, scaleX: 2 })]);
  const dopo = tela([oggetto("x", { width: 200, scaleX: 1 })]);
  const solo = confrontaVersioni(prima, dopo).pagine[0].oggetti[0];
  assert.equal(solo.esito, "uguale");
});

test("⚠️ ma con un CONTORNO le due scritture si vedono diverse", () => {
  // Fabric scala anche il tratto: 100×2 disegna un contorno spesso il doppio
  // di 200×1. Guardare la sola misura efficace avrebbe detto «uguale» a due
  // disegni che chiunque distingue.
  const bordo = { stroke: "#000", strokeWidth: 10 };
  const prima = tela([oggetto("x", { ...bordo, width: 100, scaleX: 2 })]);
  const dopo = tela([oggetto("x", { ...bordo, width: 200, scaleX: 1 })]);
  const solo = confrontaVersioni(prima, dopo).pagine[0].oggetti[0];
  assert.equal(solo.esito, "modificato");
  assert.ok(solo.dettagli.includes("dimensione"));
});

test("con `strokeUniform` il tratto NON scala, e le due scritture tornano uguali", () => {
  const bordo = { stroke: "#000", strokeWidth: 10, strokeUniform: true };
  const prima = tela([oggetto("x", { ...bordo, width: 100, scaleX: 2 })]);
  const dopo = tela([oggetto("x", { ...bordo, width: 200, scaleX: 1 })]);
  assert.equal(confrontaVersioni(prima, dopo).pagine[0].oggetti[0].esito, "uguale");
});

test("⚠️ due centesimi di pixel non sono uno spostamento", () => {
  // Arrotondando i due valori SEPARATAMENTE, 100,24 e 100,26 diventavano 100 e
  // 100,5 — cioe' la soglia esatta — e un oggetto immobile risultava spostato.
  const prima = tela([oggetto("x", { top: 100.24 })]);
  const dopo = tela([oggetto("x", { top: 100.26 })]);
  assert.equal(confrontaVersioni(prima, dopo).pagine[0].oggetti[0].esito, "uguale");
});

test("uno spostamento vero, appena sopra la soglia, si vede", () => {
  const prima = tela([oggetto("x", { top: 100 })]);
  const dopo = tela([oggetto("x", { top: 100.6 })]);
  assert.equal(confrontaVersioni(prima, dopo).pagine[0].oggetti[0].esito, "spostato");
});

test("l'ordine delle chiavi nel JSON non conta", () => {
  const prima = JSON.stringify({
    objects: [foglio(), { objectId: "x", type: "rect", fill: "#111", left: 10, top: 10, width: 5, height: 5 }],
  });
  const dopo = JSON.stringify({
    objects: [foglio(), { type: "rect", left: 10, width: 5, fill: "#111", top: 10, height: 5, objectId: "x" }],
  });
  assert.equal(confrontaVersioni(prima, dopo).pagine[0].oggetti[0].esito, "uguale");
});

test("i riquadri sono relativi al foglio, non alla tela", () => {
  // Il foglio sta a (100, 50); un oggetto a (150, 100) sta a (50, 50) sul
  // foglio, ed e' li' che va disegnato il segno sopra il rendering.
  const uno = tela([oggetto("x")]);
  const due = tela([oggetto("x"), oggetto("y", { left: 700 })]);
  const nato = confrontaVersioni(uno, due).pagine[0].oggetti.find((o) => o.chiave === "x");
  assert.ok(nato?.dopo);
  assert.equal(nato.dopo.left, 50);
  assert.equal(nato.dopo.top, 50);
});

test("un oggetto ruotato ha il riquadro allargato, non quello dritto", () => {
  // 60×40 girato di 90° occupa 40×60: un segno che non tiene conto del giro
  // indica il posto sbagliato, ed e' peggio di nessun segno.
  const prima = tela([oggetto("x")]);
  const dopo = tela([oggetto("x", { angle: 90 })]);
  const solo = confrontaVersioni(prima, dopo).pagine[0].oggetti[0];
  assert.ok(solo.dopo);
  assert.ok(Math.abs(solo.dopo.width - 40) < 0.001, `larghezza ${solo.dopo.width}`);
  assert.ok(Math.abs(solo.dopo.height - 60) < 0.001, `altezza ${solo.dopo.height}`);
});

test("⚠️ in Fabric si gira intorno all'ORIGINE, non al centro", () => {
  // 60×40 con origine in alto a sinistra a (150,100) sul foglio (100,50), cioe'
  // (50,50) sul foglio. Girato di 90° il rettangolo si stende VERSO IL BASSO A
  // SINISTRA dell'origine: il suo riquadro va da x 10 a 50, y 50 a 110.
  // La prima stesura girava le misure ma non lo scostamento, e piazzava il
  // segno dove non c'era niente.
  const dopo = tela([oggetto("x", { angle: 90 })]);
  const solo = confrontaVersioni(tela([oggetto("y", { left: 600 })]), dopo).pagine[0].oggetti.find(
    (o) => o.chiave === "x",
  );
  assert.ok(solo?.dopo);
  assert.ok(Math.abs(solo.dopo.left - 10) < 0.001, `sinistra ${solo.dopo.left}`);
  assert.ok(Math.abs(solo.dopo.top - 50) < 0.001, `alto ${solo.dopo.top}`);
});

test("con origine al centro il riquadro sta intorno al punto dichiarato", () => {
  const dopo = tela([
    oggetto("x", { originX: "center", originY: "center", left: 200, top: 150 }),
  ]);
  const solo = confrontaVersioni(tela([oggetto("y", { left: 600 })]), dopo).pagine[0].oggetti.find(
    (o) => o.chiave === "x",
  );
  // (200,150) sulla tela = (100,100) sul foglio; meta' di 60×40 intorno.
  assert.ok(solo?.dopo);
  assert.ok(Math.abs(solo.dopo.left - 70) < 0.001, `sinistra ${solo.dopo.left}`);
  assert.ok(Math.abs(solo.dopo.top - 80) < 0.001, `alto ${solo.dopo.top}`);
});

test("due versioni identiche si dichiarano identiche", () => {
  const doc = busta([{ id: "p1", json: tela([oggetto("a"), oggetto("b", { left: 400 })]) }]);
  const esito = confrontaVersioni(doc, doc);
  assert.equal(esito.identiche, true);
  assert.deepEqual(esito.conteggi, {
    aggiunti: 0,
    rimossi: 0,
    spostati: 0,
    modificati: 0,
    uguali: 2,
  });
});

// ── pagine diverse ───────────────────────────────────────────────────────────

test("accoppia le pagine per identita' anche quando ne compare una in mezzo", () => {
  const prima = busta([
    { id: "p1", json: tela([]) },
    { id: "p2", json: tela([]) },
  ]);
  const dopo = busta([
    { id: "p1", json: tela([]) },
    { id: "p3", json: tela([]) },
    { id: "p2", json: tela([]) },
  ]);
  const pagine = confrontaVersioni(prima, dopo).pagine;
  assert.deepEqual(
    pagine.map((p) => [p.chiave, p.stato]),
    [["p1", "confrontata"], ["p3", "aggiunta"], ["p2", "confrontata"]],
  );
});

test("una pagina tolta resta al suo posto nell'elenco, non finisce in fondo", () => {
  // «La pagina 2 e' stata tolta» si capisce solo vedendola fra la 1 e la 3.
  const prima = busta([
    { id: "p1", json: tela([]) },
    { id: "p2", json: tela([]) },
    { id: "p3", json: tela([]) },
  ]);
  const dopo = busta([
    { id: "p1", json: tela([]) },
    { id: "p3", json: tela([]) },
  ]);
  const pagine = confrontaVersioni(prima, dopo).pagine;
  assert.deepEqual(
    pagine.map((p) => [p.chiave, p.stato]),
    [["p1", "confrontata"], ["p2", "rimossa"], ["p3", "confrontata"]],
  );
  assert.equal(pagine[1].indicePrima, 1);
  assert.equal(pagine[1].indiceDopo, null);
});

test("senza identita' in comune le pagine si accoppiano per posizione", () => {
  const prima = tela([oggetto("a")]);
  const dopo = busta([
    { id: "z1", json: tela([oggetto("a"), oggetto("b", { left: 400 })]) },
    { id: "z2", json: tela([]) },
  ]);
  const pagine = confrontaVersioni(prima, dopo).pagine;
  assert.equal(pagine.length, 2);
  assert.equal(pagine[0].stato, "confrontata");
  assert.equal(pagine[0].conteggi.aggiunti, 1);
  assert.equal(pagine[1].stato, "aggiunta");
});

test("il cambio di misura della pagina si dice, e non e' un oggetto modificato", () => {
  const prima = busta([{ id: "p1", json: tela([oggetto("a")], foglio(800, 600)) }]);
  const dopo = busta([{ id: "p1", json: tela([oggetto("a")], foglio(1080, 1080)) }]);
  const pagina = confrontaVersioni(prima, dopo).pagine[0];
  assert.equal(pagina.misuraCambiata, true);
  assert.equal(pagina.conteggi.modificati, 0);
  assert.equal(pagina.oggetti[0].esito, "uguale");
  assert.equal(confrontaVersioni(prima, dopo).identiche, false);
});

test("il nome della pagina viaggia da tutte e due le parti", () => {
  const prima = busta([{ id: "p1", name: "Bozza", json: tela([]) }]);
  const dopo = busta([{ id: "p1", name: "Definitiva", json: tela([]) }]);
  const pagina = confrontaVersioni(prima, dopo).pagine[0];
  assert.equal(pagina.nomePrima, "Bozza");
  assert.equal(pagina.nomeDopo, "Definitiva");
});

test("⚠️ una pagina RINOMINATA non e' «nessuna differenza»", () => {
  // Nessun oggetto se ne accorge: senza un controllo suo, «Copertina»
  // diventata «Retro» passava per due versioni identiche.
  const prima = busta([{ id: "p1", name: "Copertina", json: tela([oggetto("a")]) }]);
  const dopo = busta([{ id: "p1", name: "Retro", json: tela([oggetto("a")]) }]);
  const esito = confrontaVersioni(prima, dopo);
  assert.equal(esito.pagine[0].nomeCambiato, true);
  assert.equal(esito.pagine[0].conteggi.modificati, 0);
  assert.equal(esito.identiche, false);
});

test("⚠️ due pagine SCAMBIATE di posto non sono «nessuna differenza»", () => {
  const uno = tela([oggetto("a")]);
  const due = tela([oggetto("b", { left: 400 })]);
  const prima = busta([{ id: "p1", json: uno }, { id: "p2", json: due }]);
  const dopo = busta([{ id: "p2", json: due }, { id: "p1", json: uno }]);
  const esito = confrontaVersioni(prima, dopo);
  assert.equal(esito.identiche, false);
  assert.equal(esito.pagine.filter((p) => p.spostata).length, 1, "si segna chi ha scavalcato");
  assert.equal(esito.conteggi.modificati, 0, "nessun oggetto e' cambiato");
});

test("inserire una pagina in mezzo NON dichiara spostate quelle sotto", () => {
  const prima = busta([
    { id: "p1", json: tela([]) },
    { id: "p2", json: tela([]) },
  ]);
  const dopo = busta([
    { id: "p1", json: tela([]) },
    { id: "nuova", json: tela([]) },
    { id: "p2", json: tela([]) },
  ]);
  const esito = confrontaVersioni(prima, dopo);
  assert.equal(esito.pagine.filter((p) => p.spostata).length, 0);
});

test("una pagina senza nome da nessuna delle due parti non risulta rinominata", () => {
  const doc = busta([{ id: "p1", json: tela([oggetto("a")]) }]);
  const esito = confrontaVersioni(doc, doc);
  assert.equal(esito.pagine[0].nomeCambiato, false);
  assert.equal(esito.pagine[0].spostata, false);
  assert.equal(esito.identiche, true);
});

// ── ripiego sulle immagini ───────────────────────────────────────────────────

test("senza identita' stabile si ripiega sul confronto per immagini", () => {
  const senzaId = JSON.stringify({
    objects: [foglio(), { type: "rect", left: 10, top: 10, width: 5, height: 5 }],
  });
  const conId = tela([oggetto("a")]);
  const pagina = confrontaVersioni(senzaId, conId).pagine[0];
  assert.equal(pagina.perOggetti, false);
  assert.equal(pagina.motivo, "senza-identita");
  assert.deepEqual(pagina.oggetti, []);
  // Il ripiego deve comunque poter disegnare: il JSON delle due parti c'e'.
  assert.ok(pagina.jsonPrima && pagina.jsonDopo);
});

test("un'identita' ripetuta e' peggio di una mancante, e si ripiega lo stesso", () => {
  const doppio = tela([oggetto("stesso"), oggetto("stesso", { left: 400 })]);
  const pagina = confrontaVersioni(doppio, tela([oggetto("stesso")])).pagine[0];
  assert.equal(pagina.perOggetti, false);
  assert.equal(pagina.motivo, "senza-identita");
});

test("un JSON di pagina illeggibile si ripiega invece di far esplodere il confronto", () => {
  const rotto = busta([{ id: "p1", json: "{non json" }]);
  const sano = busta([{ id: "p1", json: tela([oggetto("a")]) }]);
  const pagina = confrontaVersioni(rotto, sano).pagine[0];
  assert.equal(pagina.perOggetti, false);
  assert.equal(pagina.motivo, "json-illeggibile");
});

test("troppi oggetti in una pagina: si ripiega e si dice perche'", () => {
  const tanti = Array.from({ length: LIMITE_OGGETTI_PAGINA + 1 }, (_, i) =>
    oggetto(`o${i}`, { left: i }),
  );
  const pagina = confrontaVersioni(tela(tanti), tela(tanti)).pagine[0];
  assert.equal(pagina.perOggetti, false);
  assert.equal(pagina.motivo, "troppi-oggetti");
});

test("una pagina non confrontabile non si spaccia per identica", () => {
  const senzaId = JSON.stringify({ objects: [foglio(), { type: "rect", left: 1, top: 1 }] });
  assert.equal(confrontaVersioni(senzaId, senzaId).identiche, false);
});

// ── nessuna mutazione ────────────────────────────────────────────────────────

test("il confronto non tocca gli ingressi e non tiene stato fra due chiamate", () => {
  const prima = busta([{ id: "p1", json: tela([oggetto("a")]) }]);
  const dopo = busta([{ id: "p1", json: tela([oggetto("a", { left: 400 })]) }]);
  const copiaPrima = prima;
  const copiaDopo = dopo;

  const uno = confrontaVersioni(prima, dopo);
  const due = confrontaVersioni(prima, dopo);

  assert.equal(prima, copiaPrima, "la stringa di partenza non viene riscritta");
  assert.equal(dopo, copiaDopo, "la stringa di arrivo non viene riscritta");
  assert.deepEqual(uno, due, "due chiamate uguali danno lo stesso risultato");
});

test("il JSON restituito e' quello salvato, non una riscrittura", () => {
  // Chi disegna la pagina deve ricevere ESATTAMENTE quello che c'era nel
  // database: una riscrittura, anche equivalente, e' gia' una modifica.
  const pagina = tela([oggetto("a")]);
  const doc = busta([{ id: "p1", json: pagina }]);
  const esito = confrontaVersioni(doc, doc);
  assert.equal(esito.pagine[0].jsonPrima, pagina);
  assert.equal(esito.pagine[0].jsonDopo, pagina);
});

// ── prestazioni ──────────────────────────────────────────────────────────────

test("un progetto grande si confronta in un tempo utile", () => {
  // 30 pagine (il tetto dell'editor) da 400 oggetti: 12.000 oggetti per lato.
  // Il tetto e' largo di proposito — serve a prendere una regressione di
  // ordine di grandezza, non a misurare questa macchina.
  const pagine = (sposta: boolean) =>
    Array.from({ length: 30 }, (_, p) => ({
      id: `p${p}`,
      json: tela(
        Array.from({ length: 400 }, (_, i) =>
          oggetto(`o${p}_${i}`, { left: 10 + i + (sposta && i % 7 === 0 ? 5 : 0) }),
        ),
      ),
    }));
  const prima = busta(pagine(false));
  const dopo = busta(pagine(true));

  const avvio = process.hrtime.bigint();
  const esito = confrontaVersioni(prima, dopo);
  const ms = Number(process.hrtime.bigint() - avvio) / 1e6;

  assert.equal(esito.pagine.length, 30);
  assert.equal(esito.conteggi.spostati, 30 * 58);
  assert.ok(ms < 4_000, `confronto di 12.000 oggetti in ${Math.round(ms)} ms`);
});

test("oltre il tetto di pagine si taglia, e lo si dichiara", () => {
  const molte = Array.from({ length: 70 }, (_, i) => ({ id: `p${i}`, json: tela([]) }));
  const esito = confrontaVersioni(busta(molte), busta(molte));
  assert.equal(esito.pagineTroncate, true);
  assert.equal(esito.pagine.length, 60);
});

test("⚠️ se si e' tagliato non si puo' dire «identiche»", () => {
  // «Identiche» sarebbe una promessa sulle pagine che nessuno ha guardato: il
  // troncamento e quella frase non possono stare sullo stesso schermo.
  const molte = Array.from({ length: 70 }, (_, i) => ({ id: `p${i}`, json: tela([]) }));
  assert.equal(confrontaVersioni(busta(molte), busta(molte)).identiche, false);
});

test("⚠️ una pagina aggiunta porta i suoi oggetti nei conteggi", () => {
  // La testata diceva «Aggiunti 0» mentre sotto c'era «Pagina aggiunta» su una
  // pagina piena: due numeri veri che insieme raccontano una cosa falsa.
  const dentro = Array.from({ length: 12 }, (_, i) => oggetto(`n${i}`, { left: i * 10 }));
  const prima = busta([{ id: "p1", json: tela([]) }]);
  const dopo = busta([
    { id: "p1", json: tela([]) },
    { id: "p2", json: tela(dentro) },
  ]);
  const esito = confrontaVersioni(prima, dopo);
  assert.equal(esito.conteggi.aggiunti, 12);
  assert.equal(confrontaVersioni(dopo, prima).conteggi.rimossi, 12);
});

test("⚠️ «Page 1» e «Pagina 1» sono lo stesso nome automatico, non una rinomina", () => {
  // I nomi automatici si salvano nella lingua di quel giorno: confrontare le
  // stringhe grezze mostrava una rinomina che nessuno ha mai fatto.
  const prima = busta([{ id: "p1", name: "Page 1", json: tela([oggetto("a")]) }]);
  const dopo = busta([{ id: "p1", name: "Pagina 1", json: tela([oggetto("a")]) }]);
  const esito = confrontaVersioni(prima, dopo);
  assert.equal(esito.pagine[0].nomeCambiato, false);
  assert.equal(esito.identiche, true);
});

test("un nome scritto dall'utente invece si confronta davvero", () => {
  const prima = busta([{ id: "p1", name: "Page 1", json: tela([oggetto("a")]) }]);
  const dopo = busta([{ id: "p1", name: "Copertina", json: tela([oggetto("a")]) }]);
  assert.equal(confrontaVersioni(prima, dopo).pagine[0].nomeCambiato, true);
});
