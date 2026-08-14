// ─────────────────────────────────────────────────────────────────────────────
// LE PROVE DEL FEED CON QUALITA' E DIVERSITA' (voce 38).
//
// Otto domande, una per blocco, e sono le stesse che ha fatto Marco:
//   1. a parita' di ingresso esce sempre la stessa fila?
//   2. con un catalogo appena nato, senza nessun dato di pubblico, regge?
//   3. un autore che pubblica tutto si prende la prima pagina?
//   4. la qualita' batte la sola popolarita' — e dentro quali regole?
//   5. con tre lavori in tutto, che succede?
//   6. la pagina 2 ripete la pagina 1?
//   7. quanto costa la pagina 1 se il catalogo e' cento volte piu' grande?
//   8. si torna indietro a una versione precedente?
// ─────────────────────────────────────────────────────────────────────────────

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  ORDINE_RILASSAMENTO,
  eSlotDiScoperta,
  ordinaConDiversita,
  tettoDiEsame,
  type ElementoFeed,
} from "../src/lib/feed/diversita-feed";
import {
  categoriaFoglio,
  chiaveFormato,
} from "../src/lib/feed/formato-foglio";
import { componiFeed } from "../src/lib/feed/ordina-feed";
import {
  attesaDiPosizione,
  calcolaPunteggio,
  spiegaPunteggio,
  type SegnaliFeed,
} from "../src/lib/feed/punteggio-feed";
import {
  INVARIANTE_QUALITA,
  REGOLE_FEED,
  VERSIONE_FEED_PREDEFINITA,
  VERSIONI_FEED,
} from "../src/lib/feed/regole-feed";

const regole = REGOLE_FEED[VERSIONE_FEED_PREDEFINITA];

type SegnaleConData = SegnaliFeed & { pubblicatoMs?: number };

/** Un lavoro neutro: nessun pubblico, nessuna cura misurata, appena pubblicato. */
const segnale = (
  patch: Partial<SegnaleConData> & { id: string },
): SegnaleConData => ({
  autoreId: "autore-1",
  larghezza: 1000,
  altezza: 1000,
  tema: null,
  impression: 0,
  aperture: 0,
  posizioneMedia: null,
  remix: 0,
  commenti: 0,
  gradimenti: 0,
  giorni: 0,
  impressionAutore: 0,
  cura: 0,
  curaDisponibile: false,
  ...patch,
});

const elemento = (patch: Partial<ElementoFeed> & { id: string }): ElementoFeed => ({
  autoreId: "autore-1",
  categoria: "post",
  formato: "1.00",
  tema: null,
  punteggio: 1,
  impression: 500,
  qualitaSenzaPubblico: 0,
  ...patch,
});

const parametri = { istante: 1_760_000_000_000, seme: "seme-prova", versione: regole.versione };

// ═══════════════════════════════════════════════════════════════════════════
// 1 · DETERMINISMO
// ═══════════════════════════════════════════════════════════════════════════
describe("determinismo", () => {
  const segnali = Array.from({ length: 60 }, (_, i) =>
    segnale({
      id: `d${String(i).padStart(3, "0")}`,
      autoreId: `autore-${i % 7}`,
      impression: (i * 37) % 400,
      aperture: (i * 11) % 90,
      posizioneMedia: 1 + (i % 20),
      remix: i % 5,
      commenti: i % 3,
      gradimenti: (i * 13) % 60,
      giorni: i % 30,
      impressionAutore: (i * 53) % 900,
      cura: ((i * 17) % 100) / 100,
      curaDisponibile: i % 2 === 0,
      larghezza: i % 2 === 0 ? 1000 : 1080,
      altezza: i % 2 === 0 ? 1000 : 1920,
      tema: i % 4 === 0 ? "estate" : null,
    }),
  );

  it("la stessa richiesta produce sempre la stessa fila", () => {
    const prima = componiFeed({ segnali, regole, parametri, pagina: 1, perPagina: 12 });
    for (let giro = 0; giro < 20; giro += 1) {
      const ancora = componiFeed({ segnali, regole, parametri, pagina: 1, perPagina: 12 });
      assert.deepEqual(
        ancora.pagina.map((e) => e.id),
        prima.pagina.map((e) => e.id),
      );
    }
  });

  it("l'ordine con cui arrivano i candidati non cambia il risultato", () => {
    const atteso = componiFeed({ segnali, regole, parametri, pagina: 1, perPagina: 12 });
    // Mescolamento deterministico: si inverte e si intercala, niente casualita'.
    const mescolati = [...segnali].reverse().flatMap((s, i, tutti) =>
      i < tutti.length / 2 ? [s, tutti[tutti.length - 1 - i]] : [],
    );
    const uguale = componiFeed({
      segnali: mescolati,
      regole,
      parametri,
      pagina: 1,
      perPagina: 12,
    });
    assert.deepEqual(
      uguale.pagina.map((e) => e.id),
      atteso.pagina.map((e) => e.id),
    );
  });

  it("due semi diversi cambiano la fila, ma ognuno resta stabile con se stesso", () => {
    // Venti lavori IDENTICI: l'unica cosa che puo' distinguerli e' lo scarto
    // di varieta'. Su segnali diversi il confronto sarebbe stato ambiguo — un
    // ordine uguale non avrebbe detto se lo scarto non c'era o se non serviva.
    const gemelli = Array.from({ length: 20 }, (_, i) =>
      segnale({ id: `gem-${String(i).padStart(2, "0")}`, autoreId: `autore-${i}` }),
    );
    const fila = (seme: string) =>
      componiFeed({ segnali: gemelli, regole, parametri: { ...parametri, seme }, pagina: 1, perPagina: 12 })
        .pagina.map((e) => e.id);
    assert.deepEqual(fila("aaa"), fila("aaa"));
    assert.notDeepEqual(fila("aaa"), fila("bbb"));
  });

  it("senza seme il punteggio non ha nessuno scarto: e' il modo del confronto offline", () => {
    const con = calcolaPunteggio(segnali[3], regole, "qualcuno");
    const senza = calcolaPunteggio(segnali[3], regole, "");
    const varietaSenza = senza.voci.find((v) => v.chiave === "varieta");
    assert.equal(varietaSenza?.punti, 0);
    assert.ok(con.totale >= senza.totale);
  });

  it("valori impossibili non producono NaN", () => {
    const rotto = calcolaPunteggio(
      segnale({
        id: "rotto",
        impression: -5,
        aperture: Number.NaN,
        remix: -2,
        giorni: Number.POSITIVE_INFINITY,
        gradimenti: Number.NaN,
      }),
      regole,
      "x",
    );
    assert.ok(Number.isFinite(rotto.totale));
    for (const voce of rotto.voci) assert.ok(Number.isFinite(voce.punti));
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 2 · COLD START — un catalogo appena nato
// ═══════════════════════════════════════════════════════════════════════════
describe("cold start", () => {
  it("senza nessun dato di pubblico il feed esce lo stesso, e in ordine di cura", () => {
    const nuovi = [
      segnale({ id: "curato", cura: 0.9, curaDisponibile: true }),
      segnale({ id: "medio", cura: 0.5, curaDisponibile: true, autoreId: "autore-2" }),
      segnale({ id: "sciatto", cura: 0.1, curaDisponibile: true, autoreId: "autore-3" }),
    ];
    const esito = componiFeed({
      segnali: nuovi,
      regole,
      parametri: { ...parametri, seme: "" },
      pagina: 1,
      perPagina: 10,
    });
    assert.deepEqual(esito.pagina.map((e) => e.id), ["curato", "medio", "sciatto"]);
  });

  it("«cura non misurata» non e' «tela sciatta», e la spiegazione lo dice", () => {
    const misurato = calcolaPunteggio(
      segnale({ id: "m", cura: 0, curaDisponibile: true }),
      regole,
      "",
    );
    const nonMisurato = calcolaPunteggio(
      segnale({ id: "n", cura: 0, curaDisponibile: false }),
      regole,
      "",
    );
    assert.equal(misurato.totale, nonMisurato.totale);
    const voce = nonMisurato.voci.find((v) => v.chiave === "cura");
    assert.match(String(voce?.perche), /non misurata/);
  });

  it("con zero impression il punteggio si dichiara insufficiente invece di fingersi giudizio", () => {
    const p = calcolaPunteggio(segnale({ id: "vergine" }), regole, "");
    assert.equal(p.datiSufficienti, false);
    assert.equal(p.evidenza, 0);
    assert.equal(p.posizioneNota, false);
  });

  it("la quota di scoperta riserva posti a chi ha ancora poche impression", () => {
    // Categoria `null` (fogli su misura): qui si misura la quota di scoperta,
    // non il vincolo di categoria, e lasciarlo attivo avrebbe confuso le due cose.
    const affermati = Array.from({ length: 40 }, (_, i) =>
      elemento({
        id: `noto-${String(i).padStart(2, "0")}`,
        autoreId: `noto-autore-${i % 9}`,
        punteggio: 5,
        impression: 5_000,
        qualitaSenzaPubblico: 0,
        categoria: null,
        formato: `1.0${i % 6}`,
      }),
    );
    const nuovi = Array.from({ length: 6 }, (_, i) =>
      elemento({
        id: `nuovo-${i}`,
        autoreId: `nuovo-autore-${i}`,
        punteggio: 1,
        impression: 0,
        qualitaSenzaPubblico: 2,
        categoria: null,
        formato: `2.0${i}`,
      }),
    );
    const esito = ordinaConDiversita(
      [...affermati, ...nuovi],
      regole.diversita,
      regole.scoperta,
      20,
    );
    assert.ok(esito.slotScopertaRichiesti >= 2, "servono posti riservati");
    assert.equal(esito.slotScopertaRiempiti, esito.slotScopertaRichiesti);
    const idPagina = esito.ordine.map((e) => e.id);
    assert.ok(idPagina.some((id) => id.startsWith("nuovo-")));
  });

  it("se nessuno supera il pavimento di qualita', i posti di scoperta restano vuoti e lo si dice", () => {
    const solamenteNoti = Array.from({ length: 30 }, (_, i) =>
      elemento({
        id: `n${i}`,
        autoreId: `a${i % 10}`,
        punteggio: 4,
        impression: 9_000,
        qualitaSenzaPubblico: 0,
        categoria: null,
        formato: `1.${i % 8}0`,
      }),
    );
    const esito = ordinaConDiversita(
      solamenteNoti,
      regole.diversita,
      regole.scoperta,
      20,
    );
    assert.ok(esito.slotScopertaRichiesti > 0);
    assert.equal(esito.slotScopertaRiempiti, 0);
    assert.equal(esito.ordine.length, 20, "il feed non si svuota per una quota non riempibile");
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 3 · UN AUTORE CHE PUBBLICA TUTTO NON SI PRENDE LA PAGINA
// ═══════════════════════════════════════════════════════════════════════════
describe("creator dominante", () => {
  const dominante = Array.from({ length: 50 }, (_, i) =>
    elemento({
      id: `dom-${String(i).padStart(2, "0")}`,
      autoreId: "il-dominante",
      punteggio: 100 - i,
      formato: `1.${String(i % 9)}0`,
      categoria: i % 2 === 0 ? "post" : "story",
    }),
  );
  const categorie = ["poster", "presentation", "card", "a4"];
  const altri = Array.from({ length: 30 }, (_, i) =>
    elemento({
      id: `altro-${String(i).padStart(2, "0")}`,
      autoreId: `autore-${i}`,
      punteggio: 10 - i / 100,
      formato: `2.${String(i % 9)}0`,
      categoria: categorie[i % categorie.length],
    }),
  );
  const catalogo = [...dominante, ...altri];

  it("mai due lavori di fila dello stesso autore", () => {
    const esito = ordinaConDiversita(catalogo, regole.diversita, regole.scoperta, 20);
    assert.equal(esito.ordine.length, 20);
    for (let i = 1; i < esito.ordine.length; i += 1) {
      assert.notEqual(
        esito.ordine[i].autoreId,
        esito.ordine[i - 1].autoreId,
        `posti ${i - 1} e ${i} dello stesso autore`,
      );
    }
    assert.equal(
      esito.rilassamenti.autoreConsecutivi,
      0,
      "con questo catalogo il vincolo non doveva nemmeno allentarsi",
    );
  });

  it("al massimo due dello stesso autore in ogni finestra", () => {
    const esito = ordinaConDiversita(catalogo, regole.diversita, regole.scoperta, 20);
    const ampiezza = regole.diversita.finestra;
    for (let i = 0; i + ampiezza <= esito.ordine.length; i += 1) {
      const finestra = esito.ordine.slice(i, i + ampiezza);
      const quanti = finestra.filter((e) => e.autoreId === "il-dominante").length;
      assert.ok(
        quanti <= regole.diversita.autorePerFinestra,
        `finestra da ${i}: ${quanti} lavori del dominante`,
      );
    }
  });

  it("senza vincoli la prima pagina sarebbe tutta sua: e' il confronto che rende la prova utile", () => {
    const senzaVincoli = [...catalogo].sort((a, b) => b.punteggio - a.punteggio);
    assert.ok(
      senzaVincoli.slice(0, 20).every((e) => e.autoreId === "il-dominante"),
      "controllo positivo: col solo punteggio la pagina e' monocolore",
    );
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 4 · LA QUALITA' BATTE LA SOLA POPOLARITA' — E LA REGOLA CHE LO GARANTISCE
// ═══════════════════════════════════════════════════════════════════════════
describe("qualita' contro popolarita'", () => {
  it("l'invariante vale su OGNI versione registrata, anche su quelle di domani", () => {
    for (const nome of VERSIONI_FEED) {
      assert.ok(
        INVARIANTE_QUALITA(REGOLE_FEED[nome]),
        `la versione ${nome} lascerebbe vincere la sola popolarita'`,
      );
    }
  });

  it("un lavoro con soli mi piace perde contro uno con solo riuso, per quanti ne accumuli", () => {
    const soloAmato = calcolaPunteggio(
      segnale({ id: "amato", impression: 1_000, gradimenti: 100_000 }),
      regole,
      "",
    );
    const soloRiusato = calcolaPunteggio(
      segnale({ id: "riusato", impression: 1_000, remix: 40 }),
      regole,
      "",
    );
    assert.ok(soloRiusato.totale > soloAmato.totale);
  });

  it("un lavoro con soli mi piace perde anche contro uno con sole aperture", () => {
    const soloAmato = calcolaPunteggio(
      segnale({ id: "amato", impression: 1_000, gradimenti: 100_000 }),
      regole,
      "",
    );
    const soloAperto = calcolaPunteggio(
      segnale({ id: "aperto", impression: 1_000, aperture: 400, posizioneMedia: 10 }),
      regole,
      "",
    );
    assert.ok(soloAperto.totale > soloAmato.totale);
  });

  it("«entro le regole»: i mi piace contano, ma il loro tetto e' dichiarato", () => {
    const senza = calcolaPunteggio(segnale({ id: "s", impression: 500 }), regole, "");
    const con = calcolaPunteggio(
      segnale({ id: "c", impression: 500, gradimenti: 999_999 }),
      regole,
      "",
    );
    const differenza = con.totale - senza.totale;
    assert.ok(differenza > 0, "i mi piace devono contare qualcosa");
    assert.ok(
      differenza <= regole.pesi.gradimento + 1e-6,
      `i mi piace hanno portato ${differenza}, oltre il tetto ${regole.pesi.gradimento}`,
    );
  });

  it("la popolarita' non si autoalimenta: chi e' stato mostrato in cima paga il vantaggio", () => {
    const dallAlto = calcolaPunteggio(
      segnale({ id: "alto", impression: 1_000, aperture: 200, posizioneMedia: 1 }),
      regole,
      "",
    );
    const dalFondo = calcolaPunteggio(
      segnale({ id: "fondo", impression: 1_000, aperture: 200, posizioneMedia: 40 }),
      regole,
      "",
    );
    assert.ok(
      dalFondo.totale > dallAlto.totale,
      "stesso tasso di apertura, ma da posizione 40 vale di piu'",
    );
  });

  it("l'autore gia' molto esposto perde opportunita'", () => {
    const esposto = calcolaPunteggio(
      segnale({ id: "e", impression: 300, impressionAutore: 50_000 }),
      regole,
      "",
    );
    const nuovo = calcolaPunteggio(
      segnale({ id: "n", impression: 300, impressionAutore: 0 }),
      regole,
      "",
    );
    assert.ok(nuovo.totale > esposto.totale);
  });

  it("la correzione di posizione ha un pavimento: una apertura dal fondo non e' un trionfo", () => {
    assert.equal(attesaDiPosizione(null, regole), 1);
    assert.equal(attesaDiPosizione(1, regole), 1);
    assert.ok(attesaDiPosizione(20, regole) < 1);
    assert.equal(attesaDiPosizione(100_000, regole), regole.posizione.attesaMinima);
    assert.equal(attesaDiPosizione(0, regole), 1, "posizione impossibile: nessuna correzione");
  });

  it("la spiegazione elenca le voci dalla piu' pesante e non nomina l'anti-abuso", () => {
    const spiegato = spiegaPunteggio(
      calcolaPunteggio(
        segnale({ id: "x", impression: 400, aperture: 80, remix: 6, gradimenti: 30, posizioneMedia: 8 }),
        regole,
        "",
      ),
    );
    for (let i = 1; i < spiegato.voci.length; i += 1) {
      assert.ok(spiegato.voci[i - 1].punti >= spiegato.voci[i].punti);
    }
    const testo = JSON.stringify(spiegato).toLowerCase();
    for (const parola of ["abuso", "sospett", "self-like", "scartat", "24 ore", "account"]) {
      assert.ok(!testo.includes(parola), `la spiegazione non deve nominare «${parola}»`);
    }
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 5 · CATALOGO PICCOLO
// ═══════════════════════════════════════════════════════════════════════════
describe("catalogo piccolo", () => {
  it("con un solo lavoro esce un solo lavoro, senza vincoli allentati inutilmente", () => {
    const esito = ordinaConDiversita([elemento({ id: "unico" })], regole.diversita, regole.scoperta, 24);
    assert.deepEqual(esito.ordine.map((e) => e.id), ["unico"]);
    assert.equal(esito.rilassamenti.autoreConsecutivi, 0);
  });

  it("tre lavori di un autore solo escono TUTTI, e il vincolo allentato e' dichiarato", () => {
    const tre = ["a", "b", "c"].map((id) =>
      elemento({ id, autoreId: "solo-lui", punteggio: id === "a" ? 3 : id === "b" ? 2 : 1 }),
    );
    const esito = ordinaConDiversita(tre, regole.diversita, regole.scoperta, 24);
    assert.deepEqual(esito.ordine.map((e) => e.id), ["a", "b", "c"]);
    assert.ok(
      esito.rilassamenti.autoreConsecutivi > 0,
      "il vincolo si e' dovuto allentare, e deve risultare",
    );
    assert.ok(esito.rilassamenti.autorePerFinestra > 0);
  });

  it("i vincoli si allentano nell'ordine dichiarato: prima il tema, poi il formato", () => {
    // Sei lavori di sei autori diversi, tutti stesso tema e stesso formato:
    // il tema (tetto 3) cede prima del formato (tetto 4).
    const uguali = Array.from({ length: 6 }, (_, i) =>
      elemento({
        id: `u${i}`,
        autoreId: `autore-${i}`,
        tema: "estate",
        formato: "1.00",
        categoria: "post",
        punteggio: 6 - i,
      }),
    );
    const esito = ordinaConDiversita(uguali, regole.diversita, regole.scoperta, 6);
    assert.equal(esito.ordine.length, 6);
    assert.ok(esito.rilassamenti.tema > 0);
    assert.ok(
      esito.rilassamenti.tema >= esito.rilassamenti.formato,
      "il tema deve cedere prima del formato",
    );
    assert.equal(esito.rilassamenti.autoreConsecutivi, 0, "gli autori erano diversi: nessun bisogno");
  });

  it("catalogo vuoto: nessuna pagina, nessun errore", () => {
    const esito = componiFeed({ segnali: [], regole, parametri, pagina: 1, perPagina: 24 });
    assert.deepEqual(esito.pagina, []);
    assert.equal(esito.paginaSuccessiva, null);
    assert.equal(esito.diagnostica.candidati, 0);
  });

  it("l'ordine di rilassamento e' quello scritto, e la prova lo rileggerebbe se cambiasse", () => {
    assert.deepEqual(
      [...ORDINE_RILASSAMENTO],
      ["tema", "formato", "categoria", "autorePerFinestra", "autoreConsecutivi"],
    );
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 6 · PAGINAZIONE STABILE, NIENTE DOPPIONI
// ═══════════════════════════════════════════════════════════════════════════
describe("paginazione", () => {
  const catalogo = Array.from({ length: 97 }, (_, i) =>
    segnale({
      id: `p${String(i).padStart(3, "0")}`,
      autoreId: `autore-${i % 11}`,
      impression: (i * 29) % 700,
      aperture: (i * 7) % 120,
      posizioneMedia: 1 + (i % 25),
      remix: i % 6,
      gradimenti: (i * 3) % 90,
      giorni: i % 60,
      larghezza: i % 3 === 0 ? 1080 : 1000,
      altezza: i % 3 === 0 ? 1920 : 1000,
      pubblicatoMs: parametri.istante - i * 60_000,
    }),
  );

  it("quattro pagine di seguito: nessun doppione e nessun buco", () => {
    const visti: string[] = [];
    for (let pagina = 1; pagina <= 4; pagina += 1) {
      const esito = componiFeed({ segnali: catalogo, regole, parametri, pagina, perPagina: 12 });
      visti.push(...esito.pagina.map((e) => e.id));
    }
    assert.equal(visti.length, 48);
    assert.equal(new Set(visti).size, 48, "un doppione fra le pagine");
  });

  it("la pagina 2 e' esattamente la continuazione della pagina 1", () => {
    const tutte = componiFeed({ segnali: catalogo, regole, parametri, pagina: 2, perPagina: 12 });
    const prima = componiFeed({ segnali: catalogo, regole, parametri, pagina: 1, perPagina: 12 });
    const sovrapposti = tutte.pagina.filter((e) =>
      prima.pagina.some((p) => p.id === e.id),
    );
    assert.deepEqual(sovrapposti, []);
  });

  it("una pubblicazione a meta' scorsa non sposta la fila: il parametri congela il catalogo", () => {
    const prima = componiFeed({ segnali: catalogo, regole, parametri, pagina: 1, perPagina: 12 });
    const conIntruso = componiFeed({
      segnali: [
        ...catalogo,
        segnale({
          id: "intruso",
          autoreId: "nuovo",
          cura: 1,
          curaDisponibile: true,
          pubblicatoMs: parametri.istante + 1,
        }),
      ],
      regole,
      parametri,
      pagina: 1,
      perPagina: 12,
    });
    assert.deepEqual(
      conIntruso.pagina.map((e) => e.id),
      prima.pagina.map((e) => e.id),
    );
    assert.ok(!conIntruso.pagina.some((e) => e.id === "intruso"));
  });

  it("la fila finisce quando e' finita, non quando una pagina esce corta", () => {
    const corto = catalogo.slice(0, 20);
    const ultima = componiFeed({ segnali: corto, regole, parametri, pagina: 2, perPagina: 12 });
    assert.equal(ultima.pagina.length, 8);
    assert.equal(ultima.paginaSuccessiva, null);
    const piena = componiFeed({ segnali: corto, regole, parametri, pagina: 1, perPagina: 12 });
    assert.equal(piena.paginaSuccessiva, 2);
  });

});

// ═══════════════════════════════════════════════════════════════════════════
// 7 · PRESTAZIONI: la pagina 1 non deve costare quanto il catalogo
// ═══════════════════════════════════════════════════════════════════════════
describe("prestazioni", () => {
  const catalogoGrande = (quanti: number) =>
    Array.from({ length: quanti }, (_, i) =>
      elemento({
        id: `g${String(i).padStart(5, "0")}`,
        autoreId: `autore-${i % 200}`,
        punteggio: (i * 7919) % 1000,
        formato: `${1 + (i % 13)}.00`,
        categoria: i % 3 === 0 ? "post" : i % 3 === 1 ? "story" : "poster",
        impression: 100 + (i % 900),
      }),
    );

  it("il costo del riordino ha un tetto che NON dipende dal catalogo", () => {
    const tetto = tettoDiEsame(regole.diversita, 24);
    for (const quanti of [500, 20_000, 60_000]) {
      const esito = ordinaConDiversita(
        catalogoGrande(quanti),
        regole.diversita,
        regole.scoperta,
        24,
      );
      assert.equal(esito.ordine.length, 24);
      assert.ok(
        esito.esaminati <= tetto,
        `con ${quanti} candidati ne ha esaminati ${esito.esaminati}, tetto ${tetto}`,
      );
    }
    // Controllo positivo: senza il tetto il riordino guarderebbe TUTTO il
    // catalogo, e con 60.000 lavori sarebbe un ordine di grandezza in piu'.
    assert.ok(60_000 > tetto * 5, `il tetto (${tetto}) deve essere molto sotto il catalogo`);
  });

  it("la query non puo' mai leggere tutto il catalogo: il tetto sta nelle regole", () => {
    for (const nome of VERSIONI_FEED) {
      const r = REGOLE_FEED[nome];
      assert.ok(r.candidatiRecenti > 0 && r.candidatiStorici > 0);
      assert.ok(
        r.candidatiRecenti + r.candidatiStorici <= 2_000,
        `${nome} chiede ${r.candidatiRecenti + r.candidatiStorici} candidati`,
      );
    }
  });

  it("ventimila candidati, prima pagina, sotto un secondo", () => {
    const grande = catalogoGrande(20_000);
    const inizio = process.hrtime.bigint();
    const esito = ordinaConDiversita(grande, regole.diversita, regole.scoperta, 24);
    const ms = Number(process.hrtime.bigint() - inizio) / 1e6;
    assert.equal(esito.ordine.length, 24);
    assert.ok(ms < 1_000, `il riordino ha impiegato ${Math.round(ms)} ms`);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 8 · ROLLBACK DI VERSIONE
// ═══════════════════════════════════════════════════════════════════════════
// Il rollback (versione servita, epoca, ripiego) e' provato dove ora vive:
// `feed-cursore-config.test.ts` per la scelta, `feed-esplora-cablaggio.test.ts`
// per l'effetto sulla pagina servita.

// ═══════════════════════════════════════════════════════════════════════════
// CONTORNO — le funzioni di supporto, provate dove si rompono davvero
// ═══════════════════════════════════════════════════════════════════════════
describe("categoria e formato", () => {
  it("riconosce le categorie note dalle proporzioni, e l'A4 dalla misura esatta", () => {
    assert.equal(categoriaFoglio(1080, 1080), "post");
    assert.equal(categoriaFoglio(1080, 1920), "story");
    assert.equal(categoriaFoglio(1920, 1080), "presentation");
    assert.equal(categoriaFoglio(794, 1123), "a4");
    assert.equal(categoriaFoglio(1050, 1400), "poster");
    assert.equal(categoriaFoglio(1050, 549), "card");
  });

  it("un foglio su misura non e' una categoria: due «su misura» non sono la stessa cosa", () => {
    assert.equal(categoriaFoglio(1000, 3333), null);
    assert.equal(categoriaFoglio(0, 100), null);
    assert.equal(categoriaFoglio(100, 0), null);
  });

  it("la chiave di formato e' la proporzione arrotondata", () => {
    assert.equal(chiaveFormato(1000, 1000), "1.00");
    assert.equal(chiaveFormato(1080, 1920), "0.56");
    assert.equal(chiaveFormato(100, 0), "n/d");
  });

  it("i posti di scoperta sono distribuiti, non ammucchiati all'inizio", () => {
    const posti = Array.from({ length: 20 }, (_, i) => eSlotDiScoperta(i, 0.15));
    assert.equal(posti.filter(Boolean).length, 3);
    assert.equal(posti[0], false, "il primo posto non e' riservato");
    assert.ok(!eSlotDiScoperta(5, 0), "quota zero: nessun posto riservato");
  });
});
