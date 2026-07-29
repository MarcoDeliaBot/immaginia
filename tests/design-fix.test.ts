// Prove del PULSANTE CHE CORREGGE (29/7, voce 1 della coda).
//
// La cosa che questa suite deve garantire piu' di ogni altra: che il correttore
// tocchi **esattamente** cio' che l'audit segnala. Se le soglie divergono si
// ottiene il peggio dei due mondi — si corregge una cosa che nessuno aveva
// segnalato (e chi disegna vede il foglio muoversi senza motivo), o si lascia
// la cosa segnalata (e il pulsante «correggi» diventa una bugia).
//
// Per questo qui sotto si prova anche l'incrocio con `auditDisegno`: non basta
// che le due soglie siano scritte uguali, devono restare uguali.
import assert from "node:assert/strict";
import { test } from "node:test";

import { auditDisegno } from "../src/features/quality/design-audit";
import {
  FRAZIONE_MARGINE,
  SCALA_MASSIMA_IMMAGINE,
  contaPerMotivo,
  correzioniDisegno,
} from "../src/features/quality/design-fix";

const PAGINA = { larghezza: 1000, altezza: 1000 };
const BORDO = 1000 * FRAZIONE_MARGINE; // 20

/** Un rettangolo qualunque, con le proprieta' che Fabric mette nel JSON. */
const rett = (extra: Record<string, unknown> = {}) => ({
  type: "rect",
  left: 100,
  top: 100,
  width: 100,
  height: 100,
  scaleX: 1,
  scaleY: 1,
  fill: "#123456",
  ...extra,
});

const immagine = (extra: Record<string, unknown> = {}) =>
  rett({ type: "image", ...extra });

test("un oggetto dentro il foglio non si tocca", () => {
  const { correzioni, nonRisolvibili } = correzioniDisegno([rett()], PAGINA);
  assert.equal(correzioni.length, 0);
  assert.equal(nonRisolvibili, 0);
});

test("un oggetto che esce a sinistra rientra esattamente sul margine", () => {
  const { correzioni } = correzioniDisegno([rett({ left: -50 })], PAGINA);
  assert.equal(correzioni.length, 1);
  assert.deepEqual(correzioni[0].motivi, ["margine"]);
  assert.equal(correzioni[0].left, BORDO);
  // Non si tocca l'asse che andava bene: una correzione che sposta anche cio'
  // che era a posto si legge come un guasto.
  assert.equal(correzioni[0].top, 100);
});

test("un oggetto che esce in basso a destra rientra su entrambi gli assi", () => {
  const { correzioni } = correzioniDisegno([rett({ left: 950, top: 980 })], PAGINA);
  assert.equal(correzioni[0].left, 1000 - BORDO - 100);
  assert.equal(correzioni[0].top, 1000 - BORDO - 100);
});

test("lo sfondo a pagina piena NON si corregge: esce apposta", () => {
  // Senza questa esclusione la prima correzione di ogni disegno sarebbe
  // rimpicciolire il proprio sfondo.
  const fondo = rett({ left: 0, top: 0, width: 1000, height: 1000 });
  assert.equal(correzioniDisegno([fondo], PAGINA).correzioni.length, 0);
});

test("gli oggetti di servizio non si toccano", () => {
  for (const name of ["clip", "guide", "group", "table", "chart", "vignette"]) {
    const { correzioni } = correzioniDisegno([rett({ name, left: -500 })], PAGINA);
    assert.equal(correzioni.length, 0, name);
  }
});

test("un'immagine oltre i suoi pixel torna alla sua misura vera", () => {
  const { correzioni } = correzioniDisegno(
    [immagine({ left: 400, top: 400, scaleX: 2, scaleY: 2 })],
    PAGINA,
  );
  assert.equal(correzioni.length, 1);
  assert.ok(correzioni[0].motivi.includes("risoluzione"));
  assert.equal(correzioni[0].scaleX, 1);
  assert.equal(correzioni[0].scaleY, 1);
});

test("rimpicciolendo, il CENTRO resta dov'era", () => {
  // Il centro era 400 + (100*2)/2 = 500. Con scala 1 la larghezza e' 100,
  // quindi left deve diventare 450: se saltasse a 400 l'immagine si
  // sposterebbe, e chi guarda leggerebbe un guasto invece di una correzione.
  const { correzioni } = correzioniDisegno(
    [immagine({ left: 400, top: 400, scaleX: 2, scaleY: 2 })],
    PAGINA,
  );
  assert.equal(correzioni[0].left, 450);
  assert.equal(correzioni[0].top, 450);
});

test("la proporzione dell'immagine non si deforma", () => {
  // scaleX 3, scaleY 1,5: si divide per 3 su ENTRAMBI. Correggere la
  // sgranatura deformando la foto sarebbe un difetto piu' visibile di quello
  // che si sta togliendo.
  const { correzioni } = correzioniDisegno(
    [immagine({ left: 300, top: 300, scaleX: 3, scaleY: 1.5 })],
    PAGINA,
  );
  assert.equal(correzioni[0].scaleX, 1);
  assert.equal(correzioni[0].scaleY, 0.5);
});

test("una FORMA ingrandita non si tocca: il vettoriale non si sgrana", () => {
  const { correzioni } = correzioniDisegno(
    [rett({ left: 300, top: 300, scaleX: 4, scaleY: 4 })],
    PAGINA,
  );
  assert.equal(correzioni.length, 0);
});

test("esattamente alla soglia non si corregge: e' l'audit a non segnalarlo", () => {
  const alSuo = correzioniDisegno(
    [immagine({ left: 300, top: 300, scaleX: SCALA_MASSIMA_IMMAGINE, scaleY: 1 })],
    PAGINA,
  );
  assert.equal(alSuo.correzioni.length, 0);
  const appenaOltre = correzioniDisegno(
    [immagine({ left: 300, top: 300, scaleX: SCALA_MASSIMA_IMMAGINE + 0.01, scaleY: 1 })],
    PAGINA,
  );
  assert.equal(appenaOltre.correzioni.length, 1);
});

test("prima la scala, poi la posizione", () => {
  // Un'immagine 100x100 a scala 3 (300x300) messa a 800: esce dal foglio.
  // Riportata a scala 1 diventa 100x100 col centro a 950 → left 900, che sta
  // ancora fuori (limite 880), quindi si sposta. Ma se la posizione fosse
  // calcolata sulla misura VECCHIA il limite sarebbe 680: si sposterebbe di
  // molto piu' del necessario.
  const { correzioni } = correzioniDisegno(
    [immagine({ left: 800, top: 800, scaleX: 3, scaleY: 3 })],
    PAGINA,
  );
  assert.deepEqual(correzioni[0].motivi, ["risoluzione", "margine"]);
  assert.equal(correzioni[0].left, 1000 - BORDO - 100);
});

test("cio' che non ENTRA nel foglio si conta, non si finge risolto", () => {
  // Larghezza 1200 su un foglio da 1000: nessuno spostamento lo fa rientrare,
  // e rimpicciolirlo sarebbe una scelta di composizione. Si dice.
  const { correzioni, nonRisolvibili } = correzioniDisegno(
    [rett({ left: -100, top: 100, width: 1200, height: 100 })],
    PAGINA,
  );
  assert.equal(correzioni.length, 0);
  assert.equal(nonRisolvibili, 1);
});

test("i motivi si contano per poter dire cosa e' cambiato", () => {
  const conti = contaPerMotivo([
    { indice: 0, motivi: ["margine"], left: 0, top: 0, scaleX: 1, scaleY: 1 },
    { indice: 1, motivi: ["risoluzione", "margine"], left: 0, top: 0, scaleX: 1, scaleY: 1 },
  ]);
  assert.deepEqual(conti, { margine: 2, risoluzione: 1 });
});

test("un elenco vuoto non lancia e non corregge niente", () => {
  assert.deepEqual(correzioniDisegno([], PAGINA), { correzioni: [], nonRisolvibili: 0 });
});

test("dati sporchi non fanno lanciare niente", () => {
  const sporchi = [
    {},
    { type: "image", left: "x", top: null, width: undefined, scaleX: NaN },
    { type: "rect", width: Infinity, height: -5 },
  ] as unknown as Record<string, unknown>[];
  assert.doesNotThrow(() => correzioniDisegno(sporchi, PAGINA));
});

// ── L'INCROCIO CON L'AUDIT: le due soglie devono restare uguali ──────────────

test("cio' che l'audit segnala sui margini, il correttore lo corregge", () => {
  const oggetti = [rett({ left: -50 }), rett({ left: 970, top: 970 }), rett()];
  const audit = auditDisegno({ objects: oggetti }, PAGINA);
  const margini = audit.controlli.find((c) => c.id === "margini");
  const { correzioni } = correzioniDisegno(oggetti, PAGINA);
  assert.equal(margini?.quante, 2, "l'audit ne trova due");
  assert.equal(
    correzioni.filter((c) => c.motivi.includes("margine")).length,
    2,
    "e il correttore corregge quelle due",
  );
});

test("cio' che l'audit segnala sulla risoluzione, il correttore lo corregge", () => {
  const oggetti = [
    immagine({ left: 300, top: 300, scaleX: 2, scaleY: 2 }),
    immagine({ left: 400, top: 400 }),
  ];
  const audit = auditDisegno({ objects: oggetti }, PAGINA);
  const risoluzione = audit.controlli.find((c) => c.id === "risoluzione");
  const { correzioni } = correzioniDisegno(oggetti, PAGINA);
  assert.equal(risoluzione?.quante, 1);
  assert.equal(correzioni.filter((c) => c.motivi.includes("risoluzione")).length, 1);
});

test("dopo la correzione l'audit non segnala piu' quei due controlli", () => {
  // E' la prova che conta: non «il correttore ha fatto qualcosa», ma «il
  // difetto non c'e' piu'». Si applicano le correzioni e si rimisura.
  const oggetti = [
    rett({ left: -50 }),
    immagine({ left: 800, top: 800, scaleX: 3, scaleY: 3 }),
    rett({ left: 300, top: 300 }),
  ];
  const { correzioni } = correzioniDisegno(oggetti, PAGINA);
  const dopo = oggetti.map((o, i) => {
    const c = correzioni.find((x) => x.indice === i);
    return c ? { ...o, left: c.left, top: c.top, scaleX: c.scaleX, scaleY: c.scaleY } : o;
  });
  const audit = auditDisegno({ objects: dopo }, PAGINA);
  assert.equal(audit.controlli.find((c) => c.id === "margini")?.esito, "ok");
  assert.equal(audit.controlli.find((c) => c.id === "risoluzione")?.esito, "ok");
});

test("il correttore NON tocca testo, colori e brand: e' il confine dichiarato", () => {
  // Un testo minuscolo e un disegno con otto tinte: l'audit li segnala, il
  // correttore li lascia stare. Se un giorno qualcuno li «correggesse», questa
  // prova diventa rossa e obbliga a decidere di proposito.
  const oggetti = [
    { type: "textbox", left: 100, top: 100, width: 200, height: 20, fontSize: 4, scaleX: 1, scaleY: 1, fill: "#eeeeee" },
    ...["#111", "#222", "#333", "#444", "#555", "#666", "#777", "#888"].map((fill, i) =>
      rett({ left: 100 + i * 10, top: 300, fill }),
    ),
  ] as unknown as Record<string, unknown>[];
  const audit = auditDisegno({ objects: oggetti }, PAGINA);
  assert.equal(audit.controlli.find((c) => c.id === "testo")?.esito, "warn");
  assert.equal(audit.controlli.find((c) => c.id === "colori")?.esito, "warn");
  const { correzioni } = correzioniDisegno(oggetti, PAGINA);
  // Nessuna correzione sul testo, e nessun cambio di colore da nessuna parte.
  assert.equal(correzioni.some((c) => c.indice === 0), false);
  assert.equal(
    correzioni.every((c) => c.motivi.every((m) => m === "margine" || m === "risoluzione")),
    true,
  );
});
