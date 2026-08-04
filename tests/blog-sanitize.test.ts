// Prove del filtro sugli ARTICOLI SCRITTI DAL PANNELLO (30/7).
//
// La regola del progetto e' «niente markup libero salvato nel database»: dai
// contenuti si genera l'HTML nel codice, sempre. Finche' gli articoli li
// scrivevamo noi in un modulo tipizzato, quella regola si rispettava da se'.
// Dal momento in cui li scrive una persona da un pannello, la regola dev'essere
// un FILTRO — e un filtro senza prove e' una speranza.
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  chiaveArticolo,
  dataValida,
  eArchiviato,
  MARCATORE_ARCHIVIATO,
  sanificaArticolo,
  sanificaBlocco,
  slugDaChiave,
  slugValido,
} from "../src/lib/blog-sanitize";

const buono = {
  slug: "come-fare-un-collage",
  titolo: "Come fare un collage",
  descrizione: "Tre modi per mettere insieme piu' foto in una sola immagine.",
  corpo: [{ tipo: "paragrafo", testo: "Un collage e' semplice." }],
};

// ═══ SLUG ═════════════════════════════════════════════════════════════════════

test("uno slug buono passa, uno sporco no", () => {
  assert.equal(slugValido("misure-social-2026"), "misure-social-2026");
  assert.equal(slugValido("MISURE-Social"), "misure-social");
  for (const brutto of ["", "con spazi", "con/barra", "-inizia-col-trattino", "finisce-", "à-accento", "../fuga"]) {
    assert.equal(slugValido(brutto), null, brutto);
  }
});

test("uno slug non e' un percorso: niente risalita", () => {
  // Lo slug finisce in un indirizzo pubblico e in una chiave del database.
  assert.equal(slugValido("../../etc"), null);
  assert.equal(slugValido("blog:altro"), null);
});

// ═══ DATA ═════════════════════════════════════════════════════════════════════

test("la data e' YYYY-MM-DD e dev'essere una data VERA", () => {
  assert.equal(dataValida("2026-07-30"), "2026-07-30");
  assert.equal(dataValida("30/07/2026"), null);
  // Passa il formato e diventerebbe il 3 marzo: si confronta il risultato.
  assert.equal(dataValida("2026-02-31"), null);
  assert.equal(dataValida("2026-13-01"), null);
});

// ═══ BLOCCHI ══════════════════════════════════════════════════════════════════

test("i cinque tipi buoni passano", () => {
  assert.deepEqual(sanificaBlocco({ tipo: "paragrafo", testo: " ciao " }), {
    tipo: "paragrafo",
    testo: "ciao",
  });
  assert.deepEqual(sanificaBlocco({ tipo: "titolo", testo: "T" }), { tipo: "titolo", testo: "T" });
  assert.deepEqual(sanificaBlocco({ tipo: "elenco", voci: ["a", "", "b"] }), {
    tipo: "elenco",
    voci: ["a", "b"],
  });
  assert.deepEqual(sanificaBlocco({ tipo: "citazione", testo: "q" }), {
    tipo: "citazione",
    testo: "q",
  });
  assert.deepEqual(sanificaBlocco({ tipo: "citazione", testo: "q", fonte: "f" }), {
    tipo: "citazione",
    testo: "q",
    fonte: "f",
  });
});

test("un tipo che non conosciamo SPARISCE, non viene indovinato", () => {
  // E' il punto del filtro: se domani qualcuno inventa `{tipo:"html"}`, non
  // deve arrivare alla pagina.
  for (const brutto of [
    { tipo: "html", testo: "<script>alert(1)</script>" },
    { tipo: "iframe", src: "http://esempio.test" },
    { testo: "senza tipo" },
    null,
    "una stringa",
    42,
  ]) {
    assert.equal(sanificaBlocco(brutto), null, JSON.stringify(brutto));
  }
});

test("un blocco vuoto non diventa uno spazio bianco nella pagina", () => {
  assert.equal(sanificaBlocco({ tipo: "paragrafo", testo: "   " }), null);
  assert.equal(sanificaBlocco({ tipo: "elenco", voci: [] }), null);
  assert.equal(sanificaBlocco({ tipo: "elenco", voci: ["", "  "] }), null);
});

test("le righe della tabella si pareggiano sulle intestazioni", () => {
  // Una riga con una cella in meno non da' errore: rende una tabella storta, e
  // lo si scopre guardando la pagina gia' pubblicata.
  const b = sanificaBlocco({
    tipo: "tabella",
    intestazioni: ["Cosa", "Misura"],
    righe: [["Post"], ["Storia", "1080 × 1920", "in piu'"]],
  });
  assert.deepEqual(b, {
    tipo: "tabella",
    intestazioni: ["Cosa", "Misura"],
    righe: [
      ["Post", ""],
      ["Storia", "1080 × 1920"],
    ],
  });
});

test("una tabella senza intestazioni o senza righe non passa", () => {
  assert.equal(sanificaBlocco({ tipo: "tabella", intestazioni: [], righe: [["a"]] }), null);
  assert.equal(sanificaBlocco({ tipo: "tabella", intestazioni: ["A"], righe: [] }), null);
});

// ═══ ARTICOLO ═════════════════════════════════════════════════════════════════

test("un articolo buono passa, e i campi mancanti prendono un valore sensato", () => {
  const a = sanificaArticolo(buono);
  assert.ok(a);
  assert.equal(a.slug, "come-fare-un-collage");
  assert.equal(a.lang, "it", "la lingua predefinita");
  assert.equal(a.domanda, a.titolo, "senza domanda si usa il titolo");
  assert.match(a.data, /^\d{4}-\d{2}-\d{2}$/, "la data e' oggi, non vuota");
});

test("le QUATTRO cose senza cui non e' un articolo", () => {
  // Slug (e' l'indirizzo), titolo, descrizione (finisce nei motori) e almeno un
  // blocco. Senza una di queste si rifiuta l'articolo INTERO: salvarne meta'
  // «aggiustata» farebbe credere di aver pubblicato una cosa diversa.
  assert.equal(sanificaArticolo({ ...buono, slug: "non valido" }), null);
  assert.equal(sanificaArticolo({ ...buono, titolo: "  " }), null);
  assert.equal(sanificaArticolo({ ...buono, descrizione: "" }), null);
  assert.equal(sanificaArticolo({ ...buono, corpo: [] }), null);
  assert.equal(sanificaArticolo({ ...buono, corpo: [{ tipo: "html", testo: "x" }] }), null);
});

test("i blocchi cattivi si tolgono e i buoni restano", () => {
  const a = sanificaArticolo({
    ...buono,
    corpo: [
      { tipo: "paragrafo", testo: "uno" },
      { tipo: "html", testo: "<b>due</b>" },
      { tipo: "titolo", testo: "tre" },
    ],
  });
  assert.equal(a?.corpo.length, 2);
  assert.deepEqual(a?.corpo.map((b) => b.tipo), ["paragrafo", "titolo"]);
});

test("un incolla enorme viene tagliato, non rifiutato", () => {
  const a = sanificaArticolo({
    ...buono,
    titolo: "T".repeat(5_000),
    corpo: Array.from({ length: 500 }, () => ({ tipo: "paragrafo", testo: "x".repeat(10_000) })),
  });
  assert.ok(a);
  assert.ok(a.titolo.length <= 200, `titolo ${a.titolo.length}`);
  assert.ok(a.corpo.length <= 120, `blocchi ${a.corpo.length}`);
  const primo = a.corpo[0];
  assert.ok(primo.tipo === "paragrafo" && primo.testo.length <= 4_000);
});

test("niente in ingresso non fa lanciare niente", () => {
  for (const brutto of [null, undefined, "", 0, [], "stringa"]) {
    assert.equal(sanificaArticolo(brutto), null, JSON.stringify(brutto));
  }
});

// ═══ LA CHIAVE ════════════════════════════════════════════════════════════════

test("la chiave e' `blog:<slug>`, e si legge al contrario", () => {
  assert.equal(chiaveArticolo("misure-social"), "blog:misure-social");
  assert.equal(slugDaChiave("blog:misure-social"), "misure-social");
});

test("le chiavi che NON sono articoli non diventano articoli", () => {
  // `page_content` contiene anche home, modelli e gallery: elencare gli
  // articoli non deve pescarle.
  for (const altra of ["home", "modelli", "gallery", "blog:", "blog:non valido", ""]) {
    assert.equal(slugDaChiave(altra), null, altra);
  }
});

// ═══ ARCHIVIARE, CIOE' TOGLIERE DAL SITO (30/7) ═══════════════════════════════
//
// `page_content` e' versionata e la lettura prende la riga PIU' RECENTE per
// chiave. Archiviare quindi non cancella: inserisce una lapide. Queste prove
// guardano la parte pura — riconoscere una lapide — perche' e' quella che
// decide se un articolo compare o no sul sito.

test("una lapide si riconosce, e un articolo vero non lo e'", () => {
  assert.equal(eArchiviato(MARCATORE_ARCHIVIATO), true);
  assert.equal(eArchiviato({ archiviato: true }), true);
  assert.equal(eArchiviato(buono), false);
});

test("solo il `true` vero archivia: le mezze verita' no", () => {
  // Un `"true"` stringa o un `1` verrebbero da una riga scritta a mano nel
  // database. Trattarli come lapidi vorrebbe dire far sparire un articolo
  // pubblicato per un refuso di battitura di qualcun altro.
  for (const finto of [{ archiviato: "true" }, { archiviato: 1 }, { archiviato: "si" }]) {
    assert.equal(eArchiviato(finto), false, JSON.stringify(finto));
  }
});

test("niente in ingresso non archivia niente", () => {
  for (const brutto of [null, undefined, "", 0, [], "archiviato"]) {
    assert.equal(eArchiviato(brutto), false, JSON.stringify(brutto));
  }
});

test("una lapide NON e' un articolo valido", () => {
  // Se lo fosse, la pagina pubblica mostrerebbe un articolo vuoto invece di
  // non mostrare niente: e' la differenza fra «tolto» e «rotto».
  assert.equal(sanificaArticolo(MARCATORE_ARCHIVIATO), null);
});

// ═══ COPERTINA (4/8, voce 24) ════════════════════════════════════════════════
//
// ⚠️ QUESTE PROVE ESISTONO PER UNA TRAPPOLA SCRITTA IN ROADMAP.md PRIMA DI
// CADERCI. `sanificaArticolo` **ricostruisce il literal campo per campo** e non
// fa spread: un campo aggiunto all'interfaccia e dimenticato lì **compila** — è
// opzionale — e viene buttato via due volte, in scrittura e in rilettura. Il
// guasto peggiore possibile per una prova a mano: l'articolo del *seme*
// mostrerebbe la copertina (non passa dalla sanificazione) e quello scritto dal
// pannello no. Quindi la prima prova qui sotto non guarda un caso limite:
// guarda che il campo **sopravviva al giro**.

test("la copertina sopravvive alla sanificazione (la trappola del literal)", () => {
  const a = sanificaArticolo({
    ...buono,
    copertina: { src: "https://utfs.io/f/foto.jpg", alt: "Un collage di foto" },
  });
  assert.ok(a);
  assert.deepEqual(a.copertina, {
    src: "https://utfs.io/f/foto.jpg",
    alt: "Un collage di foto",
  });
});

test("un articolo senza copertina resta valido, e il campo non compare", () => {
  const a = sanificaArticolo(buono);
  assert.ok(a);
  assert.equal("copertina" in a, false);
});

test("senza testo alternativo la copertina non passa: sarebbe muta per chi non vede", () => {
  for (const alt of ["", "   ", undefined, null, 42]) {
    const a = sanificaArticolo({ ...buono, copertina: { src: "https://utfs.io/f/x.jpg", alt } });
    assert.ok(a, String(alt));
    assert.equal(a.copertina, undefined, String(alt));
  }
});

test("solo i nostri host, e i percorsi interni", () => {
  const passa = (src: string) =>
    sanificaArticolo({ ...buono, copertina: { src, alt: "descritta" } })?.copertina?.src;

  // I nostri caricamenti e un percorso interno.
  assert.equal(passa("https://utfs.io/f/a.jpg"), "https://utfs.io/f/a.jpg");
  assert.ok(passa("https://abc.ufs.sh/f/b.png"));
  assert.equal(passa("/images/copertina.png"), "/images/copertina.png");

  // ⚠️ `//host` NON è un percorso interno: in un browser è un indirizzo
  // assoluto verso un altro dominio, scritto per sembrare interno. È la forma
  // con cui questo controllo si aggira se lo si scrive guardando la prima barra.
  assert.equal(passa("//male.example/x.jpg"), undefined);
  // Un dominio che CONTIENE il nostro host non è il nostro host.
  assert.equal(passa("https://utfs.io.male.example/x.jpg"), undefined);
  // Niente http in chiaro, niente `data:`, niente `javascript:`.
  assert.equal(passa("http://utfs.io/f/a.jpg"), undefined);
  assert.equal(passa("data:image/png;base64,AAAA"), undefined);
  assert.equal(passa("javascript:alert(1)"), undefined);
  // Un host estraneo qualunque.
  assert.equal(passa("https://tracker.example/pixel.gif"), undefined);
});
